/* Road Rules Trainer: kapu ott, ahol a betöltött terület végén elfogy az út. Áthajtva a játékos betöltheti a következő területet, vagy visszafordul.
   Térképtől független: kapu oda kerül, ahol az út a letöltés határa miatt marad abba (CUT); valódi zsákutcába nem. Régebben mentett térképnél a külső 300 méter útvégei számítanak. A letöltés még a régi területen fut, így ha nem sikerül, innen folytatható.
   A játék hívja: initGates() a betöltés végén, GATES.check() vezetés közben. A kezdőlap adja: window.AREA {places, put} (letöltött helyek a böngészőben). */
const GATES={list:[],check:()=>false,on:false,keys:null};
addEventListener('keydown',e=>{if(GATES.keys)GATES.keys(e);},true); // a játék előtt iratkozik fel, mert az minden billentyűt magának tart meg
function initGates(){
  const HALF=1000,BACK=8,geo=DATA.geo,xs=J.map(j=>j.x),zs=J.map(j=>j.z),ends=DATA.CUT,lim=a=>[a.reduce((s,v)=>Math.min(s,v),1e9)+300,a.reduce((s,v)=>Math.max(s,v),-1e9)-300],[x0,x1]=lim(xs),[z0,z1]=lim(zs);
  for(const j of J){if(j.edges.length!==1||!j.in.length||(ends?!ends.some(q=>Math.hypot(q[0]-j.x,q[1]-j.z)<25):j.x>=x0&&j.x<=x1&&j.z>=z0&&j.z<=z1))continue;
    const L=j.in[0],s=Math.max(L.len-BACK,L.len/2),a=along(L.p,L.c,s),e=L.e,w=wAt(e,L.dir?L.len-s:s,L.len);
    GATES.list.push({x:a.x,z:a.z,h:L.h1,w,y:groundY(a.x,a.z)+hAt(e.i,L.dir?L.len-s:s),lift:hAt(e.i,L.dir?L.len-s:s),L,out:j.out[0]});}
  if(!GATES.list.length)return;
  /* modell: két csíkos oszlop, felirat és áttetsző függöny; minden kapu egyetlen közös rácsban */
  const P_=[],C_=[],I_=[],V=[],T=[],F=[],col=new THREE.Color();
  const box=(g,cx,cy,cz,sx,sy,sz,c)=>{col.set(c).convertSRGBToLinear();const q=Math.cos(g.h),r=Math.sin(g.h);
    for(const [n,u,v] of [[0,1,2],[1,2,0],[2,0,1]])for(const d of [-1,1]){const b=P_.length/3;for(const [i,k] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0];p[n]=d;p[u]=i;p[v]=k*d;const X=cx+p[0]*sx/2,Y=cy+p[1]*sy/2,Z=cz+p[2]*sz/2;P_.push(g.x+X*q-Z*r,g.y+Y,g.z+X*r+Z*q);C_.push(col.r,col.g,col.b);}I_.push(b,b+1,b+2,b,b+2,b+3);}};
  const plane=(g,x,y0,y1,z,to,uv)=>{const q=Math.cos(g.h),r=Math.sin(g.h);for(const [X,Y,a,b] of [[-x,y0,0,0],[x,y0,1,0],[x,y1,1,1],[-x,y0,0,0],[x,y1,1,1],[-x,y1,0,1]]){to.push(g.x+X*q-z*r,g.y+Y,g.z+X*r+z*q);if(uv)uv.push(a,b);}};
  for(const g of GATES.list){const X=g.w+.9;for(const s of [-1,1])for(let k=0;k<5;k++)box(g,s*X,.5+k,0,.5,1,.5,k%2?'#fffdf6':'#dd6b27');
    box(g,0,5.6,0,2*X+.5,1.2,.4,'#5b8fc7');plane(g,X-.25,.05,5,0,V);plane(g,2.4,5.1,6.1,.22,T,F);}
  const mesh=(p,m,c,uv,i)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(c)q.setAttribute('color',new THREE.Float32BufferAttribute(c,3));if(uv)q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(i)q.setIndex(i);q.computeVertexNormals();const o=new THREE.Mesh(q,m);o.matrixAutoUpdate=false;scene.add(o);return o;};
  mesh(P_,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),C_,null,I_);
  mesh(V,new THREE.MeshBasicMaterial({color:0x7fb4ea,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}));
  const cv=document.createElement('canvas');cv.width=512;cv.height=106;const c=cv.getContext('2d');c.fillStyle='#fffdf6';c.font='700 74px RRT,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('NEXT AREA',256,56);
  const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;tx.anisotropy=4;mesh(T,new THREE.MeshBasicMaterial({map:tx,transparent:true}),null,F);

  const back=g=>{const L=g.out||g.L,q=L.lanes[L.lanes.length-1],c=plen(q),n=c[c.length-1],a=along(q,c,g.out?Math.min(BACK+10,n/2):Math.max(0,n-BACK-25));clearEvents();
    Object.assign(P,{x:a.x,z:a.z,h:a.h,v:0,steer:0,ind:0,lift:g.lift,link:L});visit=null;task=null;for(const k of cars)if(Math.hypot(k.x-a.x,k.z-a.z)<14)spawn(k,80);};
  // a kapu túloldala: hol legyen a következő négyzet közepe; ha egy mentett terület már lefedi, az nyílik meg
  const ll=(x,z)=>[geo[0]-z/110540,geo[1]+x/(111320*Math.cos(geo[0]*Math.PI/180))];
  async function next(g){const u=[Math.sin(g.h),-Math.cos(g.h)],[la,lo]=ll(g.x+u[0]*60,g.z+u[1]*60);let hit=null;
    for(const p of await AREA.places()){if(Math.abs(p.la-geo[0])+Math.abs(p.lo-geo[1])<1e-4)continue;const m=HALF-Math.max(Math.abs(la-p.la)*110540,Math.abs(lo-p.lo)*111320*Math.cos(la*Math.PI/180));if(m>200&&(!hit||m>hit[0]))hit=[m,p];}
    const c=ll(g.x+u[0]*(HALF-250),g.z+u[1]*(HALF-250)),at=ll(g.x,g.z);
    return {k:hit&&hit[1].k,name:hit?hit[1].name:window.__MAPNAME||'',la:hit?hit[1].la:+c[0].toFixed(6),lo:hit?hit[1].lo:+c[1].toFixed(6),at:{la:at[0],lo:at[1],h:g.h},engine:ENG.on};}
  function ask(g){
    GATES.on=true;paused=true;for(const k in key)key[k]=false;P.v=0;let live=true;
    const d=document.createElement('div');d.id='gate';d.style.cssText='position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(52,57,66,.5);color:var(--ink);text-align:center';
    d.innerHTML='<div style="background:var(--cream);border:3px solid var(--ink);box-shadow:0 7px 0 var(--ink);border-radius:26px;padding:22px 26px;margin:14px;width:min(400px,86vw);box-sizing:border-box"><h2 style="margin:0 0 6px;font-size:23px">End of this area</h2><p role="status" style="margin:0 0 16px;min-height:22px">Load the next one?</p><button class="opt" style="background:var(--blue);font-size:18px;font-weight:700;padding:10px 20px">Load (Enter)</button><button class="opt" style="font-size:18px;padding:10px 20px;margin-right:0">Turn around (Esc)</button></div>';
    const [yes,no]=d.querySelectorAll('button'),say_=t=>{d.querySelector('p').textContent=t;};
    const close=()=>{live=false;GATES.keys=null;d.remove();back(g);paused=false;GATES.on=false;};
    const load=async()=>{if(yes.disabled)return;yes.disabled=true;yes.style.opacity=.5;say_('Downloading the map…');
      try{const n=await next(g);if(!n.k)n.text=await PICKER.download(n.la,n.lo,t=>{if(live)say_(t+'…');},()=>live);if(!live)return;
        if(n.text){n.name=PICKER.nameIn(n.text,n.la,n.lo)||n.name;say_('Planning the streets…');await new Promise(r=>setTimeout(r,60));await loadO2S();n.map=buildMap(n.text);n.map.PICK=1;delete n.text;} // még itt épül meg az úthálózat: ha nem sikerül, a régi terület megmarad
        if(!live)return;await AREA.put(n);if(live)location.reload();}
      catch(e){if(live){say_(e.message);yes.disabled=false;yes.style.opacity='';}}};
    const keys=e=>{e.stopImmediatePropagation();if(e.repeat)return;if(e.code==='Enter'){e.preventDefault();load();}else if(e.code==='Escape'){e.preventDefault();close();}};
    GATES.keys=keys;yes.onclick=load;no.onclick=close;document.body.appendChild(d);
  }
  GATES.check=()=>{for(const g of GATES.list){const dx=P.x-g.x,dz=P.z-g.z;if(Math.abs(dx)>16||Math.abs(dz)>16||Math.abs((P.lift||0)-g.lift)>2)continue;const s=Math.sin(g.h),c=-Math.cos(g.h),f=dx*s+dz*c;
      if(f<0||f>14||Math.abs(dx*c-dz*s)>g.w+2||Math.cos(P.h-g.h)*(P.v<0?-1:1)<.2)continue;
      if(exam||!geo||!window.AREA||!window.PICKER){back(g);msg('End of the map, turned around',true);}else ask(g);return true;}
    return false;};
  GATES.back=back;GATES.next=next;
}
