/* Az út- és járdafelület helye az utca mentén: minden háromszög a legközelebbi út egyenes darabjához igazodik, így a járdalapok és a keréknyomok bármilyen térképen követik az utcát.
   Négy szám csúcsonként: méter az utca mentén, méter keresztben az első sáv szélétől, sávszélesség (0 = nincs közel út), az utca hossza. */
function streetCoords(roads,walks){
  const CELL=24,REACH=16,grid=new Map(),segs=[],key=(i,k)=>i*100003+k;
  for(const e of E){if(!e.p||e.p.length<2)continue;const l=e.lanes&&e.lanes[0]&&e.lanes.map(q=>q.q).sort((a,b)=>a[0]-b[0])[0]||[0,3.5];let s=0;const L=plen(e.p).pop();
    for(let j=1;j<e.p.length;j++){const a=e.p[j-1],b=e.p[j],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<.01)continue;
      const q={x:a[0],z:a[1],ux:(b[0]-a[0])/d,uz:(b[1]-a[1])/d,d,s,L,w:l[1]||3.5,o:l[0]-(l[1]||3.5)/2,r:e.w||4};s+=d;const n=segs.push(q)-1;
      for(let i=Math.floor((Math.min(a[0],b[0])-REACH)/CELL);i<=Math.floor((Math.max(a[0],b[0])+REACH)/CELL);i++)for(let k=Math.floor((Math.min(a[1],b[1])-REACH)/CELL);k<=Math.floor((Math.max(a[1],b[1])+REACH)/CELL);k++){const c=grid.get(key(i,k));c?c.push(n):grid.set(key(i,k),[n]);}}}
  const near=(x,z,out)=>{let best=null,bd=out;for(const n of grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[]){const q=segs[n],dx=x-q.x,dz=z-q.z,t=Math.max(0,Math.min(q.d,dx*q.ux+dz*q.uz)),d=Math.hypot(dx-q.ux*t,dz-q.uz*t)-q.r;if(d<bd){bd=d;best=q;}}return best;};
  const put=(m,out)=>{const g=m.geometry,p=g.attributes.position;if(g.index||g.attributes.atStreet||!p||!p.count)return;const a=p.array,v=new Float32Array(p.count*4);
    for(let i=0;i<p.count;i+=3){const c=i*3,q=near((a[c]+a[c+3]+a[c+6])/3,(a[c+2]+a[c+5]+a[c+8])/3,out);if(!q)continue;
      for(let k=0;k<3;k++){const dx=a[c+k*3]-q.x,dz=a[c+k*3+2]-q.z,o=(i+k)*4;v[o]=q.s+dx*q.ux+dz*q.uz;v[o+1]=dz*q.ux-dx*q.uz-q.o;v[o+2]=q.w;v[o+3]=q.L;}}
    g.setAttribute('atStreet',new THREE.BufferAttribute(v,4));};
  for(const m of roads)put(m,.5);for(const m of walks)put(m,8);}
/* Road Rules Trainer: a játék órája, évszaka, időjárása és grafikai beállításai vezérlik az atmosphere modult. A betöltés végén, initPalette() után fut.
   A játék saját havát (keréknyom, menedék a híd alatt) és tükröző nedves útját megtartja: ezek erősségét adja meg, hogy a hó lassan olvadjon, az út lassan száradjon. */
