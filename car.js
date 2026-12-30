/* ---------- az autó: egy közös hajtáslánc minden irányítási módhoz ---------- */
/* A fordulat, a húzóerő és a hang ugyanabból a motorból jön. Mértékegység: m, s, kg, Nm. */
const CAR=(()=>{
  const IDLE=850, RED=6300, MASS=1250, WHEEL=.31, FINAL=4.1, TORQUE=210, EFF=.9, RATIOS=[3.4,3.6,1.95,1.32,.97,.78,.65]; // 0: hátramenet
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const CURVE=[[0,.35],[850,.55],[1500,.88],[2200,1],[4200,1],[5500,.86],[6300,.7],[6700,0]];
  const torque=rpm=>{for(let i=1;i<CURVE.length;i++){const [a,p]=CURVE[i-1],[b,q]=CURVE[i];if(rpm<b)return p+(q-p)*(rpm-a)/(b-a);}return 0;};
  const K=RATIOS.map(r=>r*FINAL/WHEEL*60/(2*Math.PI)); // fordulat / (m/s)
  const push=RATIOS.map(r=>r*FINAL*EFF/WHEEL/MASS);    // m/s² / Nm
  const idx=g=>g<0?0:g;
  const C={IDLE,RED,K,MU:.75,
    ratio:g=>K[idx(g)],
    pull:(rpm,g)=>TORQUE*torque(rpm)*push[idx(g)],            // gyorsulás padlógáznál
    engineBrake:(rpm,g)=>(9+rpm*.007)*push[idx(g)],           // motorfék
    /* kuplung: a motor lendülete az autón. slip: ennyivel forog gyorsabban a motor a keréknél (fordulat/perc); az eredmény sebességváltozás (m/s), alacsony fokozatban nagy */
    shunt:(slip,g)=>slip/9.55*.2*push[idx(g)]/EFF,
    clutchMax:g=>300*push[idx(g)]/EFF,                        // ennél erősebben a kuplung nem ránt (m/s²)
    lateral:grip=>7.2*grip,                                   // ekkora oldalgyorsulást bír a gumi
    /* automata váltó nyomatékváltóval. S: {gear,rpm,shift,wait,slow} */
    auto(S,dt,v,thr){
      S.shift=Math.max(0,S.shift-dt);S.wait=Math.max(0,S.wait-dt);S.slow+=(thr-S.slow)*Math.min(1,dt/.9);
      const wr=v*K[S.gear], t=Math.max(thr,S.slow), up=1900+3100*Math.pow(t,1.6);
      if(!S.wait){let g=S.gear;
        if(g<6&&wr>up&&v*K[g+1]>1150)g++;
        else if(g>1&&(wr<1150||thr>.35&&v*K[g-1]<up*.72))g--;
        if(g!==S.gear){S.dir=g>S.gear?1:-1;S.gear=g;S.shift=.3;S.wait=S.dir>0?.7:.4;}}
      const slip=clamp((9-v)/5,0,1), conv=IDLE+thr*1500*slip, want=Math.max(IDLE,v*K[S.gear],conv);
      S.rpm+=(want-S.rpm)*Math.min(1,dt*9);
      return C.pull(want,S.gear)*(S.shift>0?.35:1);           // ennyit tud most a motor
    },
    /* billentyűn a gáz: annyi pedál, amennyi a nyugodt gyorsuláshoz kell; tartva lassan mélyül */
    keyPedal:(pull,held,load)=>clamp((3+load)/Math.max(.1,pull),.15,Math.min(1,.55+Math.max(0,held-3)*.05)),
    /* billentyűn a fék: azonnal fog, aztán erősödik, nagyobb sebességnél gyorsabban */
    keyBrake:(b,dt,v)=>b<.3?.3:Math.min(1,b+dt*1.8*(1+clamp((v-12)/12,0,1))*(1.15-.6*b)),
    /* mennyire dolgozik a motor: -1 motorfék … 1 padlógáz */
    load:(thr,rpm,S)=>S.shift>0&&S.dir>0?0:thr<.04?(rpm>1350?-.35:.06):thr,
  };
  return C;
})();
/* ---------- a kerekek alatti talaj ----------
   A kirajzolt felületekből (járda, szegély, sziget, gyep, parkoló: userData.step) olvassa ki, milyen magasan áll egy kerék. Nem ismeri fel, mi hol van,
   ezért minden térképen azt követi, ami látszik: a süllyesztett szegély és a behajtó magától lapos. */
