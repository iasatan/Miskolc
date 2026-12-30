/* Road Rules Trainer: az apró tárgyak (lámpák, táblák, doboztestek) közös rajzolása. Ami ugyanabból az anyagból van, egyetlen hálóban, egyetlen rajzolási hívással készül.
   Térképtől független: semmit nem név szerint ismer fel. Az eredeti tárgyak a helyükön maradnak, a játék ugyanúgy mozgatja, rejti, átszínezi őket; itt csak a másolatuk követi, ami változott.
   A mozgók külön hálóba kerülnek, hogy az állókat ne kelljen újra feltölteni; ami mozog és nem apró, visszakapja a saját rajzolását.
   A cells.js hívja: initSmall() a csempék felépítése után, majd follow(), amikor egy tárgy mátrixai frissek, és cull() minden kép előtt. */
function initSmall(skip){
  const MOST=1000,MOVING=100,FEW=4,plain=new THREE.MeshBasicMaterial(),sets=new Map(),tops=[],v=new THREE.Vector3(),nm=new THREE.Matrix3();
  const len=g=>g.index?g.index.count:g.attributes.position.count;
  const layout=g=>g.smallKey||(g.smallKey=Object.keys(g.attributes).sort().map(k=>{const a=g.attributes[k];return k+a.itemSize+a.array.constructor.name+a.normalized;}).join());
  function fits(o){const m=o.material,g=o.geometry;
    if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.isPart||!m||Array.isArray(m)||m.isShaderMaterial||!g.attributes.position||o.userData.flatRoad)return false;
    if(!(o.layers.mask&1)||o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||o.customDepthMaterial||Object.keys(g.morphAttributes).length||g.drawRange.count!==Infinity)return false;
    const n=len(g),p=g.attributes.position;if(!n||n/3>MOST)return false;
    return p.itemSize===3&&p.array instanceof Float32Array&&(!g.attributes.normal||g.attributes.normal.array instanceof Float32Array)&&!Object.values(g.attributes).some(a=>a.isInterleavedBufferAttribute||a.usage!==THREE.StaticDrawUsage);}
  // egyszínű, árnyékolatlan anyag: csak a színe a lényeg, azt a csúcsok viszik, így a különböző színűek is összeférnek
  const flat=m=>m.flatKey===undefined?(m.flatKey=m.isMeshBasicMaterial&&!m.vertexColors&&m.onBeforeCompile===plain.onBeforeCompile&&['map','alphaMap','aoMap','envMap','lightMap','specularMap','wireframe','polygonOffset','alphaTest','clippingPlanes','stencilWrite'].every(k=>!m[k])&&m.opacity===1?[m.side,m.fog,m.toneMapped,m.depthTest,m.depthWrite,m.depthFunc,m.colorWrite,m.blending].join():''):m.flatKey;
  const keyOf=r=>{const o=r.o,m=o.material;return [flat(m)?'szin'+flat(m):m.uuid,+o.castShadow,+o.receiveShadow,o.renderOrder,+r.moves,layout(o.geometry)].join('|');};
  function setFor(r){const o=r.o,g=o.geometry,key=keyOf(r);let s=sets.get(key);if(s)return s;
    s={flat:!!flat(o.material),cells:new Map(),nv:0,ni:0,cv:0,ci:0,on:0,free:new Map(),at:{}};for(const k in g.attributes){const a=g.attributes[k];s.at[k]={type:a.array.constructor,size:a.itemSize,norm:a.normalized};}
    let mat=o.material;if(s.flat){mat=new THREE.MeshBasicMaterial();mat.copy(o.material);mat.color.set(0xffffff);mat.vertexColors=true;s.at.color={type:Float32Array,size:3,norm:false};}
    const m=s.mesh=new THREE.Mesh(new THREE.BufferGeometry(),mat);m.isPart=true;m.frustumCulled=false;m.matrixAutoUpdate=false;m.visible=false;
    m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;m.renderOrder=o.renderOrder;m.userData=o.userData;scene.add(m);sets.set(key,s);return s;}
  function room(s,v_,i_){if(s.nv+v_<=s.cv&&s.ni+i_<=s.ci)return;
    s.cv=Math.max(s.nv+v_,s.cv*2,64);s.ci=Math.max(s.ni+i_,s.ci*2,128);const old=s.mesh.geometry,g=new THREE.BufferGeometry();
    for(const k in s.at){const a=s.at[k],q=new a.type(s.cv*a.size);if(s.nv)q.set(old.attributes[k].array.subarray(0,s.nv*a.size));g.setAttribute(k,new THREE.BufferAttribute(q,a.size,a.norm));}
    const ix=new Uint32Array(s.ci);if(s.ni)ix.set(old.index.array.subarray(0,s.ni));g.setIndex(new THREE.BufferAttribute(ix,1));old.dispose();s.mesh.geometry=g;}
  const dirty=(a,from,n)=>{const r=a.updateRange;if(r.count<0){r.offset=from;r.count=n;}else{const e=Math.max(r.offset+r.count,from+n);r.offset=Math.min(r.offset,from);r.count=e-r.offset;}a.needsUpdate=true;};
  function shape(r){ // a csúcsok a világban
    const s=r.set,g=r.o.geometry,w=r.o.matrixWorld,a=s.mesh.geometry.attributes,P=a.position,N=a.normal,p=g.attributes.position,n=g.attributes.normal,b=r.at.v;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(w).toArray(P.array,(b+i)*3);}dirty(P,b*3,p.count*3);
    if(n){nm.getNormalMatrix(w);for(let i=0;i<n.count;i++)v.fromBufferAttribute(n,i).applyNormalMatrix(nm).toArray(N.array,(b+i)*3);dirty(N,b*3,n.count*3);}
    r.w.set(w.elements);}
  function tint(r){const c=r.o.material.color,a=r.set.mesh.geometry.attributes.color,{v:b,nv}=r.at;r.c.copy(c);for(let i=0;i<nv;i++)c.toArray(a.array,(b+i)*3);dirty(a,b*3,nv*3);}
  function show(r,on){if(r.on===on)return;r.on=on;const s=r.set,a=s.mesh.geometry.index,t=a.array,g=r.o.geometry,ix=g.index&&g.index.array,{i,v:b,ni}=r.at;
    if(!on)t.fill(0,i,i+ni);else{for(let k=0;k<ni;k++)t[i+k]=b+(ix?ix[k]:k);if(r.o.matrixWorld.determinant()<0)for(let k=0;k+2<ni;k+=3){const c=t[i+k+1];t[i+k+1]=t[i+k+2];t[i+k+2]=c;}}
    dirty(a,i,ni);s.on+=on?1:-1;
    if(on)r.cell=r.top.parent;const n=(s.cells.get(r.cell)||0)+(on?1:-1);if(n)s.cells.set(r.cell,n);else s.cells.delete(r.cell);}
  function enter(r){const o=r.o,g=o.geometry,s=r.set=setFor(r),nv=g.attributes.position.count,ni=len(g),k=nv+'|'+ni,f=s.free.get(k);
    if(f&&f.length)r.at=f.pop();else{room(s,nv,ni);r.at={v:s.nv,i:s.ni,nv,ni};s.nv+=nv;s.ni+=ni;s.mesh.geometry.setDrawRange(0,s.ni);}
    for(const k in s.at)if(g.attributes[k]&&k!=='position'&&k!=='normal'){const a=s.mesh.geometry.attributes[k],z=a.itemSize;a.array.set(g.attributes[k].array.subarray(0,nv*z),r.at.v*z);dirty(a,r.at.v*z,nv*z);}
    r.m=o.material;r.g=g;r.on=false;shape(r);if(s.flat)tint(r);}
  function exit(r){show(r,false);const k=r.at.nv+'|'+r.at.ni,f=r.set.free;(f.get(k)||f.set(k,[]).get(k)).push(r.at);}
  const same=(a,b)=>{for(let i=0;i<15;i++)if(a[i]!==b[i])return false;return true;};
  const seen=(o,top)=>{for(;o!==top;o=o.parent)if(!o||!o.visible)return false;return true;};
  const add=top=>{const list=[];top.traverse(o=>{if(fits(o))list.push({o,top,moves:false,w:new Float64Array(16),c:new THREE.Color()});});if(list.length)tops.push({top,list,on:null});};
  for(const c of scene.children.slice())if(c.box)c.children.slice().forEach(o=>{if(!o.isPart)add(o);});else if(!skip.has(c)&&!c.isLight&&!c.isPart)add(c);
  // amiből csak egy-kettő van az egész térképen, azon nincs mit összevonni
  const many=new Map();for(const t of tops)for(const r of t.list){const k=keyOf(r);many.set(k,(many.get(k)||0)+1);}
  for(const t of tops){t.list=t.list.filter(r=>many.get(keyOf(r))>=FEW);for(const r of t.list){enter(r);r.o.layers.disable(0);}}
  const loose=new Set(tops.filter(t=>!t.top.parent.box));for(const t of tops)t.top.small=t;
  function follow(one){ // egy csempén belüli tárgyat a csempe jelez, a szabadon mozgókat minden képen megnézzük
    for(const t of one?[one]:loose){const p=t.top.parent,on=t.top.visible&&!!p&&(p===scene||!!p.box);if(!on&&t.on===false)continue;t.on=on;let gone=false;
      for(const r of t.list){const o=r.o;
        if(!on||!seen(o,t.top)){show(r,false);continue;}
        if(o.material!==r.m||o.geometry!==r.g){exit(r);if(!fits_(o)){r.out=gone=true;o.layers.enable(0);continue;}enter(r);}
        else if(!same(o.matrixWorld.elements,r.w)){
          if(!r.moves){exit(r);if(r.at.ni/3>MOVING){r.out=gone=true;o.layers.enable(0);continue;}r.moves=true;enter(r);}else shape(r);}
        if(r.set.flat&&!r.c.equals(o.material.color))tint(r);
        if(r.on&&r.cell!==t.top.parent)show(r,false);
        show(r,true);}
      if(gone)t.list=t.list.filter(r=>!r.out);}}
  const fits_=o=>{o.layers.enable(0);const k=fits(o);if(k)o.layers.disable(0);return k;};
  // minden kép előtt: amelyik hálónak nincs tagja látszó csempében, kimarad
  function cull(){for(const s of sets.values()){let on=false;for(const c of s.cells.keys())if(c.visible){on=true;break;}s.mesh.visible=on;}}
  return {sets,tops,loose,follow,cull};
}