function initAtmosphere(){
  const quality=()=>GX.preset==='verylow'||GX.preset==='low'?'low':GX.preset==='medium'?'medium':'high';
  const old=scene.fog,A=ATMOSPHERE.createAtmosphere(renderer,scene,{quality:quality(),lights:{sun,hemisphere:hemi},sky:false}),fx=new ATMOSPHERE.ScreenFX(renderer,quality());
  skyDome.material=A.sky; // a meglévő égbolt új anyaga: a tükrök és a vízfelszín ugyanúgy kezelik tovább
  const state={timeOfDay:tod,season:0,weather:'clear'};

  /* a játék near/far értékekkel állítja a ködöt (látótáv, térképnézet, hópelyhek): a sűrűséget ezután a modul adja, csak a felülnézet írja felül */
  const f=A.fog;let near=90,far=260;const dens=()=>{if(DEV.view)f.density=1.665/(near+far);};
  Object.defineProperty(f,'near',{get:()=>near,set:v=>{near=v;dens();}});Object.defineProperty(f,'far',{get:()=>far,set:v=>{far=v;dens();}});

  /* mi micsoda: az útfelület, a felfestés és a növény a játék saját változóiból derül ki, térképtől függetlenül */
  const SL=ATMOSPHERE.SLOTS,sl=n=>SL.indexOf(n),lin=h=>new THREE.Color(h).convertSRGBToLinear(),HR='floor(vHo.y*15.9375)',own={reflection:false,snow:false},
    maps=new Map([...ROAD.map(r=>[r.map,['road','road']]),[PAVE.map,['sidewalk','sidewalk']],[LAWN.map,['ground','grass']]]),
    // a házak szerepszáma → felület (houses.js ROLE); ami nincs itt (üveg, felirat, fém), azt nem lehet képpel borítani
    PART=[[0,'wall'],[1,'trim'],[2,'trim'],[4,'roof'],[6,'door'],[7,'base'],[10,'balcony'],[11,'flat'],[13,'balcony'],[14,'leaves']].reduce((t,[n,k])=>`${HR}==${n}.?${sl(k)}:${t}`,'-1'),
    HOUSE={snow:false,glass:'0.',wall:`(${HR}<.5||abs(${HR}-7.)<.5||atUp.y>.9?1.:0.)`,seed:'(floor(vHo.w*255.+.5)+floor(vHo.z*255.+.5)*1.37)',part:`(${PART})`,face:'vHn'}, // 3 = üveg, 0 = fal, 7 = lábazat; seed: a ház saját színsora és eltérése
    // az egyszínű burkolatok az anyaguk színéről ismerhetők fel; saját mintája csak a villamospálya kövezetének van
    FLAT=[[0xd8cdb8,'path'],[0xc9604a,'bike'],[0xd98a63,'bike'],[0xc5c4c8,'kerb'],[0xc7c5c7,'tram'],[0xe8d6a4,'sand'],[0xaeb1ad,'rock'],[0x9da0a6,'square'],[0xc9c6bd,'bridge'],[0xc8c8c8,'bridge'],[0xbdb8ac,'bridge'],[0xaaa69b,'bridge']].map(([h,k])=>[lin(h),k]),
    slotOf=m=>{if(m.map)return 'tram';const c=m.color,q=FLAT.find(([f])=>Math.abs(f.r-c.r)+Math.abs(f.g-c.g)+Math.abs(f.b-c.b)<.02);return q&&q[1];};
  const skip=new Set([player.g,cockpit,skyDome,clouds,WATER.mesh,RIVERS.water,bodyI,headI,hairI,legI,armI,...cars.map(c=>c.m.g),...Object.values(EMG).map(e=>e.g),...peds.map(p=>p.g),...trams.flatMap(t=>t.segs)].filter(Boolean));
  const plants=new Set(),marks=new Set([window.__zebra].filter(Boolean).map(o=>o.material));
  const wet=m=>m===WATER.mat;
  function role(o,m){
    const u=o.userData,as=(role,slot,more)=>({role,options:{...own,...more,slot}});
    if(m.transparent||m.emissiveMap||wet(m))return null;
    if(plants.has(o))return as('foliage','leaves',{tint:0,...(o.geometry.attributes.aK?{stem:'aK',part:`(vAtPart>.5?${sl('leaves')}:${sl('trunk')})`}:{})}); // a lombszínt fajtánként a játék adja
    const r=maps.get(m.map);if(r)return as(r[0],r[1],r[0]==='ground'?{tint:.8}:{});
    if('flatRoad' in u)return as('ground','square',{tint:.8}); // a domborzat: ami zöld rajta, az fű, a többi burkolat
    if(u.bank)return as('ground','rock',{tint:.8}); // folyópart: fű, homok vagy kő
    if(marks.has(m)||o.renderOrder===1&&u.road&&m.isMeshPhongMaterial&&!m.map||u.road!==undefined&&!o.isInstancedMesh&&!m.map&&!m.vertexColors&&Math.min(m.color.r,m.color.g,m.color.b)>.75)return as('marking'); // minden fehér csík a burkolaton (bicikliút, parkoló) festék, nem kövezet
    if(u.kerb)return as('sidewalk','kerb'); // példányosított szegélykő: a körforgalmi sávelválasztó
    if(o.isInstancedMesh)return u.onTerr&&!u.road?as('vehicle'):as('prop',u.onTerr?'bridge':'street'); // onTerr: parkoló autók, illetve híd és korlát
    if(/house/.test(m.customProgramCacheKey()))return {role:'building',options:HOUSE};
    if(u.onTerr&&u.road&&!m.vertexColors)return as('building','fence'); // fal, kerítés
    if(u.road===undefined)return m.isMeshStandardMaterial&&!m.vertexColors?as('building','fence'):as('building',undefined,{wall:'0.'}); // tábla, lámpa, cégér: sima marad
    return as('sidewalk',m.vertexColors?'bridge':slotOf(m));}
  /* talaj (ground-surface.js): tócsa csak burkolaton lehet; a fű, föld, homok és kő nedvesen csak sötétebb, és nem tükrözi laposan a napot. A nedvességet itt ez a modul adja, nem az atmosphere */
  const GROUND_=new GROUND.GroundSurface({contactWalls:0,contactCurbs:0,contactTrees:0});GROUND_.uniforms.gsSkyTop=skyU.top;GROUND_.uniforms.gsSkyHorizon=skyU.hor;
  const wallsMap=new GROUND.ContactMap({walls:DATA.H.map(b=>[...b.p,b.p[0]])});GROUND_.setContactMap(wallsMap);
  const GREEN='max(atIsGrass,step(vColor.b,vColor.r*.5))', // a domborzaton a csúcsszín mondja meg: zöld és sárga = fű és homok, a többi burkolat
    kindOf=(r,o)=>{const s=r&&r.options.slot,w={worldPosition:'vAtPos'};if(!r)return null;
      return r.role==='road'?['paved',{...w,paint:true,reflection:false}]:r.role==='marking'?['marking',{...w,reflection:false}]:r.role==='ground'?['soil','flatRoad' in o.userData?{...w,soilMask:GREEN}:w]
        :r.role==='sidewalk'?s==='sand'||s==='rock'?['soil',w]:['paved',{...w,reflection:false}]:null;},
    dryRole=(o,m)=>{if(m.userData.vehicle)return null;const r=role(o,m);if(kindOf(r,o))r.options.wetness=false;return r;};
  {const R=[],W=[],pics=new Set(ROAD.map(q=>q.map));scene.traverse(o=>{if(!o.isMesh||!o.material||!o.material.map)return;if(pics.has(o.material.map))R.push(o);else if(o.material.map===PAVE.map)W.push(o);});streetCoords(R,W);}
  // a víz saját árnyalót használ: a választott kép két, egymással szemben úszó rétegben kerül rá, a hab alá
  function waterPicture(m){const w0=m.onBeforeCompile,u=A.surfaces.uniforms,end='/*water-color*/';if(!renderer.capabilities.isWebGL2)return;
    m.onBeforeCompile=(s,q)=>{w0.call(m,s,q);s.uniforms.atPics=u.atPics;s.uniforms.atReliefs=u.atReliefs;s.uniforms.atUse=u.atUse;
      s.fragmentShader=`uniform highp sampler2DArray atPics,atReliefs;uniform vec4 atUse[${SL.length}];\n`+s.fragmentShader.replace(end,`
  {vec4 u=atUse[${sl('water')}];if(u.x>.5){vec2 a=vWorld.xz*u.y,d=vec2(.8,.6)*uTime*.12*u.y;vec3 p=vec3(a+d,u.x-1.),q=vec3(.37-a*.83+d,u.x-1.),t=pow((texture(atPics,p).rgb+texture(atPics,q).rgb)*.5,vec3(2.2));
    vec2 n=texture(atReliefs,p).rg-texture(atReliefs,q).rg;N=normalize(N+vec3(n.x,0.,-n.y)*.35);
    color=mix(color*dot(t,vec3(.2126,.7152,.0722))/u.w,t,mod(u.z,2.));}}`);};m.customProgramCacheKey=()=>'water|pic';m.needsUpdate=true;}
  waterPicture(WATER.mat);
  {const n=512,el=DATA.EL;if(el){const w=(el.nx-1)*el.s,d=(el.nz-1)*el.s,H=new Float32Array(n*n);let lo=1e9;for(let k=0;k<n;k++)for(let i=0;i<n;i++)lo=Math.min(lo,H[k*n+i]=terrY(el.x0+(i+.5)/n*w,el.z0+(k+.5)/n*d));
    const t=new THREE.DataTexture(Uint16Array.from(H,v=>THREE.DataUtils.toHalfFloat(v-lo)),n,n,THREE.RedFormat,THREE.HalfFloatType);t.internalFormat='R16F';t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;A.surfaces.setGround(t,el.x0,el.z0,w,d,lo);}}
  function scan(list){if(!list)NAT.group.traverse(o=>plants.add(o));for(const g of list||scene.children)for(const c of g.box?g.children:[g])if(!skip.has(c)&&c!==G_.soft&&c!==G_.night){A.enhanceScene(c,dryRole);GROUND_.enhanceScene(c,(o,m)=>{if(sorted.has(m)||!A.surfaces.has(m))return null;sorted.add(m);return kindOf(role(o,m),o);});}}
  /* menet közben apránként nézi át a várost: képenként néhány tárgyat, hogy ne akadjon */
  const sorted=new WeakSet();let turn=0;
  function scanSome(){const l=scene.children,n=Math.ceil(l.length/120);if(turn>=l.length){turn=0;NAT.group.traverse(o=>plants.add(o));}scan(l.slice(turn,turn+=n));}

  // a tükrök és a vízfelszín képe már kész kép: ne kapjon még egy tónusleképezést
  const shots=[rt.texture,...sides.map(s=>s.t.texture)],flat=o=>{const m=o.material;if(m&&m.map&&shots.includes(m.map)){m.toneMapped=false;m.needsUpdate=true;}};scene.traverse(flat);cam.traverse(flat);hud.traverse(flat);

  const WX_={clear:'clear',overcast:'overcast',rain:'rain',storm:'rain',wet:{clear:.45,overcast:.55},fog:'fog',snow:'snow'};
  function put(dt){
    state.timeOfDay=tod;state.season=NAT.S.season;state.weather=WX_[weather]||'clear';state.wetness=weather==='wet'?.9:undefined;state.snowAmount=WARM&&weather!=='snow'?0:undefined;A.viewDistance=GX.far;
    const F=A.updateAtmosphere(state,dt);
    // víz, esőcseppek, hópelyhek, távoli dombok: ugyanaz az ég és ugyanaz a köd
    skyU.top.value.copy(F.zenith);skyU.hor.value.copy(F.horizon);skyU.sunDir.value.copy(F.lightDirection);skyU.sunCol.value.copy(sun.color);skyU.grey.value=1-Math.min(1,sun.intensity/.35);
    old.color.copy(f.color);
    {const u=A.surfaces.uniforms,dry=1-F.snowAmount;u.atWet.value*=dry;u.atLitter.value*=WARM?0:dry;} // a hó alatt nincs se tócsa, se avar
    GROUND_.set({wetness:F.wetness,cover:F.snowAmount});VISUALS.updateVehicleAtmosphere({wetness:F.wetness*(1-F.snowAmount),night:F.night,zenith:F.zenith,horizon:F.horizon,sunDirection:F.lightDirection,sunColor:sun.color,fogDensity:f.density,dt});if(GROUND_.uniforms.gsContact.value.y)wallsMap.update(P.x,P.z);
    for(const m of roadMats){m.roughness=.95;m.metalness=0;m.color.setScalar(1);} // a nedvességet az árnyaló számolja
    sun.castShadow=!!GX.shadows&&quality()!=='low';
    SNOW.level=SNOW.on&&SNOW.cover?F.snowAmount*SNOW.depth:null;RAIN.level=RAIN.on&&RAIN.road?F.wetness*(1-F.snowAmount):null;
    return F;}
  const hills=new THREE.Color(); // a távoli dombok színe évszakonként
  window.ATMO={A,fx,ground:GROUND_,state,put,scan,night:()=>A.frame.night,hill:()=>hills.setHex([0xa9bb86,0xa6b283,0xa8a383,0xb4babc][NAT.S.season])};

  const d0=dayApply;dayApply=function(){d0();put(1e-6);};
  const s0=dayStep;dayStep=function(dt){s0(dt);scanSome();put(Math.max(dt,1e-6));};
  followSun=()=>A.follow({x:P.x,y:carY(),z:P.z});
  const g0=applyGfx;applyGfx=function(){g0();const q=quality();A.setQuality(q);VISUALS.setQuality(q);fx.aoSamples=GX.ao===false?0:ATMOSPHERE.QUALITY[q].aoSamples;fx.bloom=ATMOSPHERE.QUALITY[q].bloom;GROUND_.set({contactWalls:fx.aoSamples?0:.25}); // High fokozaton a házak tövét már az fx árnyékolja
    };
  // érintkezési árnyék és ragyogás: a kész városképre, a tükrök kerete előtt
  afterPass=c=>{if(c.isPerspectiveCamera&&!renderer.getRenderTarget())fx.render(c,A.frame);};
  for(const m of [...Object.values(signMatC),...Object.values(nameMats)]){m.toneMapped=false;m.needsUpdate=true;} // a táblák színe pontosan a szabványos marad
  scan();A.updateAtmosphere(state,0);applyLight();initTextures(A.surfaces);
}
