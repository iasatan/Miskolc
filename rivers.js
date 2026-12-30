/* Patakok, árkok, csatornák és a csak vonalként rajzolt folyók: bevágott meder kanyargós, változó széles parttal.
   RIVERS.plan(vonalak): a meder kiszámítása bármelyik térkép vonalaiból; RIVERS.holes: a talaj és a gyep kivágandó sávja; RIVERS.build(): part, víz, áteresz, vízesés, nád, kövek.
   Ahol út, járda, ház vagy parkoló van fölötte, ott a víz átereszbe megy; ahol a térképen egyszerűen véget ér, lekerekítve elfogy; ahol tóba vagy folyóba ér, lezúdul. */
const RIVERS=(()=>{
  // félszélesség, part szélessége, mélység, mennyire kanyarog (m)
  const KIND={stream:[1.7,1.0,.62,.7],ditch:[.75,.7,.45,.25],canal:[3.6,.45,.8,0],river:[7,1.6,1.0,.8]},STEP=1.4,runs=[];
  const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);},wave=x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return (hash(i)*(1-u)+hash(i+1)*u)*2-1;};
  const smooth=(a,n)=>{for(let k=0;k<n;k++)a=a.map((v,i)=>i&&i<a.length-1?(a[i-1]+2*v+a[i+1])/4:v);return a;};
  /* a járdák háromszögei rácsban: fölöttük sem lehet nyitott meder */
  let walks=null;const onWalk=(x,z)=>{if(!walks){walks=new Map();for(let i=0;i<walkA.length;i+=9){const t=[walkA[i],walkA[i+2],walkA[i+3],walkA[i+5],walkA[i+6],walkA[i+8]],x0=Math.min(t[0],t[2],t[4]),x1=Math.max(t[0],t[2],t[4]),z0=Math.min(t[1],t[3],t[5]),z1=Math.max(t[1],t[3],t[5]);for(let a=Math.floor(x0/8);a<=Math.floor(x1/8);a++)for(let b=Math.floor(z0/8);b<=Math.floor(z1/8);b++){const k=a*100003+b;(walks.get(k)||walks.set(k,[]).get(k)).push(t);}}}
    return (walks.get(Math.floor(x/8)*100003+Math.floor(z/8))||[]).some(([a,b,c,d,e,f])=>{const u=(c-a)*(z-b)-(d-b)*(x-a),v=(e-c)*(z-d)-(f-d)*(x-c),w=(a-e)*(z-f)-(b-f)*(x-e);return u>=0&&v>=0&&w>=0||u<=0&&v<=0&&w<=0;});};
  let paths=null;const onPath=(x,z)=>{if(!paths){paths=new Map();for(const p of (DATA.EX.fw||[]).concat(DATA.EX.cw||[],(DATA.T||[]).filter(l=>Array.isArray(l[0]))))for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];for(let u=Math.floor((Math.min(a[0],b[0])-2)/16);u<=Math.floor((Math.max(a[0],b[0])+2)/16);u++)for(let v=Math.floor((Math.min(a[1],b[1])-2)/16);v<=Math.floor((Math.max(a[1],b[1])+2)/16);v++){const k=u*100003+v;(paths.get(k)||paths.set(k,[]).get(k)).push([a[0],a[1],b[0],b[1]]);}}}
    return (paths.get(Math.floor(x/16)*100003+Math.floor(z/16))||[]).some(s=>asSegD(x,z,...s)<1.25);};
  const solid=(x,z)=>onAsphalt(x,z,.35)||onWalk(x,z)||onPath(x,z)||inHouse(x,z,.4)||inLot(x,z,.3)||inGate(x,z)||overGap(x,z);
  function plan(ww){runs.length=0;const sets=new Map();for(const w of ww){if(!w.p||w.p.length<2)continue;const k=w.k+'|'+(w.w||'');(sets.get(k)||sets.set(k,[]).get(k)).push(w.p);}
    for(const [key,lines] of sets){const [k,w]=key.split('|'),[H0,B,D,M]=KIND[k]||KIND.stream,H=+w?Math.max(.6,Math.min(20,+w/2)):H0;
      for(const line of POLY.chain(lines)){const path=mkPath(line),n=Math.max(3,Math.ceil(path.len/STEP));if(path.len<5)continue;
        const at0=Array.from({length:n+1},(_,i)=>{const a=atP(path,path.len*i/n);return [a.x,a.z];});let X_=smooth(at0.map(q=>q[0]),M?12:3),Z_=smooth(at0.map(q=>q[1]),M?12:3);
        const nor=(i)=>{const a=Math.max(0,i-1),b=Math.min(n,i+1),dx=X_[b]-X_[a],dz=Z_[b]-Z_[a],l=Math.hypot(dx,dz)||1;return [-dz/l,dx/l];};
        const sd=hash(line[0][0]*.37+line[0][1]*.91)*500;if(M){const N=X_.map((_,i)=>nor(i));for(let i=1;i<n;i++){const o=M*(wave(i*STEP/11+sd)+.4*wave(i*STEP/4.7+sd+50))*Math.min(1,i/6,(n-i)/6);if(!solid(X_[i]+N[i][0]*o,Z_[i]+N[i][1]*o)){X_[i]+=N[i][0]*o;Z_[i]+=N[i][1]*o;}}}
        // szabad hely jobbra és balra: a legközelebbi út, járda, ház vagy parkoló a határ
        const S_=X_.map((x,i)=>{const z=Z_[i],q=nor(i);if(inWater(x,z))return {x,z,q,wet:1,o:[0,0]};if(solid(x,z))return {x,z,q,shut:1,o:[0,0]};
          const o=[-1,1].map(s=>{const want=(H*(M?1+.3*wave(i*STEP/8+sd+s*31)+.12*wave(i*STEP/3+sd+s*77):1))+B;let d=.5;while(d<want+.3&&!solid(x+q[0]*s*d,z+q[1]*s*d)&&!inWater(x+q[0]*s*d,z+q[1]*s*d))d+=.35;return Math.min(want,d-.45);});return {x,z,q,o,shut:Math.min(...o)<.45};});
        let run=[];const end=stop=>{if(run.length>3)runs.push({k,B,D,s:run,a:run.from,b:stop});run=[];};
        S_.forEach((s,i)=>{if(s.wet||s.shut){if(run.length)end(s.wet?'wet':'shut');}else{if(!run.length)run.from=i?S_[i-1].wet?'wet':'shut':'open';run.push(s);}});end('open');}}
    // a szélesség lágyan követi a határokat, a szabad végek lekerekítve elfogynak
    for(const r of runs){const s=r.s,n=s.length;for(const j of [0,1]){let a=s.map(q=>q.o[j]);a=a.map((_,i)=>Math.min(...a.slice(Math.max(0,i-1),i+2)));a=smooth(a,3);a.forEach((v,i)=>s[i].o[j]=Math.min(v,s[i].o[j]));}
      const T_=Math.min(5,(n-1)/2);s.forEach((q,i)=>{let t=1;if(r.a==='open')t=Math.min(t,i/T_);if(r.b==='open')t=Math.min(t,(n-1-i)/T_);t=Math.max(0,Math.min(1,t));q.t=Math.sqrt(1-(1-t)*(1-t));q.o=q.o.map(v=>v*q.t);});}
    // kivágandó sáv
    const C_=ClipperLib,P=(x,z)=>({X:Math.round(x*1000),Y:Math.round(z*1000)}),c=new C_.Clipper(),out=[];let any=false;
    for(const {s} of runs)for(let i=1;i<s.length;i++){const a=s[i-1],b=s[i],p=[P(a.x-a.q[0]*a.o[0],a.z-a.q[1]*a.o[0]),P(b.x-b.q[0]*b.o[0],b.z-b.q[1]*b.o[0]),P(b.x+b.q[0]*b.o[1],b.z+b.q[1]*b.o[1]),P(a.x+a.q[0]*a.o[1],a.z+a.q[1]*a.o[1])];if(Math.abs(C_.Clipper.Area(p))<100)continue;if(!C_.Clipper.Orientation(p))p.reverse();c.AddPath(p,C_.PolyType.ptSubject,true);any=true;}
    if(any)c.Execute(C_.ClipType.ctUnion,out,C_.PolyFillType.pftNonZero,C_.PolyFillType.pftNonZero);
    R.holes=lvBox(out.filter(p=>p.length>2));return runs;}
  function build(){if(!runs.length)return;
    const G0=-.12,pos=[],col=[],W={p:[],f:[],s:[],l:[]},cols={};for(const [k,h] of Object.entries({grass:'#6aa23c',sand:'#e5b350',stone:'#c7c5c7',dark:'#29344f',deep:'#416a22'})){const c=C(h);cols[k]=[c.r,c.g,c.b];}
    const tri=(a,b,c,k)=>{pos.push(...a,...b,...c);for(let i=0;i<3;i++)col.push(...cols[k]);},quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k);},reed=[],rock=[];let sd=41;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
    for(const r of runs){const s=r.s,n=s.length,canal=r.k==='canal';let len=0;
      const cut=s.map((q,i)=>{if(i)len+=Math.hypot(q.x-s[i-1].x,q.z-s[i-1].z);const at=(o,y)=>[q.x+q.q[0]*o,y,q.z+q.q[1]*o],D=r.D*Math.max(.12,q.t);
        return {q,D,at,len,side:[0,1].map(j=>{const g=j?1:-1,o=q.o[j],b=Math.min(r.B,o*.62),h=o-b;return {h:g*h,p:canal?[at(g*(o+.12),G0+.09),at(g*(o-.02),G0+.09),at(g*(o-.28),G0+.09),at(g*(o-.3),G0-D-.3)]:[at(g*(o+.3*q.t+.02),G0+.02),at(g*o,G0+.015),at(g*(h+b*.38),G0-D*.62),at(g*(h-Math.min(.5,h*.6)),G0-D-.22)]};})};});
      for(let i=1;i<n;i++){const a=cut[i-1],b=cut[i];for(const j of [0,1])for(let k=0;k<3;k++){const c=canal?'stone':k<2?'grass':'sand',A=a.side[j].p,Bp=b.side[j].p;if(j)quad(A[k],Bp[k],Bp[k+1],A[k+1],c);else quad(A[k+1],Bp[k+1],Bp[k],A[k],c);}
        const e=canal?.3:0,f=[(b.q.x-a.q.x),(b.q.z-a.q.z)],fl=Math.hypot(...f)||1,hw=c=>[canal?-c.q.o[0]+.2:c.side[0].h-.06*c.q.t,canal?c.q.o[1]-.2:c.side[1].h+.06*c.q.t],ha=hw(a),hb=hw(b),ya=G0-a.D,yb=G0-b.D;
        const V=(c,o,y,d,l)=>{W.p.push(...c.at(o,y));W.f.push(f[0]/fl,f[1]/fl);W.s.push(d);W.l.push(l,o);};
        for(const [u,v] of [[0,.5],[.5,1]]){const L=(h,t)=>h[0]+(h[1]-h[0])*t,dd=(h,t)=>t===.5?(h[1]-h[0])/2:0,A=[a,L(ha,u),ya,dd(ha,u),a.len],B1=[b,L(hb,u),yb,dd(hb,u),b.len],C1=[b,L(hb,v),yb,dd(hb,v),b.len],D1=[a,L(ha,v),ya,dd(ha,v),a.len];V(...A);V(...B1);V(...C1);V(...A);V(...C1);V(...D1);}
        // nád és kövek a parton, nem szabályosan
        if(!canal&&a.q.t>.8)for(const j of [0,1]){const o=a.side[j].h,g=j?1:-1;if(wave(a.len/5+j*40)>.15&&rnd()<.5){const q=a.at(o+g*(.05+rnd()*.3),0);reed.push([q[0],G0-a.D-.05,q[2],rnd()*6.28,.75+rnd()*.7]);}if(rnd()<.14){const q=a.at(o+g*(rnd()*.5-.25),0);rock.push([q[0],G0-a.D-.02,q[2],rnd()*6.28,.2+rnd()*.38]);}}}
      // végek: áteresz fala boltíves nyílással, vagy vízesés
      for(const [end,c,d] of [[r.a,cut[0],-1],[r.b,cut[n-1],1]]){const q=c.q,t=[q.q[1]*d,-q.q[0]*d],o0=-q.o[0]-.35,o1=q.o[1]+.35,mv=(p,m)=>[p[0]+t[0]*m,p[1],p[2]+t[1]*m];
        if(end==='shut'){const y1=G0+.2,y0=G0-c.D-.3,b=(o,y,m)=>mv(c.at(o,y),m);for(const f of [[[o0,y0,0],[o1,y0,0],[o1,y1,0],[o0,y1,0]],[[o0,y1,0],[o1,y1,0],[o1,y1,.3],[o0,y1,.3]],[[o0,y0,.3],[o1,y0,.3],[o1,y1,.3],[o0,y1,.3]],[[o0,y0,0],[o0,y1,0],[o0,y1,.3],[o0,y0,.3]],[[o1,y0,0],[o1,y1,0],[o1,y1,.3],[o1,y0,.3]]])quad(...f.map(v=>b(...v)),'stone');
          const m=(c.side[0].h+c.side[1].h)/2,rw=Math.max(.25,(c.side[1].h-c.side[0].h)/2*.82),rh=Math.min(rw,c.D+.02),yb=G0-c.D-.05;let p=null;for(let i=0;i<=10;i++){const a=i/10*Math.PI,v=b(m+Math.cos(a)*rw,yb+Math.sin(a)*rh,-.03);if(p)tri(b(m,yb,-.03),p,v,'dark');p=v;}}
        else if(end==='wet'){const h=[c.side[0].h,c.side[1].h],y=G0-c.D,go=1.6;let P0=null;for(let i=0;i<=6;i++){const u=i/6,p=h.map(o=>{const v=mv(c.at(o,0),u*go),g=WATER_Y-.1-groundY(v[0],v[2]);v[1]=y+(Math.min(y,g)-y)*u*u;return v;});if(P0){for(const [v,dd,l] of [[P0[0],.7,u],[P0[1],.7,u],[p[1],.7,u],[P0[0],.7,u],[p[1],.7,u],[p[0],.7,u]]){W.p.push(...v);W.f.push(t[0]*2,t[1]*2);W.s.push(dd*(1-u));W.l.push(c.len+l*2,0);}}P0=p;}}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
    // a part normálisai fölfelé nézzenek, ahogy a talajé
    {const N=g.attributes.normal;for(let i=0;i<N.count;i++)if(N.getY(i)<-.2)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));}
    const add=(g,m)=>{const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.frustumCulled=false;o.userData.noInk=true;scene.add(o);return o;};
    add(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide})).userData.bank=true;
    const w=new THREE.BufferGeometry(),nn=W.s.length,up=new Float32Array(nn*3);for(let i=0;i<nn;i++)up[i*3+1]=1;w.setAttribute('position',new THREE.Float32BufferAttribute(W.p,3));w.setAttribute('normal',new THREE.BufferAttribute(up,3));w.setAttribute('aFlow',new THREE.Float32BufferAttribute(W.f,2));w.setAttribute('aBank',new THREE.Float32BufferAttribute(W.s.flatMap((v,i)=>[v+1,W.l[i*2],W.l[i*2+1]]),3));R.water=add(w,WATER.mat);
    const inst=(geo,m,list,f)=>{if(!list.length)return;const I=new THREE.InstancedMesh(geo,m,list.length),o=new THREE.Object3D();list.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3],0);f(o,q[4]);o.updateMatrix();I.setMatrixAt(i,o.matrix);});I.frustumCulled=false;I.castShadow=true;I.userData.noInk=true;scene.add(I);};
    {const p=[],c=[];for(let i=0;i<6;i++){const a=i*2.4,r=.05+.09*(i%3),x=Math.cos(a)*r,z=Math.sin(a)*r,h=.55+.45*hash(i+3),lx=Math.cos(a)*.22,lz=Math.sin(a)*.22,b=[0,2.09,4.19].map(t=>[x+Math.cos(t)*.035,0,z+Math.sin(t)*.035]),k=i%3?cols.deep:cols.grass;for(let j=0;j<3;j++){p.push(...b[(j+1)%3],...b[j],x+lx,h,z+lz);c.push(...k,...k,...k);}
        if(i%3===0){const q=[0,1.57,3.14,4.71].map(t=>[Math.cos(t)*.05,Math.sin(t)*.05]);for(let j=0;j<4;j++){const a=q[j],b=q[(j+1)%4],X=x+lx*.9,Z=z+lz*.9,y0=h*.8,y1=h*.8+.24;p.push(X+b[0],y0,Z+b[1],X+a[0],y0,Z+a[1],X+a[0],y1,Z+a[1],X+b[0],y0,Z+b[1],X+a[0],y1,Z+a[1],X+b[0],y1,Z+b[1]);for(let v=0;v<6;v++)c.push(...cols.dark);}}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();inst(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}),reed,(o,s)=>o.scale.setScalar(s));}
    [['#c7c5c7',0],['#848683',1]].forEach(([c,k])=>inst(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:C(c),roughness:.95,flatShading:true}),rock.filter((_,i)=>i%2===k),(o,s)=>o.scale.set(s*1.25,s*.75,s)));
    R.stats={runs:runs.length,reeds:reed.length,rocks:rock.length,m:Math.round(runs.reduce((a,r)=>a+r.s.length*STEP,0))};}
  const R={plan,build,holes:[],runs,stats:null};return R;
})();
