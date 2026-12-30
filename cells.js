/* Road Rules Trainer: a város csempékre bontva. Ami egy adott kamerából (fő kép, tükör, árnyék, vízfelszín) nem látszhat, azt a rajzolás egyben átugorja.
   Térképtől független: semmit nem név szerint ismer fel, csak azt nézi, hol van és mozog-e.
   - Tag: a jelenet egy álló, kis kiterjedésű eleme. A csempéjébe kerül; ha később elmozdul, magától visszakerül a jelenetbe.
   - Rész: egy városnyi, sok példányos tárgy (oszlop, pad, kuka) egy csempére eső darabja. Ha az eredeti megváltozik, a részek helyett újra az eredeti rajzolódik.
   A mátrixok képkockánként egyszer számolódnak, a nem látszó csempékéi egyszer sem. A játék ciklusa hívja: initCells() a betöltés végén fut; CELLS.frame() az elején, CELLS.end() a végén. */
function initCells(){
  const SIZE=120,BIG=300,LEAST=12000,WIDE=360,TILES=400,REST=8,cells=new Map(),members=new Set(),splits=new Map(),seen=new Map();
  const box=new THREE.Box3(),ball=new THREE.Sphere(),v=new THREE.Vector3(),m4=new THREE.Matrix4(),pm=new THREE.Matrix4(),fr=new THREE.Frustum();
  let loose=-1,n=0,id=0,busy=false,fresh=false,small=null,turn=0;
  const grow=(b,s)=>{b.expandByPoint(v.copy(s.center).addScalar(s.radius));b.expandByPoint(v.copy(s.center).addScalar(-s.radius));};
  const sphere=g=>{if(!g.boundingSphere)g.computeBoundingSphere();return g.boundingSphere;};
  function cell(x,z,size=SIZE){const k=size+':'+Math.floor(x/size)+','+Math.floor(z/size);let c=cells.get(k);
    if(!c){c=new THREE.Group();c.matrixAutoUpdate=false;c.box=new THREE.Box3();c.done=-9;c.turn=turn++%REST;cells.set(k,c);scene.add(c);}return c;}
  // áthelyezés eseményhívások nélkül: a tárgy ugyanaz marad, csak máshol van a fában
  const move=(o,to)=>{const l=o.parent.children,i=l.indexOf(o);if(i>=0)l.splice(i,1);o.parent=to;to.children.push(o);};
  const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
  function bounds(o){ // a tárgy doboza, vagy null, ha nem lehet biztosan megmondani, hol látszik
    let ok=true;box.makeEmpty();o.traverse(q=>{if(q.isLight||q.isInstancedMesh||q.isCamera)ok=false;const g=q.geometry;if(!ok||!g)return;
      if(!q.frustumCulled||!g.attributes.position){ok=false;return;}if(!g.attributes.position.count)return;
      ball.copy(sphere(g)).applyMatrix4(q.matrixWorld);if(!(ball.radius>=0))ok=false;else grow(box,ball);});
    return ok&&!box.isEmpty()&&Math.max(box.max.x-box.min.x,box.max.z-box.min.z)<BIG*2?box:null;}
  /* ami áll, arra elég minden nyolcadik képen ránézni; ami egyszer megmozdult (sorompó, forgó tárgy), azt onnantól minden képen követjük */
  let sum=0;const add=o=>{const e=o.matrix.elements;sum+=e[0]+e[1]*2+e[2]*3+e[4]*5+e[5]*7+e[6]*11+e[8]*13+e[9]*17+e[10]*19+e[12]*23+e[13]*29+e[14]*31;};
  const stir=o=>{if(o.live)return;sum=0;o.traverse(add);if(o.sum_!==undefined&&o.sum_!==sum)o.live=true;o.sum_=sum;};
  const home=b=>{b.getCenter(v);return cell(v.x,v.z,Math.max(b.max.x-b.min.x,b.max.z-b.min.z)>220?TILES:SIZE);}; // a nagy darabnak nagy csempe jár
  function join(o){const b=bounds(o);if(!b)return;const c=home(b);c.box.union(b);move(o,c);
    o.at_=[o.position.x,o.position.y,o.position.z];members.add(o);}
  const leave=o=>{members.delete(o);if(o.parent&&o.parent.box){move(o,scene);if(o.small)small.loose.add(o.small);}};
  /* a rész láthatósága és anyaga az eredetié */
  function part(m,src){let own=true;m.isPart=true;
    Object.defineProperty(m,'visible',{get:()=>own&&shown(src),set:x=>{own=x;}});
    Object.defineProperty(m,'material',{get:()=>src.material,set:x=>{src.material=x;}});
    for(const k of ['castShadow','receiveShadow','renderOrder','userData','customDepthMaterial','onBeforeRender'])m[k]=src[k];m.matrixAutoUpdate=false;}
  const stamp=o=>o.instanceMatrix.version+'|'+(o.instanceColor?o.instanceColor.version:0)+'|'+o.count+'|'+o.geometry.id;
  function split(o){
    const g=o.geometry,s=sphere(g),by=new Map();if((g.index?g.index.count:g.attributes.position.count)/3*o.count<LEAST)return; // apróságért nem éri meg több hívás
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);m4.premultiply(o.matrixWorld);const e=m4.elements;if(Math.abs(m4.determinant())<1e-9)continue; // nulla méretű: nem látszik
      const c=cell(e[12],e[14],WIDE);(by.get(c)||by.set(c,[]).get(c)).push([i,m4.clone()]);}
    if(by.size<2)return;
    const rec={parts:[],stamp:stamp(o),mask:o.layers.mask};
    for(const [c,l] of by){const h=new THREE.BufferGeometry();h.index=g.index;h.attributes=g.attributes;box.makeEmpty(); // közös adatok, saját befoglaló gömb
      const m=new THREE.InstancedMesh(h,o.material,l.length);if(o.instanceColor)m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(l.length*3),3);
      l.forEach(([i,w],j)=>{m.setMatrixAt(j,w);if(o.instanceColor)for(let k=0;k<3;k++)m.instanceColor.array[j*3+k]=o.instanceColor.array[i*3+k];grow(box,ball.copy(s).applyMatrix4(w));});
      h.boundingSphere=box.getBoundingSphere(new THREE.Sphere());h.boundingSphere.radius+=2;c.box.union(box);
      part(m,o);m.layers.mask=o.layers.mask;m.parent=c;c.children.push(m);rec.parts.push(m);}
    o.layers.mask=0;splits.set(o,rec);}
  function unsplit(o){const r=splits.get(o);if(!r)return;splits.delete(o);o.layers.mask=r.mask;for(const m of r.parts){m.parent.remove(m);m.dispose();}}
  const instanced=f=>{const out=new Set([NAT.group,G_.soft,G_.night]),walk=o=>{if(out.has(o)||o.box)return;if(o.isInstancedMesh)f(o);for(const c of o.children)walk(c);};walk(scene);};
  function build(){
    scene.updateMatrixWorld(true);
    instanced(o=>{const m=[].concat(o.material);if(o.count>1&&!m.some(q=>q.transparent)&&seen.get(o)===stamp(o))split(o);});
    const stay=new Set([cam,skyDome,clouds,G_.soft,G_.night,NAT.group,player.g]);
    for(const o of scene.children.slice()){if(o.box||stay.has(o)||o.isLight)continue;
      if(o.cut)for(const q of o.children.slice()){if(!bounds(q))continue;const g=q.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=box.copy(g.boundingBox).applyMatrix4(q.matrixWorld).expandByScalar(6);const c=home(b);c.box.union(b);part(q,o);move(q,c);} // a már felszeletelt városnyi hálók
      else join(o);}
    for(const c of cells.values())c.box.expandByScalar(3);
    small=initSmall(stay);}
  /* a jelenet mátrixai képkockánként egyszer; a kamera minden képhez */
  scene.updateMatrixWorld=function(force){
    if(!force&&busy&&!fresh){cam.updateMatrixWorld();return;}
    fresh=false;id++;for(const c of this.children){if(c.box&&!force)continue;c.updateMatrixWorld(force);}};
  // minden kép előtt, a vetítés ismeretében: mely csempék látszanak
  scene.onBeforeRender=(r,s,c)=>{if(!cells.size)return;
    fr.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
    let sh=null;if(r.shadowMap.enabled&&r.shadowMap.needsUpdate&&sun.castShadow){sun.shadow.updateMatrices(sun);sh=sun.shadow.getFrustum();}
    for(const g of cells.values()){g.visible=!CELLS.on||fr.intersectsBox(g.box)||!!sh&&sh.intersectsBox(g.box);
      if(g.visible&&g.done!==id){const all=g.done!==id-1||(id+g.turn)%REST===0;g.done=id;
        for(const o of g.children)if(all||o.live){o.updateMatrixWorld();if(all&&!o.isPart)stir(o);if(o.small)small.follow(o.small);}}}
    if(small){if(loose!==id){loose=id;small.follow();}small.cull();}};
  const rm=scene.remove;scene.remove=function(...l){for(const o of l){if(members.has(o)){members.delete(o);o.parent.remove(o);if(o.small)small.follow(o.small);}else rm.call(this,o);}return this;};
  return {on:true,get small(){return small;},cells,members,splits,build,leave,unsplit,
    frame(){busy=fresh=true;n++;
      if(n===1)instanced(o=>seen.set(o,stamp(o)));else if(n===3)build();
      let k=n;for(const o of members){if(++k&3)continue;const p=o.position,a=o.at_;if(p.x!==a[0]||p.y!==a[1]||p.z!==a[2])leave(o);}
      for(const [o,r] of splits)if(stamp(o)!==r.stamp)unsplit(o);},
    end(){busy=false;}};
}
/* Egy álló csoport egyszínű dobozait (oszlop, talp, keret, test) egyetlen, csúcsonként színezett hálóvá fűzi: ugyanaz a kép, kevesebb rajzolási hívás. */
function fuse(g,kind='sign'){ // kind: a gyalogosok külön anyagot kapnak, hogy a hó és a nedvesség ne rájuk is hasson
  const l=g.isGroup?g.children.filter(o=>{const m=o.material;return o.isMesh&&!o.isInstancedMesh&&!o.children.length&&o.visible&&m.isMeshPhongMaterial&&!m.map&&!m.transparent&&!m.vertexColors&&!m.polygonOffset&&m.shininess===0&&m.side===THREE.FrontSide&&!o.renderOrder&&o.geometry.index;}):[];
  if(l.length<2||l.some(o=>o.castShadow!==l[0].castShadow||o.receiveShadow!==l[0].receiveShadow))return;
  const p=[],n=[],c=[],ix=[];
  for(const o of l){o.updateMatrix();const q=o.geometry.clone().applyMatrix4(o.matrix),b=p.length/3,P=q.attributes.position,N=q.attributes.normal,m=o.material.color;
    for(let i=0;i<P.count;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));c.push(m.r,m.g,m.b);}
    for(const i of q.index.array)ix.push(b+i);g.remove(o);}
  const q=new THREE.BufferGeometry();for(const [k,v] of [['position',p],['normal',n],['color',c]])q.setAttribute(k,new THREE.Float32BufferAttribute(v,3));q.setIndex(ix);
  const o=new THREE.Mesh(q,fuse[kind]||(fuse[kind]=new THREE.MeshPhongMaterial({vertexColors:true,shininess:0,specular:0})));o.castShadow=l[0].castShadow;o.receiveShadow=l[0].receiveShadow;Object.assign(o.userData,l[0].userData);g.add(o);
}
