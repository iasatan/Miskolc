/* A játék egyetlen hídmodellje: a fehér épületkészlet hídja darabokra bontva, így bármilyen íves, lejtős vagy széles pályára ráhúzható.
   Minden híd: pályaszegély, rács a pálya alatt, korlát, lépcsős pillér. Hosszú, vízen átívelő hídon ezekhez torony, kábel és függesztőrúd jön.
   env: {terr(x,z), level(x,z): a pályák magassága a talajhoz képest, low(x,z,r): fut-e út a talajszinten, water(x,z), waterY, posts} */
const BRIDGES=(()=>{
const WHITE=.8,CELL=160;
let env=null,cells=null,mat=null;
const lerp=(a,b,t)=>a+(b-a)*t;
const cellOf=(x,z)=>{const k=Math.floor(x/CELL)+','+Math.floor(z/CELL);let g=cells.get(k);if(!g){cells.set(k,g=new HOUSES.K.B(0));g.all=true;}g.M=null;return g;};
const beam=(kind,a,b,r,ry=r)=>{if(Math.hypot(a[0]-b[0],a[2]-b[2])<.01)b=[b[0]+.01,b[1],b[2]];const g=cellOf(a[0],a[2]);g.m(kind);HOUSES.K.beam(g,a,b,r,null,ry);};
const at3=(x,z,dx,dz)=>({o:[x,0,z],d:[dz,-dx],n:[dx,dz],s:1}); // d: keresztben, n: a pálya irányában
/* törtvonal egyenletes lépésekre osztva; a pontok [x,z,h], a visszaadott y a talajjal együtt */
function even(p,step){const c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const L=c[c.length-1];if(L<.3)return [];const n=Math.max(1,Math.round(L/step)),o=[];let i=1;
  for(let k=0;k<=n;k++){const s=L*k/n;while(i<p.length-1&&c[i]<s)i++;const t=(s-c[i-1])/(c[i]-c[i-1]||1),a=p[i-1],b=p[i],x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t);o.push([x,lerp(a[2],b[2],t)+env.terr(x,z),z]);}return o;}
const up=(p,y)=>[p[0],p[1]+y,p[2]];
/* korlát: oszlopok és két rúd, példányosítva, mert sok van belőle */
function railings(runs){const L=[];for(const r of runs){const p=even(r,1.5);for(let i=0;i<p.length;i++){L.push([p[i],up(p[i],1.1),.09]);if(i){L.push([up(p[i-1],1.1),up(p[i],1.1),.13]);L.push([up(p[i-1],.6),up(p[i],.6),.07]);}}}
  if(!L.length)return;const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:new THREE.Color(WHITE,WHITE,WHITE),roughness:.9}),L.length),o=new THREE.Object3D();
  L.forEach(([a,b,w],k)=>{o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.scale.set(w,w,Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));o.lookAt(b[0],b[1],b[2]);o.updateMatrix();m.setMatrixAt(k,o.matrix);});add(m);m.frustumCulled=false;}
/* a pálya széle: kiugró szegély, alatta rács; ahol alacsony a híd, a rács is alacsonyabb, hogy ne lógjon az alsó útra */
function edges(runs){for(const r of runs){const p=even(r,3.6),n=p.length;if(n<2)continue;const deep=q=>{const c=q[1]-Math.max(env.terr(q[0],q[2]),env.water(q[0],q[2])?env.waterY:-1e9),t=Math.max(0,Math.min(1,(c-6)/3));return 1.15+1.15*t;};
  const N=p.map((_,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[2]-a[2])||1;return [(b[2]-a[2])/l,-(b[0]-a[0])/l];}),P=(i,out,y)=>[p[i][0]+N[i][0]*out,p[i][1]+y,p[i][2]+N[i][1]*out],s=r.out;
  const D=p.map(deep);for(let i=0;i<n;i++){beam('metal',P(i,-.3*s,-.4),P(i,-.3*s,-D[i]),.11);if(!i)continue;const k=i-1;
    beam('trim',P(k,.12*s,-.16),P(i,.12*s,-.16),.16,.3);beam('metal',P(k,-.3*s,-D[k]),P(i,-.3*s,-D[i]),.17);beam('metal',P(k,-.3*s,i%2?-D[k]:-.4),P(i,-.3*s,i%2?-.4:-D[i]),.1);}}}