function wheelGround(){
  const B=16,N=8,D=B/N,blocks=new Map();let list=null;
  function block(i,k){const x0=i*B,z0=k*B,out=Array.from({length:N*N},()=>[]);
    if(!list){list=[];scene.traverse(o=>{const g=o.geometry;if(!o.isMesh||!o.userData.step||!g.attributes.position.count)return;if(!g.boundingBox)g.computeBoundingBox();list.push(g);});}
    for(const g of list){const b=g.boundingBox;if(b.min.x>x0+B||b.max.x<x0||b.min.z>z0+B||b.max.z<z0)continue;const p=g.attributes.position.array,ix=g.index&&g.index.array,n=ix?ix.length:p.length/3;
      for(let t=0;t+2<n;t+=3){const a=(ix?ix[t]:t)*3,c=(ix?ix[t+1]:t+1)*3,d=(ix?ix[t+2]:t+2)*3,ax=p[a],az=p[a+2],cx=p[c],cz=p[c+2],dx=p[d],dz=p[d+2];
        const x1=Math.min(ax,cx,dx),x2=Math.max(ax,cx,dx),z1=Math.min(az,cz,dz),z2=Math.max(az,cz,dz);if(x1>x0+B||x2<x0||z1>z0+B||z2<z0)continue;
        const f=(cx-ax)*(dz-az)-(cz-az)*(dx-ax);if(Math.abs(f)<1e-5||Math.max(p[a+1],p[c+1],p[d+1])-Math.min(p[a+1],p[c+1],p[d+1])>Math.max(x2-x1,z2-z1))continue; // a függőleges oldalon nem lehet állni
        const T_=[ax,p[a+1],az,cx,p[c+1],cz,dx,p[d+1],dz,f],m=(v,o)=>Math.max(0,Math.min(N-1,Math.floor((v-o)/D)));
        for(let u=m(x1,x0);u<=m(x2,x0);u++)for(let v=m(z1,z0);v<=m(z2,z0);v++)out[u*N+v].push(T_);}}
    if(blocks.size>300)blocks.clear();blocks.set(i*100003+k,out);return out;}
  // a legmagasabb felület az útszinthez (y0) képest, vagy null
  function at(x,z,y0){const i=Math.floor(x/B),k=Math.floor(z/B),b=blocks.get(i*100003+k)||block(i,k);let best=null;
    for(const t of b[Math.floor((x-i*B)/D)*N+Math.floor((z-k*B)/D)]){const u=((x-t[0])*(t[8]-t[2])-(z-t[2])*(t[6]-t[0]))/t[9],v=((t[3]-t[0])*(z-t[2])-(t[5]-t[2])*(x-t[0]))/t[9];
      if(u<-1e-4||v<-1e-4||u+v>1.0001)continue;const h=t[1]+(t[4]-t[1])*u+(t[7]-t[1])*v-y0;if(h>-.3&&h<.35&&(best===null||h>best))best=h;}
    return best;}
  const R=.3,S=[0,.08,-.08,.16,-.16,.24,-.24].map(d=>[d,R-Math.sqrt(R*R-d*d)]);
  // a kerék kerek: a szegélyre már előtte felfekszik, és fokozatosan kapaszkodik fel rá; a gyepnél (-.1) mélyebbre nem süllyed
  return (x,z,fx,fz,base,road)=>{let h=-1;for(const [d,k] of S){const X=x+fx*d,Z=z+fz*d;let q=at(X,Z,base(X,Z));q=q===null||q<0&&road(X,Z)?0:Math.max(-.1,q);h=Math.max(h,q-k);}return h;};
}
/* Számolt motorhang: hathengeres benzinmotor az utastérből. Nem felvétel, így nem darabos, és bármilyen fordulaton ugyanaz a motor szól.
   Minden gyújtás egy nyomáslökés; a hengerek hármasával két kipufogóágba dolgoznak (az egyik erősebben hallatszik), a lökéseket a cső,
   a dob és a karosszéria szűri. Egy hurok KC motorciklus egy adott fordulaton; a véletlen eltérések minden hurokban ugyanazok, ezért simán úsznak át egymásba. */
