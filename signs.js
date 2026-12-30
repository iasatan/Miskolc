/* Egységes cégtáblák: minden felirat térbeli betűkkel, ugyanolyan magas, egyszínű táblán.
   A betűk körvonalát a böngésző rajzolja ki egyszer, betűnként, ezért bármilyen írással működik, amit a gép meg tud jeleníteni.
   SIGNS.make(szöveg) -> {geo,m,w,h}: kész tábla, elöl a z=0 síkkal; SIGNS.glow(0..1): esti fény; SIGNS.colour('#…'): a tábla színe */
const SIGNS=(()=>{
  const FONT="700 100px RRT,system-ui,sans-serif",H=.86,CAP=.42,MAXW=6,BACK=.3,OUT=.075,PAD=.26,g=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),cache=new Map(),made=new Map();
  try{for(const s of ['ABC','ŐŰ'])document.fonts.load(FONT,s);}catch(e){}
  const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2;},
   inside=(q,p)=>{let v=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>q[1]!==p[j][1]>q[1]&&q[0]<(p[j][0]-p[i][0])*(q[1]-p[i][1])/(p[j][1]-p[i][1])+p[i][0])v=!v;return v;};
  const thin=(p,a,b,out)=>{let m=.7,k=-1;const A=p[a],B=p[b%p.length],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1;for(let i=a+1;i<b;i++){const d=Math.abs((p[i][0]-A[0])*dy-(p[i][1]-A[1])*dx)/l;if(d>m){m=d;k=i;}}if(k<0){out.push(A);return;}thin(p,a,k,out);thin(p,k,b,out);};
  /* egy betű: [szélesség, háromszögek, körvonalak], a nagybetű magassága 1000 */
  function trace(s){if(cache.has(s))return cache.get(s);g.font=FONT;const adv=g.measureText(s).width,W=Math.ceil(adv)+60,h=190,base=135,cap=cache.cap||(cache.cap=g.measureText('H').actualBoundingBoxAscent),k=1000/cap;
    g.canvas.width=W;g.canvas.height=h;g.font=FONT;g.fillText(s,30,base);const d=g.getImageData(0,0,W,h).data,A=(x,y)=>d[(y*W+x)*4+3]/255-.5,next=new Map(),at=new Map();
    // a betű széle a képpontok között (menetelő négyzetek), a belseje mindig bal kézre
    const E=[(x,y)=>['h'+x+','+y,x,y,x+1,y],(x,y)=>['v'+(x+1)+','+y,x+1,y,x+1,y+1],(x,y)=>['h'+x+','+(y+1),x,y+1,x+1,y+1],(x,y)=>['v'+x+','+y,x,y,x,y+1]],
     T={8:[3,0],4:[0,1],2:[1,2],1:[2,3],12:[3,1],6:[0,2],3:[1,3],9:[2,0],14:[3,2],7:[0,3],11:[1,0],13:[2,1],10:[3,0,1,2],5:[0,1,2,3]};
    const edge=(e,x,y)=>{const [key,a,b,c,f]=E[e](x,y);if(!at.has(key)){const u=A(a,b),v=A(c,f),t=u/(u-v);at.set(key,[a+(c-a)*t,b+(f-b)*t]);}return key;};
    for(let y=0;y<h-1;y++)for(let x=0;x<W-1;x++){const t=T[(A(x,y)>0?8:0)|(A(x+1,y)>0?4:0)|(A(x+1,y+1)>0?2:0)|(A(x,y+1)>0?1:0)];if(t)for(let i=0;i<t.length;i+=2)next.set(edge(t[i],x,y),edge(t[i+1],x,y));}
    const loops=[];while(next.size){let c=next.keys().next().value;const p=[];while(next.has(c)){p.push(at.get(c));const n=next.get(c);next.delete(c);c=n;}
      if(p.length<5)continue;let far=0,b=0;p.forEach((q,i)=>{const z=Math.hypot(q[0]-p[0][0],q[1]-p[0][1]);if(z>far){far=z;b=i;}});const o=[];thin(p,0,b,o);thin(p,b,p.length,o);if(o.length>2)loops.push(o.map(q=>[Math.round((q[0]+.5-30)*k),Math.round((base-q[1]-.5)*k)]));}
    const outer=loops.filter(p=>area(p)>0).map(p=>({p,holes:[]})),tri=[];for(const q of loops)if(area(q)<0){const o=outer.filter(o=>inside(q[0],o.p)).sort((a,b)=>area(a.p)-area(b.p))[0];if(o)o.holes.push(q);}
    const v=q=>new THREE.Vector2(q[0],q[1]);for(const {p,holes} of outer){const all=p.concat(...holes);for(const t of THREE.ShapeUtils.triangulateShape(p.map(v),holes.map(q=>q.map(v)))){const q=t.map(i=>all[i]);if(area(q)<0)q.reverse();tri.push(...q[0],...q[1],...q[2]);}}
    const r=[Math.round(adv*k)+40,tri,outer.flatMap(o=>[o.p,...o.holes]).map(p=>p.flat())];cache.set(s,r);return r;}
  // az összekapcsolódó írások (arab, indiai…) szavanként készülnek, a többi betűnként
  const units=s=>/[\u0590-\u109f\u1780-\u18af]/.test(s)?s.split(/(\s+)/).filter(Boolean):[...s],wide=s=>units(s).reduce((w,c)=>w+trace(c)[0],0)/1000;
  // egyetlen anyag: a csúcsszín mondja meg, hogy tábla (piros), betű (zöld) vagy a betű oldala (kék)
  const U={sCol:{value:new THREE.Color('#7400be').convertSRGBToLinear()},sGlow:{value:0}},mat=new THREE.MeshToonMaterial({vertexColors:true});
  mat.customProgramCacheKey=()=>'shopsign';mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 sCol;uniform float sGlow;').replace('#include <color_fragment>','diffuseColor.rgb=sCol*(vColor.r+vColor.b*.25)+vec3(1.)*vColor.g;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*sGlow*(.45+.45*vColor.g);');};
  function make(name){const text=name.normalize('NFC').toLocaleUpperCase().replace(/\s+/g,' ').trim();if(made.has(text))return made.get(text);
    let lines=[text],cap=CAP;const room=MAXW-PAD*2;if(wide(text)*cap>room){const w=text.split(' ');let b=1e9;for(let i=1;i<w.length;i++){const a=[w.slice(0,i).join(' '),w.slice(i).join(' ')],l=Math.max(...a.map(wide));if(l<b){b=l;lines=a;}}if(lines.length>1)cap=.26;}
    const L=Math.max(...lines.map(wide));cap=Math.min(cap,room/L);const W=Math.max(1.1,L*cap+PAD*2),P=[],N=[],tri=(a,b,c)=>{P.push(...a,...b,...c);const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;for(let i=0;i<3;i++)N.push(n[0]/l,n[1]/l,n[2]/l);},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
    const x=W/2,y=H/2,b=-BACK;quad([-x,-y,0],[x,-y,0],[x,y,0],[-x,y,0]);quad([x,-y,0],[x,-y,b],[x,y,b],[x,y,0]);quad([-x,-y,b],[-x,-y,0],[-x,y,0],[-x,y,b]);quad([-x,y,0],[x,y,0],[x,y,b],[-x,y,b]);quad([-x,-y,b],[x,-y,b],[x,-y,0],[-x,-y,0]);const n0=P.length/3;
    const side=[];lines.forEach((s,i)=>{let u=-wide(s)*cap/2;const v=lines.length>1?(i?-.33:.07):-cap/2,k=cap/1000;for(const c of units(s)){const [adv,t,rings]=trace(c);for(let j=0;j<t.length;j+=6)tri([u+t[j]*k,v+t[j+1]*k,OUT],[u+t[j+2]*k,v+t[j+3]*k,OUT],[u+t[j+4]*k,v+t[j+5]*k,OUT]);
      for(const r of rings)for(let j=0;j<r.length;j+=2){const e=(j+2)%r.length,a=[u+r[j]*k,v+r[j+1]*k],d=[u+r[e]*k,v+r[e+1]*k];side.push([[a[0],a[1],0],[d[0],d[1],0],[d[0],d[1],OUT],[a[0],a[1],OUT]]);}u+=adv*k;}});const n1=P.length/3;for(const q of side)quad(...q);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));const K=new Uint8Array(P.length);for(let i=0;i<K.length/3;i++)K[i*3+(i<n0?0:i<n1?1:2)]=255;geo.setAttribute('color',new THREE.BufferAttribute(K,3,true));geo.userData.keep=1;const r={geo,m:mat,w:W,h:H};made.set(text,r);return r;}
  return {make,trace,H,colour:c=>U.sCol.value.set(c).convertSRGBToLinear(),glow:v=>{U.sGlow.value=v;}};
})();