/* pillér: talp, két lépcsőben keskenyedő szár, fejgerenda */
function pier(x,z,top,h,half=.9){const wet=env.water(x,z),y0=(wet?env.waterY:env.terr(x,z))-1,g=cellOf(x,z);if(top-y0<1.6)return;const r=.62,yb=y0+1+(wet?.8:.35),ym=lerp(yb,top,.55);g.M=at3(x,z,Math.sin(h),-Math.cos(h));
  g.m('base');g.b(-half-.55,y0,-1.25,half+.55,yb,1.25,.1);g.m('trim');if(top-yb>2.4){g.b(-half,yb-.05,-r*1.15,half,ym,r*1.15,.07);g.b(-half-.1,ym-.3,-r*1.15-.1,half+.1,ym,r*1.15+.1,.05);g.b(-half*.88,ym-.05,-r,half*.88,top-.5,r,.07);}else g.b(-half*.9,yb-.05,-r,half*.9,top-.5,r,.07);
  g.b(-half-.45,top-.55,-r-.25,half+.45,top,r+.25,.06);g.M=null;if(wet)env.posts.push([x,z,h+Math.PI/2,2.5,(half+.55)*2]);}
/* függőhíd. q: {x,z,ax,az,len} a vízen átívelő rész tengelye; visszaadja a pálya állomásait és azt, hogy elfért-e a torony */
function trace(q,cross=48){
  const abs=(x,z)=>env.level(x,z).map(h=>h+env.terr(x,z)),pt=(u,v)=>[q.x+q.ax*u-q.az*v,q.z+q.az*u+q.ax*v];
  // egy keresztmetszet: az összefüggő pályák, legfeljebb 6 m közzel egybevéve
  const cut=(u,near)=>{const R=[];let r=null;for(let v=-cross;v<=cross;v+=.5){const [x,z]=pt(u,v),l=abs(x,z).filter(y=>near===null?y>Math.max(env.terr(x,z),env.waterY)+1.5:Math.abs(y-near)<1.6);if(!l.length)continue;const y=near===null?Math.max(...l):l.reduce((a,b)=>Math.abs(b-near)<Math.abs(a-near)?b:a);
      if(r&&v-r.b<=6.01&&Math.abs(y-r.y)<1.2){r.b=v;r.y=y;}else R.push(r={a:v,b:v,y});}return R;};
  return cut(0,null).filter(r=>r.b-r.a>3).map(r0=>{
    const walk=(dir,lim)=>{const o=[];let p=r0;for(let u=dir*4;Math.abs(u)<=lim;u+=dir*4){const m=(p.a+p.b)/2,c=cut(u,p.y).filter(r=>r.b>p.a&&r.a<p.b);if(!c.length)break;const n=c.reduce((a,b)=>Math.abs((b.a+b.b)/2-m)<Math.abs((a.a+a.b)/2-m)?b:a),[x,z]=pt(u,(n.a+n.b)/2),dry=Math.abs(u)>q.len/2;
        if(n.b-n.a<3||dry&&(n.y-env.terr(x,z)<2.6||Math.abs((n.b-n.a)-(p.b-p.a))>5))break;o.push({...n,u});p=n;}return o;};
    const S=walk(-1,q.len*.8).reverse().concat({...r0,u:0},walk(1,q.len*.8));if(S.length<14)return null;
    const sm=(k,m,f)=>S.map((_,i)=>{const w=S.slice(Math.max(0,i-m),i+m+1).map(s=>s[k]);return f(w);}),avg=w=>w.reduce((a,b)=>a+b,0)/w.length;
    // a szélek burkolója simítva: a kábel sosem kerül a pálya fölé
    const env_=(k,f)=>{const E=sm(k,3,f);return E.map((_,i)=>avg(E.slice(Math.max(0,i-2),i+3)));},A=env_('a',w=>Math.min(...w)),B=env_('b',w=>Math.max(...w)),Y=sm('y',1,avg);
    const line=S.map((s,i)=>pt(s.u,(A[i]+B[i])/2)),half=A.map((a,i)=>(B[i]-a)/2+.25);const ribs=S.map(s=>[pt(s.u,s.a+.4),pt(s.u,s.b-.4)]);return {line,half,Y,ribs};}).filter(Boolean);}