const ENGINE={level:2.2,starter:.05,cabin:230,N:1024,KC:32,R0:650,STEP:1.07,ROWS:35,
  bank:[0.36,-0.32],spread:.06,vary:.05, // a második ág ereje 1500-on és ahogy a fordulattal változik; hengerek és ciklusok közti eltérés
  // [Hz, jóság, dB]: a karosszéria és az utastér rezonanciái
  modes:[[43,1.5,-10.4],[87,5.5,-5.1],[107,5.2,-7.5],[194,5.8,-9.3],[271,3.0,-8.1],[363,5.8,-7.3],[891,5.8,5.7],[1589,1.7,6.0]],low:22,cut:[42,1.42],
  pulse:[0.00078,0.00054],sharp:-0.22,grow:0.78,gain:[.00016,.00075], // [gáz nélkül, padlógázon]: a lökés hossza (s) és ereje; erősödés a fordulattal
};
function engineTone(E,f){ // mennyit enged át a kocsi egy f magas hangból
  let g=Math.pow(f/E.low,2)/Math.sqrt(1+Math.pow(f/E.low,4))/Math.pow(1+Math.pow(f/E.cut[0],2),E.cut[1]/2);
  for(const [c,q,db] of E.modes){const x=(f/c-c/f)*q;g*=Math.pow(10,db/20/(1+x*x));}return g;}
function engineLoops(E){ // fordulatonként két hurok: [gáz nélkül, padlógázon]
  const L=E.N*E.KC,fft=engineFFT(L),ar=new Float64Array(L),ai=new Float64Array(L),br=new Float64Array(L),bi=new Float64Array(L),out=[];
  let seed=20261;const rnd=()=>(seed=seed*16807%2147483647)/2147483647*2-1,cyl=[0,1,2,3,4,5].map(()=>1+E.spread*rnd()*1.7);
  for(let c=0;c<E.KC;c++)for(let q=0;q<6;q++){const a=cyl[q]*(1+E.vary*1.7*rnd()),t=((c+q/6)*E.N+rnd()*.0012*E.N+L)%L,j=Math.floor(t),x=t-j,to=q&1?br:ar;to[j]+=a*(1-x);to[(j+1)%L]+=a*x;}
  fft(ar,ai,1);fft(br,bi,1);
  for(let i=0;i<E.ROWS;i++){const rpm=E.R0*Math.pow(E.STEP,i),b=Math.max(0,E.bank[0]+E.bank[1]*Math.log(rpm/1500)),re=new Float64Array(L),im=new Float64Array(L);
    for(let k=1;k<L/2;k++){const f=k*rpm/120/E.KC;if(f>9000)break;
      const w=engineTone(E,f)*Math.pow(rpm/1500,E.grow+1),v=[0,1].map(l=>{const t=E.pulse[l]*Math.pow(1500/rpm,E.sharp);return E.gain[l]*t*1e3/(1+Math.pow(2*Math.PI*f*t,2))*w;}); // egy lökés ereje f-en
      const p=-2*Math.atan(k/E.KC/6),c=Math.cos(p),s=Math.sin(p),x0=ar[k]+b*br[k],y0=ai[k]+b*bi[k],x=x0*c-y0*s,y=x0*s+y0*c;
      // a két hurok egy menetben: az egyik a valós, a másik a képzetes rész
      re[k]=x*v[0]-y*v[1];im[k]=y*v[0]+x*v[1];re[L-k]=x*v[0]+y*v[1];im[L-k]=-y*v[0]+x*v[1];}
    fft(re,im,-1);out.push([Float32Array.from(re),Float32Array.from(im)]);}
  return out;}
function engineFFT(n){const cos=new Float64Array(n/2),sin=new Float64Array(n/2);for(let i=0;i<n/2;i++){cos[i]=Math.cos(2*Math.PI*i/n);sin[i]=Math.sin(2*Math.PI*i/n);}
  return (re,im,dir)=>{for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
    for(let s=2;s<=n;s*=2){const h=s/2,st=n/s;for(let i=0;i<n;i+=s)for(let k=0;k<h;k++){const c=cos[k*st],d=-dir*sin[k*st],a=i+k,b=a+h,x=re[b]*c-im[b]*d,y=re[b]*d+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y;}}};}
