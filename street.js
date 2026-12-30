/* Villanyoszlopok légvezetékkel. initStreet() a játékkód végén fut; STREET.wires menet közben kapcsolható. */
function initStreet(){
  const S=window.STREET={wires:true,poles:0};
  const ramps=[];scene.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.gradientMap&&!ramps.length)ramps.push([m.gradientMap]);});
  /* ---------- villanyoszlopok a járda szélén, köztük és a házakhoz vezetékek ---------- */
  const TILE=160,tiles=new Map(),at=[],tile=(x,z)=>{const k=Math.floor(x/TILE)+','+Math.floor(z/TILE);let t=tiles.get(k);if(!t)tiles.set(k,t={x:(Math.floor(x/TILE)+.5)*TILE,z:(Math.floor(z/TILE)+.5)*TILE,poles:[],w:[]});return t;};
  const near=new Map(),nk=(x,z)=>Math.floor(x/10)*100003+Math.floor(z/10),free=(x,z,r)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const q of near.get(nk(x,z)+a*100003+b)||[])if(Math.hypot(q[0]-x,q[1]-z)<r)return false;return true;},hold=(x,z)=>{const k=nk(x,z);(near.get(k)||near.set(k,[]).get(k)).push([x,z]);};
  for(const l of lampsAt)hold(l[0],l[1]);for(const o of signList)hold(o.position.x,o.position.z);
  const wire=(a,b,sag)=>{const t=tile((a[0]+b[0])/2,(a[2]+b[2])/2),n=7;let p=a;for(let i=1;i<=n;i++){const u=i/n,q=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-sag*4*u*(1-u),a[2]+(b[2]-a[2])*u];t.w.push(...p,...q);p=q;}};
  const span=(a,b)=>{const L=Math.hypot(a.x-b.x,a.z-b.z),A=(q,s,y)=>[q.x+q.rx*s,q.y+y,q.z+q.rz*s],f=a.rx*b.rx+a.rz*b.rz<0?-1:1;for(const s of [-.8,0,.8])wire(A(a,s,8.25),A(b,s*f,8.25),L*.02+.1);wire(A(a,.14,6.9),A(b,.14*f,6.9),L*.028+.15);wire(A(a,.14,6.5),A(b,.14*f,6.5),L*.034+.15);};
  const house=(x,z,r)=>{let best=null,bd=r;for(let k=0;k<16;k++){const a=k*.3927;for(let d=2;d<bd;d+=1)if(houseIn(x+Math.cos(a)*d,z+Math.sin(a)*d)){bd=d;best=[x+Math.cos(a)*(d-.4),z+Math.sin(a)*(d-.4)];break;}}return best;};
  for(const e of E){if(e.lv||e.mw||e.ra)continue;const L=e.cl||(e.cl=plen(e.p).pop());if(L<34)continue;const n=Math.max(1,Math.round((L-24)/31)),side=e.i%2?1:-1,row=[];
    for(let i=0;i<=n;i++){let s=12+(L-24)*i/n,acc=0,k=1;while(k<e.p.length-1){const d=Math.hypot(e.p[k][0]-e.p[k-1][0],e.p[k][1]-e.p[k-1][1]);if(acc+d>=s)break;acc+=d;k++;}
      const a=e.p[k-1],b=e.p[k],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d,x0=a[0]+ux*(s-acc),z0=a[1]+uz*(s-acc);let P0=null;
      for(const g of [side,-side]){for(let o=1.5;o<13&&!P0;o+=.3){const x=x0-uz*g*o,z=z0+ux*g*o;if(onAsphalt(x,z,.45))continue;if(!inHouse(x,z,.5)&&free(x,z,1.5)&&Math.abs(terrY(x,z)-groundY(x,z))<.6)P0={x,z,y:groundY(x,z),rx:-uz*g,rz:ux*g,ux,uz};break;}if(P0)break;}
      if(P0){const h=house(P0.x,P0.z,17);if(!h)continue;P0.h=h;P0.i=row.length;row.push(P0);hold(P0.x,P0.z);at.push(P0);tile(P0.x,P0.z).poles.push(P0);}}
    for(let i=1;i<row.length;i++)if(Math.hypot(row[i].x-row[i-1].x,row[i].z-row[i-1].z)<52){span(row[i-1],row[i]);row[i].on=row[i-1].on=1;}
    for(const q of row)if(q.i%2===0){const t=[q.h[0],terrY(q.h[0],q.h[1])+Math.min(5.2,4),q.h[1]];wire([q.x,q.y+6.7,q.z],t,.35);}}
  S.poles=at.length;
  const geo=(()=>{const P_=[],N=[],K=[],cyl=(r0,r1,y0,y1,x,z,n,c)=>{const g=new THREE.CylinderGeometry(r1,r0,y1-y0,n,1,false).toNonIndexed();add(g,x,(y0+y1)/2,z,c);},box=(w,h,d,x,y,z,c)=>add(new THREE.BoxGeometry(w,h,d).toNonIndexed(),x,y,z,c),add=(g,x,y,z,c)=>{const p=g.attributes.position,n=g.attributes.normal,q=C(c);for(let i=0;i<p.count;i++){P_.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);N.push(n.getX(i),n.getY(i),n.getZ(i));K.push(q.r,q.g,q.b);}};
    cyl(.17,.11,-.4,8.7,0,0,7,'#807a78');box(2,.1,.1,0,8.05,0,'#5c524e');box(.5,.08,.08,.12,6.72,0,'#5c524e');for(const x of [-.8,0,.8])cyl(.05,.05,8.1,8.27,x,0,5,'#d9d4c6');const tr=P_.length/3;cyl(.27,.27,6.9,7.75,.36,0,8,'#998e87');box(.3,.45,.2,-.2,1.5,0,'#8a939b');
    return (all)=>{const n=all?P_.length:tr*3,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P_.slice(0,n),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N.slice(0,n),3));g.setAttribute('color',new THREE.Float32BufferAttribute(K.slice(0,n),3));return g;};})();
  const gA=geo(true),gB=geo(false),pm=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:ramps[0]&&ramps[0][0]}),wm=new THREE.LineBasicMaterial({color:C('#15171d')}),root=new THREE.Group();scene.add(root);const M=new THREE.Matrix4();
  for(const t of tiles.values()){t.g=new THREE.Group();for(const [g,l] of [[gA,t.poles.filter(q=>q.i%3===1)],[gB,t.poles.filter(q=>q.i%3!==1)]])if(l.length){const m=new THREE.InstancedMesh(g,pm,l.length);l.forEach((q,i)=>{M.makeBasis(new THREE.Vector3(q.rx,0,q.rz),new THREE.Vector3(0,1,0),new THREE.Vector3(-q.rz,0,q.rx));M.setPosition(q.x,q.y,q.z);m.setMatrixAt(i,M);});m.frustumCulled=false;m.castShadow=true;m.userData.noInk=true;t.g.add(m);}
    if(t.w.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(t.w,3));const l=new THREE.LineSegments(g,wm);l.userData.noInk=true;t.g.add(l);}t.g.visible=false;root.add(t.g);}
  S.update=p=>{root.visible=S.wires;if(!S.wires)return;const far=Math.min(GX.far,260);for(const t of tiles.values())t.g.visible=Math.max(Math.abs(t.x-p.x),Math.abs(t.z-p.z))<far+TILE/2;};
  const h0=HOUSES.update;HOUSES.update=function(p,d,f){S.update(p);return h0(p,d,f);};
  dayApply();
}