function suspend(T){const {line,half,Y:YS,ribs}=T,cum=[0];for(let i=1;i<line.length;i++)cum.push(cum[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));const L=cum[cum.length-1];
  const at=s=>{let i=1;while(i<line.length-1&&cum[i]<s)i++;const t=(s-cum[i-1])/(cum[i]-cum[i-1]||1),a=line[i-1],b=line[i],e=line[Math.max(0,i-3)],f=line[Math.min(line.length-1,i+2)],l=Math.hypot(f[0]-e[0],f[1]-e[1])||1;return {p:[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],d:[(f[0]-e[0])/l,(f[1]-e[1])/l],w:lerp(half[i-1],half[i],t),y:lerp(YS[i-1],YS[i],t)};};
  const Y=s=>at(Math.max(0,Math.min(L,s))).y,P=(s,v,y)=>{const q=at(s);v*=q.w;return [q.p[0]-q.d[1]*v,y,q.p[1]+q.d[0]*v];};
  const wide=Math.max(...half)*2;if(L<50||L<wide*2.6)return null;
  const Ht=Math.max(13,Math.min(44,L*.17)),decks=(x,z)=>env.level(x,z).some(h=>h>2.4);
  // a torony helye: a hossz 22%-ánál, vagy a legközelebbi hely, ahol a lábak nem állnak úton
  const spot=(s0,dir)=>{for(let k=0;k<=L*.1;k+=2)for(const e of k?[1,-1]:[1]){const s=s0+dir*k*e,q=at(s),X=q.w+1.05,on=(x,z)=>[q.p[0]+q.d[1]*x+q.d[0]*z,q.p[1]-q.d[0]*x+q.d[1]*z];let ok=true;
      for(const i of [-1,1])for(const x of [X-.8,X+.9])for(const z of [-1.2,1.2]){const c=on(i*x,z);if(decks(...c)||env.low(c[0],c[1],.7))ok=false;}if(!ok)continue;
      let full=true;for(let x=-X-2;x<=X+2;x+=2)for(const z of [-3,0,3])if(env.low(...on(x,z),.6))full=false;return {s,full};}return null;};
  const t0=spot(L*.22,1),t1=spot(L*.78,-1);if(!t0||!t1)return null;const ts=[t0.s,t1.s],sag=.012*L*4;
  const top=s=>Y(s)+Ht,cab=s=>{if(s<ts[0]){const t=s/ts[0];return lerp(Y(0)+1.2,top(ts[0]),t)-sag*t*(1-t);}if(s>ts[1]){const t=(L-s)/(L-ts[1]);return lerp(Y(L)+1.2,top(ts[1]),t)-sag*t*(1-t);}const t=(s-ts[0])/(ts[1]-ts[0]);return top(s)-4*(Ht-2)*t*(1-t);};
  ribs.forEach(([a,b],i)=>beam('metal',[a[0],YS[i]-.62,a[1]],[b[0],YS[i]-.62,b[1]],.12));
  const k_=Math.max(.6,Math.min(1,Ht/25)),n=Math.round(L/4),ds=L/n;for(let i=0;i<n;i++){const s=i*ds;
    for(const v of [-1,1]){for(const k of [0,.5])beam('metal',P(s+k*ds,v,cab(s+k*ds)),P(s+(k+.5)*ds,v,cab(s+(k+.5)*ds)),.26*k_);if(i&&!ts.some(t=>Math.abs(t-s)<1.5)&&cab(s)-Y(s)>1.4)beam('metal',P(s,v,Y(s)-.3),P(s,v,cab(s)),.08*k_);}}
  for(const {s:t,full} of [t0,t1]){const q=at(t),hw=q.w,g=cellOf(q.p[0],q.p[1]),wet=env.water(q.p[0],q.p[1]),gy=wet?env.waterY:Math.min(...[-1,0,1].map(v=>{const c=P(t,v,0);return env.terr(c[0],c[2]);})),b0=gy-1.4,Yt=q.y,H=Yt+Ht,X=hw+1.05;
    g.M=at3(q.p[0],q.p[1],...q.d);g.m('base');const deep=Yt-gy>5.5;
    for(const [a,b] of full&&deep?[[-hw-3,hw+3]]:[[-X-1.7,-X+1.6],[X-1.6,X+1.7]]){const z=full&&deep?3.2:1.9;g.b(a,b0,-z,b,b0+2.6,z,.2);g.b(a+.5,b0+2.5,-z+.5,b-.5,b0+3.1,z-.5,.12);}
    g.m('trim');for(const s of [-1,1]){const x=s*X;for(const [r_,y0,y1] of [[1.05,b0+3,Yt+Ht*.35],[.9,Yt+Ht*.35,Yt+Ht*.7],[.76,Yt+Ht*.7,H]]){const r=r_*k_;g.b(x-r*.8,y0,-r*1.15,x+r*.8,y1,r*1.15,.07);for(const z of [-1,1])g.b(x-r*.35,y0+.4,z>0?r*1.1:-r*1.1-.14,x+r*.35,y1-.4,z>0?r*1.1+.14:-r*1.1,.03);g.b(x-r*.8-.12,y1-.3,-r*1.15-.12,x+r*.8+.12,y1,r*1.15+.12,.05);}g.b(x-.45,H,-.6,x+.45,H+.9,.6,.08);}
    for(const [k,hh] of [[.36,1.5],[.6,1.35],[.8,1.2],[.97,1.6]])if(Ht*k-hh/2>6.2)g.b(-hw-.4,Yt+Ht*k-hh/2,-.7,hw+.4,Yt+Ht*k+hh/2,.7,.08); // csak ami fölött elfér a forgalom
    if(full&&deep){g.b(-hw-.4,Yt-3.5,-.9,hw+.4,Yt-2.35,.9,.08);const yb=b0+3.1,yu=Yt-3.5;if(yu-yb>2.5){HOUSES.K.beam(g,[-hw-.3,yb,0],[hw+.3,yu,0],.3,null,.45);HOUSES.K.beam(g,[hw+.3,yb,0],[-hw-.3,yu,0],.3,null,.45);}}
    g.M=null;const a=Math.atan2(q.d[1],q.d[0]);if(wet)for(const [v,w] of full&&deep?[[0,2*hw+6]]:[[-X,3.3],[X,3.3]])env.posts.push([q.p[0]-q.d[1]*v,q.p[1]+q.d[0]*v,a,full&&deep?6.4:3.8,w]);}
  for(const s of [0,L]){const q=at(s),z=s?1.8:-1.8;for(const v of [-1,1]){let x=0,c=null; // a kábel horgonytömbje a járdán kívül
      for(let e=.6;e<3&&!c;e+=.4){x=v*(q.w+e);const on=(a,b)=>[q.p[0]+q.d[1]*(x+a)+q.d[0]*(z+b),q.p[1]-q.d[0]*(x+a)+q.d[1]*(z+b)];if(![-1.1,1.1].some(a=>[-1.6,0,1.6].some(b=>env.level(...on(a,b)).length||env.low(...on(a,b),.3))))c=on(0,0);}
      if(!c)continue;const y0=(env.water(...c)?env.waterY:env.terr(...c))-1.5,g=cellOf(...c);g.M=at3(q.p[0],q.p[1],...q.d);g.m('base');const w=1.3*k_,l=1.8*k_,t=q.y+3*k_;g.b(x-w,y0,z-l,x+w,t,z+l,.1);g.b(x-w-.2,t-.1,z-l-.2,x+w+.2,t+.35,z+l+.2,.09);g.M=null;}}
  return {L,towers:ts.map(t=>at(t).p)};}
function add(m){m.userData.road=m.userData.onTerr=true;m.castShadow=m.receiveShadow=true;env.scene.add(m);}
function start(e){env=e;cells=new Map();}
function finish(){mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,color:new THREE.Color(WHITE,WHITE,WHITE)});let t=0;for(const g of cells.values()){if(!g.nv)continue;const c=new Uint8Array(g.nv*4);for(let i=0;i<g.nv;i++)c[i*4]=c[i*4+1]=c[i*4+2]=g.S[i],c[i*4+3]=255;
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(g.P.slice(0,g.nv*3),3));q.setAttribute('normal',new THREE.BufferAttribute(g.N.slice(0,g.nv*4),4,true));q.setAttribute('color',new THREE.BufferAttribute(c,4,true));q.setIndex(new THREE.BufferAttribute(g.I.slice(0,g.ni),1));add(new THREE.Mesh(q,mat));t+=g.ni/3;}
  cells=null;return t;}
return {start,railings,edges,pier,trace,suspend,finish};
})();