/* Az önindító: a fogaskerekek zúgása és a hengerek ütemes ellenállása ugyanabban a tompa utastérben. CATCH-nél gyújt be a motor, onnan az igazi motorhang szól. */
const CATCH=.72;
function starterSound(rate){
  const n=Math.floor(rate*1.05),o=new Float32Array(n),T=2*Math.PI,lp=f=>{const k=1-Math.exp(-T*f/rate);let y=0;return x=>y+=k*(x-y);},a=lp(420),b=lp(420),c=lp(110),d=lp(900);
  let turn=0,seed=77,since=9,beat=0,hit=1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647*2-1;
  for(let i=0;i<n;i++){const t=i/rate,push=.5-.5*Math.cos(T*turn*3); // fordulatonként három sűrítés
    turn+=250/60*(1-Math.exp(-t/.07))*(1.1-.25*push)/rate;since+=1/rate;
    if(Math.floor(turn*3+.4)>beat){beat++;since=0;hit=1+.2*rnd();}
    const x=b(a(rnd())),rub=x-c(x),gear=Math.sin(T*turn*84)+.4*Math.sin(T*turn*168+1)+.15*Math.sin(T*turn*252+2);
    const thump=hit*since/.012*Math.exp(1-since/.012)*Math.sin(T*88*since),clunk=t/.006*Math.exp(1-t/.006)*Math.sin(T*150*t);
    const off=Math.min(1,Math.max(0,(t-CATCH)/.3));
    o[i]=d((.25+.75*push)*(.4*gear+4*rub)+.4*thump+.6*clunk)*Math.min(1,t/.03)*(.5+.5*Math.cos(Math.PI*off));}
  return o;}
/* Mind végig, egyszerre és egy ütemben szól; a fordulattal csak a sebességük és az arányuk változik. A böngésző hangmotorja játssza, ezért a játék
   akadása sem hallatszik. done(küldő, indító); küldő({rpm,load,on,inside}, mikor). */
function engineSound(ctx,to,done){
  return Promise.resolve().then(()=>{
    const E=ENGINE,gain=(to,v=0)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g;};
    const cabin=ctx.createBiquadFilter(),out=gain(cabin),shelf=ctx.createBiquadFilter();shelf.type='highshelf';shelf.frequency.value=260;shelf.connect(out);
    cabin.type='lowpass';cabin.frequency.value=E.cabin;cabin.Q.value=-3;cabin.connect(to); // bentről a kocsi tompítja a motort és az önindítót
    const speed=ctx.createConstantSource(),t0=ctx.currentTime+.05,cycle=r=>r/120*E.N/ctx.sampleRate;speed.offset.value=cycle(850);speed.start(t0);
    const loop=data=>{const s=ctx.createBufferSource(),b=ctx.createBuffer(1,data.length,ctx.sampleRate),g=gain(shelf);b.copyToChannel(data,0);s.buffer=b;s.loop=true;s.playbackRate.value=0;speed.connect(s.playbackRate);s.connect(g);s.start(t0);return {p:g.gain,v:0};};
    const rows=engineLoops(E).map(r=>r.map(loop));let last=null,n=0,begun=null;
    const st=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.05),ctx.sampleRate);st.copyToChannel(starterSound(ctx.sampleRate),0);
    const send=(s,t=ctx.currentTime)=>{const dt=last===null?.016:Math.min(.1,Math.max(0,t-last));last=t;
      n=Math.max(-2,Math.min(2,n+(Math.random()*2-1)*1.73*Math.sqrt(2*dt/.4)-n*dt/.4)); // lassú, apró ingadozás
      let r=Math.max(300,s.rpm),l=Math.max(0,Math.min(1,s.load)),on=s.on;
      const k=begun===null?9:t-begun-CATCH; // begyújtás óta: felkap, aztán visszaesik alapjáratra
      if(k>=0&&k<2.5){if(k<.4)on=1;const up=Math.min(1,k/.2),down=Math.exp(-Math.max(0,k-.25)/.4);r=Math.max(k<.3?0:r,300+1000*up*down);l=Math.max(l,.55*down);}
      const x=Math.max(0,Math.min(E.ROWS-1,Math.log(r/E.R0)/Math.log(E.STEP)));
      speed.offset.setTargetAtTime(cycle(r*(1+.002*n)),t,.045);
      rows.forEach((row,i)=>{const w=Math.max(0,1-Math.abs(x-i));row.forEach((q,m)=>{const v=w*(m?l:1-l);if(v!==q.v){q.v=v;q.p.setTargetAtTime(v,t,.06);}});}); // két szomszédos fordulat és a két gázállás között úszik át
      cabin.frequency.setTargetAtTime(s.inside?E.cabin:18000,t,.09);shelf.gain.setTargetAtTime(9*(1-s.inside),t,.09);out.gain.setTargetAtTime(on?E.level:0,t,on?(k<1?.05:.3):.1);};
    done(send,()=>{const s=ctx.createBufferSource(),t=begun=ctx.currentTime;s.buffer=st;s.connect(gain(cabin,E.starter));s.start(t);
      s.addEventListener('ended',()=>{if(begun===t&&ctx.currentTime<t+1)begun=null;});return s;}); // félbeszakadt indítás
  });
}
