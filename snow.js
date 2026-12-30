/* Snow for Road Rules Trainer. Needs rain.js: call initSnow(initRain()) once, when the map is ready.
   Parts, each with a switch in SNOW: flakes in the air, snow cover, wheel tracks, flakes on the glass, powder behind the cars.
   Nothing here depends on the map: the cover follows the direction of the surfaces, the tracks follow the lanes and the cars. */
const SNOW={on:true,flakes:true,cover:true,tracks:true,glass:true,powder:true,amount:1,wind:.3,depth:.85,level:null}; // level: 0-1 = the cover is set from outside (atmosphere), null = by the weather

function initSnow(kit){
  const {U,SKY,NL,sprite}=kit, V3=()=>new THREE.Vector3();
  const active=()=>SNOW.on&&weather==='snow';
  const S={sAmt:{value:0},sBox:{value:new THREE.Vector3(1e9,1e9,1)},sRut:{value:null},sTrk:{value:null},sTop:{value:null},sIn:{value:0},sTrkOn:{value:1},sEye:{value:V3()},sY:{value:0},sOff:{value:V3()},sVel:{value:V3()}};

  /* ---------- wheel tracks: a picture from above around the camera; lanes give the old ruts, moving cars add fresh ones.
     Red: how deep the track is, green: its height, so a bridge and the road under it keep their own tracks ---------- */
  const SIZE=180, STEP=20, RES=2048, TN=4000;
  const flat=()=>{const t=new THREE.WebGLRenderTarget(RES,RES,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,format:THREE.RGBAFormat});t.texture.generateMipmaps=false;return t;};
  let rtRut=null,rtTrk=null,ruts=null;const eyeCam=new THREE.Camera(),sceneRut=new THREE.Scene(),sceneTrk=new THREE.Scene();
  const top=(vs,extra='')=>({uniforms:{sBox:S.sBox,sY:S.sY,rNow:U.rNow},transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
    vertexShader:`uniform vec3 sBox;uniform float rNow,sY;varying float e,k,y;${extra}void main(){vec2 p;${vs}gl_Position=vec4((p-sBox.xy)*sBox.z*2.,0.,1.);}`,
    fragmentShader:'uniform float sY;varying float e,k,y;void main(){float a=(1.-smoothstep(.25,1.,abs(e)))*k;gl_FragColor=vec4(a,clamp((y-sY)/64.+.5,0.,1.),0.,1.);}'});
  function buildRuts(){
    const pos=[],edge=[],ix=[];
    for(const L of links)for(const q of L.lanes){if(q.length<2)continue;const f=eLift(L.e),hs=q.map(c=>groundY(c[0],c[1])+(f?f(c[0],c[1]):0));
      for(const o of [-.76,.76]){const b=pos.length/3;
        q.forEach((c,i)=>{const a=q[Math.max(0,i-1)],d=q[Math.min(q.length-1,i+1)];let x=d[0]-a[0],z=d[1]-a[1];const l=Math.hypot(x,z)||1;x/=l;z/=l;
          for(const s of [-1,1]){const w=o+s*.36;pos.push(c[0]-z*w,hs[i],c[1]+x*w);edge.push(s);}
          if(i){const n=b+i*2;ix.push(n-2,n-1,n+1,n-2,n+1,n);}});}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('edge',new THREE.Float32BufferAttribute(edge,1));g.setIndex(ix);
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial(top('p=position.xz;y=position.y;e=edge;k=.8;','attribute float edge;')));m.frustumCulled=false;return m;}
  const tg=new THREE.InstancedBufferGeometry();{const p=[],ix=[];for(const o of [-1,1]){const b=p.length/3;p.push(-1,0,o,1,0,o,1,1,o,-1,1,o);ix.push(b,b+1,b+2,b,b+2,b+3);}tg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));tg.setIndex(ix);}
  const tA=new THREE.InstancedBufferAttribute(new Float32Array(TN*4),4),tB=new THREE.InstancedBufferAttribute(new Float32Array(TN*3).fill(-999),3);tA.usage=tB.usage=THREE.DynamicDrawUsage;tg.setAttribute('ab',tA);tg.setAttribute('born',tB);
  const trk=new THREE.Mesh(tg,new THREE.ShaderMaterial(top('vec2 d=normalize(ab.zw-ab.xy+1e-5),n=vec2(-d.y,d.x);p=mix(ab.xy-d*.12,ab.zw+d*.12,position.y)+n*(position.z*born.y+position.x*.21);y=born.z;e=position.x;k=max(0.,1.-(rNow-born.x)/90.);','attribute vec4 ab;attribute vec3 born;')));trk.frustumCulled=false;sceneTrk.add(trk);
  let ti=0,drawT=0,lastC=[1e9,1e9];const seen=new Map();
  function stamp(o,x,y,z,half){const q=seen.get(o);if(!q){seen.set(o,[x,z]);return;}const d=Math.hypot(x-q[0],z-q[1]);if(d<1.2)return;
    if(d<9){tA.setXYZW(ti,q[0],q[1],x,z);tB.setXYZ(ti,U.rNow.value,half,y);ti=(ti+1)%TN;tA.needsUpdate=tB.needsUpdate=true;}q[0]=x;q[1]=z;}
  const cc=new THREE.Color();
  function drawTop(dt){
    if(!rtRut){rtRut=flat();rtTrk=flat();ruts=buildRuts();sceneRut.add(ruts);S.sRut.value=rtRut.texture;S.sTrk.value=rtTrk.texture;}
    const e=EYE.p,fresh=Math.hypot(e.x-lastC[0],e.z-lastC[1])>STEP;
    if(!fresh&&!topNew&&(drawT-=dt)>0)return;drawT=.12;
    const old=renderer.getRenderTarget(),ac=renderer.autoClear,al=renderer.getClearAlpha();renderer.getClearColor(cc);renderer.setClearColor(0,0);renderer.autoClear=true;
    if(fresh||topNew){lastC=[e.x,e.z];S.sY.value=carY();S.sBox.value.set(e.x,e.z,1/SIZE);renderer.setRenderTarget(rtRut);rawRender(sceneRut,eyeCam);drawRoofs();}
    renderer.setRenderTarget(rtTrk);rawRender(sceneTrk,eyeCam);
    renderer.setRenderTarget(old);renderer.setClearColor(cc,al);renderer.autoClear=ac;}

  /* ---------- shelter: the highest surface seen from above; whatever lies well below it (under a bridge, a canopy, a building) stays bare ---------- */
  const SHELTER=5;let rtTop=null,topNew=false;const roofCam=new THREE.OrthographicCamera(-SIZE/2,SIZE/2,SIZE/2,-SIZE/2,1,1000);roofCam.layers.set(SHELTER);roofCam.up.set(0,0,-1);
  const roofMat=new THREE.ShaderMaterial({uniforms:{sBox:S.sBox,sY:S.sY},side:THREE.DoubleSide,
    vertexShader:'uniform vec3 sBox;uniform float sY;varying float y;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.y-sY;gl_Position=vec4((w.xz-sBox.xy)*sBox.z*2.,-y/500.,1.);}',
    fragmentShader:'uniform float sY;varying float y;void main(){gl_FragColor=vec4(clamp(y/64.+.5,0.,1.),0.,0.,1.);}'});
  function drawRoofs(){ // called with the clear colour and target handling of drawTop
    if(!rtTop){rtTop=new THREE.WebGLRenderTarget(1024,1024,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});rtTop.texture.generateMipmaps=false;S.sTop.value=rtTop.texture;}
    const b=S.sBox.value,sh=renderer.shadowMap.needsUpdate,om=scene.overrideMaterial;roofCam.position.set(b.x,S.sY.value+500,b.y);roofCam.lookAt(b.x,S.sY.value,b.y);roofCam.updateMatrixWorld();
    renderer.shadowMap.needsUpdate=false;scene.overrideMaterial=roofMat;renderer.setRenderTarget(rtTop);rawRender(scene,roofCam);scene.overrideMaterial=om;renderer.shadowMap.needsUpdate=sh;S.sIn.value=1;topNew=false;}

  /* ---------- snow cover on everything that faces the sky; blended after the palette, so its edges stay soft ---------- */
  const COVER=`
  varying vec3 sR,sP;uniform float sAmt,sY;uniform vec3 sBox;uniform sampler2D sRut,sTrk,sTop;uniform float sIn,sTrkOn;
  float sLid(vec3 p){vec2 u=(p.xz-sBox.xy)*sBox.z+.5;if(sIn<.5||u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 0.;
    return smoothstep(1.,1.8,(texture2D(sTop,u).r-clamp((p.y-sY)/64.+.5,0.,1.))*64.);}
  float sH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1,0)),f.x),mix(sH(i+vec2(0,1)),sH(i+vec2(1,1)),f.x),f.y);}
  float sT(sampler2D m,vec2 u){vec2 t=texture2D(m,u).rg;return t.r*(1.-smoothstep(1.2,2.2,abs((t.g-clamp((sP.y-sY)/64.+.5,0.,1.))*64.)));}
  vec3 snowOn(vec3 c,float k,float kind){
    vec2 fw=fwidth(sP.xz);float px=max(fw.x,fw.y); // metres per pixel: detail finer than this fades out instead of flickering
    vec3 n=normalize(cross(dFdx(sR),dFdy(sR)));if(dot(n,sR)>0.)n=-n;
    float up=smoothstep(.38,.72,n.y);if(kind>1.5)up=smoothstep(.75,.95,n.y);if(up<=0.)return c;
    {vec2 o=vec2(.9,.35)*(.6+.8*sN(sP.xz*1.3));float l=sLid(sP+vec3(o.x,0.,o.y))+sLid(sP+vec3(-o.y,0.,o.x))+sLid(sP-vec3(o.x,0.,o.y))+sLid(sP+vec3(o.y,0.,-o.x));up*=1.-smoothstep(1.2,3.4,l);if(up<=0.)return c;}
    float a=sN(sP.xz*.35)*.55+mix(sN(sP.xz*1.7),.5,smoothstep(.2,.6,px))*.3+mix(sN(sP.xz*6.),.5,smoothstep(.05,.17,px))*.15,t=(kind>.5&&kind<1.5?max(0.,sAmt*1.9-.765):sAmt)*1.3; // traffic clears a thin cover
    float v=kind>1.5?smoothstep(.1,.5,sAmt):smoothstep(a-.1,a+.1,t-.1);
    vec3 w=vec3(.871,.831,.863)*(.95+.1*a); // the palette's snow white
    if(kind>.5&&kind<1.5){ // road: dark ruts, grey slush beside them
      vec2 u=(sP.xz-sBox.xy)*sBox.z+.5;float in_=sTrkOn*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
      float r=in_*sT(sRut,u)*(.3+.65*sN(sP.xz*.8)),f=in_*sT(sTrk,u);
      r=clamp(max(r,f),0.,1.);w=mix(w,vec3(.558,.552,.578),smoothstep(0.,.5,r)*.8);v*=1.-.88*smoothstep(.3,.85,r);}
    return mix(c,w,v*up*k);}
  `;
  const patched=new Set();
  function cover(m,k,kind){if(patched.has(m))return;patched.add(m);const old=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():'';
    m.onBeforeCompile=function(s,r){old&&old.call(this,s,r);Object.assign(s.uniforms,S);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 sR,sP;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 s_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ns_=instanceMatrix*s_;\n#endif\nsP=(modelMatrix*s_).xyz;sR=sP-cameraPosition;}');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+COVER).replace('#include <emissivemap_fragment>',`if(sAmt>.005)diffuseColor.rgb=snowOn(diffuseColor.rgb,${k.toFixed(2)},${kind.toFixed(1)});\n#include <emissivemap_fragment>`);};
    m.extensions=Object.assign({},m.extensions,{derivatives:true});m.customProgramCacheKey=()=>'snow'+k+'|'+kind+key;m.needsUpdate=true;}
  // plants have their own winter models; people, the interior and see-through things stay clean
  const clean=new Set([NAT.group,player.cabin,cockpit,bodyI,headI,hairI,legI,armI,skyDome,clouds,WATER.mesh,RIVERS.water,...peds.map(p=>p.g)].filter(Boolean));
  const moving=new Set([player.ext,...cars.map(c=>c.m.g),...Object.values(EMG).map(e=>e.g)]);
  function coverAll(){
    const walk=(o,car)=>{if(clean.has(o))return;if(moving.has(o))car=true;
      if(o.isMesh&&!o.isInstancedMesh&&!car&&!(o.layers.mask&1<<SHELTER)&&o.material&&!o.material.transparent&&(o.material.isMeshStandardMaterial||o.material.isMeshLambertMaterial||o.material.isMeshPhongMaterial||o.material.isMeshToonMaterial)){o.layers.enable(SHELTER);topNew=true;}
      if(o.isMesh)for(const m of [].concat(o.material)){if(!m||patched.has(m)||m.transparent||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshToonMaterial))continue;
        if(m.customProgramCacheKey&&/^nat/.test(m.customProgramCacheKey())){patched.add(m);continue;}
        const road=roadMats.includes(m);cover(m,car?.85:o.userData.road&&!road?.8:road?.93:1,car?2:o.userData.road&&(road||o.renderOrder===1&&!m.map)?1:0);}
      for(const c of o.children)walk(c,car);};
    walk(scene,false);}

  /* ---------- flakes: three depths, each flake sways and turns on its own ---------- */
  const N=7000,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  {const a=new Float32Array(N*4);for(let i=0;i<a.length;i++)a[i]=Math.random();g.setAttribute('seed',new THREE.InstancedBufferAttribute(a,4));}
  const LIGHT=`vec3 li=vec3(0.);for(int i=0;i<${NL};i++){vec3 L=rLP[i]-p;li+=rLC[i]/(1.+dot(L,L)*.2);}vec3 B=p-rBeamP;float bd=length(B);li+=vec3(1.,.93,.78)*rBeam*smoothstep(.86,.985,dot(B,rBeamD)/bd)*1.2/(1.+bd*bd*.01);`;
  const HEAD=`uniform vec3 uEye,sBox,sOff,sVel,rTop,rHor,rLP[${NL}],rLC[${NL}],rBeamP,rBeamD;uniform float rPix,rBeam,rNow,rDark,sFog,sY,sIn;uniform sampler2D sTop;
  float sLid(vec3 p){vec2 u=(p.xz-sBox.xy)*sBox.z+.5;if(sIn<.5||u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 0.;
    return smoothstep(1.,1.8,(texture2D(sTop,u).r-clamp((p.y-sY)/64.+.5,0.,1.))*64.);}`;
  const DRY=`vec2 d=wp.xz-uCar.xz;float s=sin(uCar.w),k=cos(uCar.w);if(abs(d.x*k+d.y*s)<${CAR_BOX[0]}&&abs(d.x*s-d.y*k)<${CAR_BOX[2]}&&wp.y<uCar.y+${CAR_BOX[1]}&&wp.y>uCar.y-1.)discard;`;
  const uni=()=>Object.assign({},U,SKY,S,{uEye:S.sEye,uCar:FALL.uCar,sFog:{value:80}});
  const air=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:uni(),transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:HEAD+`attribute vec4 seed;varying vec2 c;varying vec4 col;varying vec3 wp;varying float star;
    void main(){float l=seed.w<.1?0.:seed.w<.42?1.:2.,h=fract(seed.w*91.7),h2=fract(seed.w*37.3);
      vec3 box=l<.5?vec3(9.,6.,9.):l<1.5?vec3(26.,14.,26.):vec3(66.,26.,66.);
      vec3 lo=uEye-box*vec3(.5,.42,.5),p=mod(seed.xyz*box+sOff*vec3(1.,.75+.6*h,1.)-lo,box)+lo;
      float w=rNow*(.7+h2)+h*40.;p+=vec3(sin(w)+.4*sin(w*2.3+h2*9.),.25*sin(w*1.7),cos(w*.8+h*7.)+.4*sin(w*1.9))*(.12+.2*h2);
      vec3 E=cameraPosition-p;float d=length(E);E/=d;
      float r=(l<.5?.008:l<1.5?.02:.036)*(.6+.9*h*h2+.3*h),m=max(r,d*rPix*.8);
      vec3 v=sVel-E*dot(sVel,E);float sp=length(v);vec3 Y=sp>.01?v/sp:vec3(0.,1.,0.),X=normalize(cross(Y,E));
      float turn=w*.9*(1.-smoothstep(3.,8.,sp)),cs=cos(turn),sn=sin(turn);c=position.xy;vec2 q=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs);
      p+=(X*q.x*m+Y*q.y*(m+max(0.,sp-3.)*.007));wp=p;star=l<1.5?1.:0.;
      if(sLid(p)>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec2 b=abs(p.xz-uEye.xz)/box.xz;float a=smoothstep(.5,.4,max(b.x,b.y))*smoothstep(.5,1.6,d)*min(1.,r/m*1.3)*(l<.5?.85:.95);
      ${LIGHT}
      col=vec4(mix(mix(rHor,vec3(1.),.75*(1.-rDark))*mix(1.15,1.5,rDark)+rDark*.05+li*.8,rHor,smoothstep(14.,sFog,d)*.7),a);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform vec4 uCar;varying vec2 c;varying vec4 col;varying vec3 wp;varying float star;
    void main(){{${DRY}}
      float r=length(c),a=atan(c.y,c.x),e=star>.5?.62+.3*abs(cos(a*3.)):.85; // six soft arms, a plain dot far away
      float o=1.-smoothstep(e-.28,e,r);gl_FragColor=vec4(col.rgb,col.a*o);
      #include <encodings_fragment>
    }`}));
  air.frustumCulled=false;air.renderOrder=1;air.visible=false;air.userData.noInk=true;scene.add(air);

  /* ---------- powder thrown up by the wheels ---------- */
  const PN=260,pg=new THREE.InstancedBufferGeometry();pg.setAttribute('position',g.attributes.position);pg.setIndex(g.index);let pi=0;
  const pA=new THREE.InstancedBufferAttribute(new Float32Array(PN*4).fill(-99),4),pB=new THREE.InstancedBufferAttribute(new Float32Array(PN*4),4);pA.usage=pB.usage=THREE.DynamicDrawUsage;pg.setAttribute('at',pA);pg.setAttribute('go',pB);
  const puff=new THREE.Mesh(pg,new THREE.ShaderMaterial({uniforms:uni(),transparent:true,depthWrite:false,
    vertexShader:HEAD+`attribute vec4 at,go;varying vec2 c;varying vec4 col;varying vec3 wp;
    void main(){float t=(rNow-at.w)/1.1;if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 p=at.xyz+go.xyz*t*(1.4-.6*t)+vec3(0.,.55*t,0.);vec3 E=normalize(cameraPosition-p),X=normalize(cross(vec3(0.,1.,0.),E)),Y=cross(E,X);
      ${LIGHT}c=position.xy;p+=(X*c.x+Y*c.y)*(.14+.6*sqrt(t))*(.7+.5*go.w);wp=p;
      col=vec4(mix(mix(rHor,vec3(1.),.6),vec3(.16,.19,.42),rDark)+li*.35,(1.-t)*(1.-t)*.6*smoothstep(0.,.08,t));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform vec4 uCar;varying vec2 c;varying vec4 col;varying vec3 wp;void main(){{${DRY}}float r=length(c);gl_FragColor=vec4(col.rgb,col.a*(1.-smoothstep(.15,1.,r)));
      #include <encodings_fragment>
    }`}));
  puff.frustumCulled=false;puff.renderOrder=1;puff.visible=false;puff.userData.noInk=true;scene.add(puff);
  function powder(dt,x,z,h,v,half,back,y){v=Math.abs(v);if(v<4||Math.random()>dt*Math.min(34,v*2.6))return;const fx=Math.sin(h),fz=-Math.cos(h),s=Math.random()<.5?-half:half,r=()=>Math.random()-.5;
    pA.setXYZW(pi,x-fx*back-fz*s,y+.15,z-fz*back+fx*s,U.rNow.value);pB.setXYZW(pi,fx*v*.3+r()*1.2,.2,fz*v*.3+r()*1.2,Math.random());pi=(pi+1)%PN;pA.needsUpdate=pB.needsUpdate=true;}

  /* ---------- glass: flakes land, melt into drops; frost in the corners of the side windows ---------- */
  const flakeImg=document.createElement('canvas');flakeImg.width=flakeImg.height=64;{const c=flakeImg.getContext('2d'),I=c.createImageData(64,64);
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){const u=(x-31.5)/31,v=(y-31.5)/31,r=Math.hypot(u,v),a=Math.atan2(v,u),i=(y*64+x)*4,arm=.42+.55*Math.pow(Math.abs(Math.cos(a*3)),5)+.12*Math.cos(a*12);
      I.data[i]=I.data[i+1]=127;I.data[i+2]=0;I.data[i+3]=255*Math.max(0,Math.min(1,(arm-r)*4))*(.55+.45*(1-r));}c.putImageData(I,0,0);}
  const ice=map=>new THREE.ShaderMaterial({uniforms:Object.assign({map:{value:map},side:{value:map===sideTex?1:0}},U,SKY),transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D map,rFront;uniform vec2 rRes;uniform vec3 rHor;varying vec2 u;
    void main(){vec4 t=texture2D(map,u);vec2 n=t.rg*2.-1.;float r=dot(n,n),white=1.-smoothstep(.1,.45,t.b+r),sk=pow(dot(rHor,vec3(.33)),.4545);
      vec2 s=gl_FragCoord.xy/rRes+n*vec2(-.1,-.16);s=1.-abs(1.-abs(s));vec3 c=texture2D(rFront,s).rgb;
      c=c*(1.08-.45*r*r)+sk*.3*smoothstep(-.1,-.9,n.y)*r+(.25+sk*.6)*smoothstep(.09,.02,distance(n,vec2(-.32,.42)));
      float a=mix(smoothstep(.12,.55,t.a),t.a*.95,white);if(a<.01)discard;gl_FragColor=vec4(mix(c,vec3(.9,.95,1.)*(.22+sk*.85),white),a);}`});
  const iced=[ice(dropTex),ice(sideTex)],sg=sideCv.getContext('2d');
  const put=(c,img,x,y,r,a=0)=>{c.save();c.translate(x,y);c.rotate(a);c.drawImage(img,-r,-r,r*2,r*2);c.restore();},hole=(c,x,y,r)=>{c.globalCompositeOperation='destination-out';c.fillStyle='#000';c.beginPath();c.arc(x,y,r,0,7);c.fill();c.globalCompositeOperation='source-over';};
  const panes=[{c:dc,w:1024,h:488,rate:20,L:[],acc:0},{c:sg,w:512,h:512,rate:7,L:[],acc:0}];let mode=0,swept=angle,dryT=0;
  function clear(){for(const p of panes){p.c.clearRect(0,0,p.w,p.h);p.L=[];}sideKind='';runners=[];
    if(active()&&SNOW.glass)for(let i=0;i<70;i++){const x=Math.random()*512,y=Math.random()*512;put(sg,Math.random()<.5?flakeImg:sprite,x,y,2+Math.random()*4,Math.random()*6);}
    sideTex.needsUpdate=true;}
  const g0=wetGlass,p0=paintSide;paintSide=function(){if(!(active()&&SNOW.glass))p0();};
  wetGlass=function(dt){if(!(active()&&SNOW.glass))return g0(dt);
    const v=Math.abs(P.v);if((dryT+=dt)>.4){dryT=0;for(const p of panes){p.c.globalCompositeOperation='destination-out';p.c.fillStyle='rgba(0,0,0,.035)';p.c.fillRect(0,0,p.w,p.h);p.c.globalCompositeOperation='source-over';}}
    if(angle!==swept){const f=t=>-.25+(Math.PI+.5)*(t-PARK)/(END-PARK),a=f(Math.min(angle,swept))-.05,b=f(Math.max(angle,swept))+.05;
      panes[0].L=panes[0].L.filter(o=>{const k=o.x<(SPLIT+WS.U)*WPX?0:1,q=Math.atan2(488-PIVOTS[k][1]*488/WS.H-o.y,o.x-(PIVOTS[k][0]+WS.U)*WPX);return q<a||q>b;});swept=angle;}
    panes.forEach((p,i)=>{for(p.acc+=dt*p.rate*SNOW.amount*(1+v*(i?.02:.12));p.acc>=1;p.acc--){const o={x:Math.random()*p.w,y:Math.random()*p.h,r:(i?3:4)+Math.random()**2*(i?5:8),a:Math.random()*6,t:1.2+Math.random()*2.5};p.L.push(o);put(p.c,flakeImg,o.x,o.y,o.r,o.a);}
      p.L=p.L.filter(o=>{if((o.t-=dt)>0)return true;hole(p.c,o.x,o.y,o.r);put(p.c,sprite,o.x,o.y+1,o.r*.55);return false;});});
    sideTex.needsUpdate=true;};

  /* ---------- light: a slightly darker sky, so that the white shows ---------- */
  const top_=C('#8b99b2'),hor_=C('#bcc8d8'),l0=wxLight;wxLight=function(){l0();if(!active())return;const d=1-darkness*.78;skyU.top.value.copy(top_).multiplyScalar(d);skyU.hor.value.copy(hor_).multiplyScalar(d);scene.fog.color.copy(skyU.hor.value);scene.fog.near=22;scene.fog.far=Math.min(GX.far,190);
    if(SNOW.cover){sun.intensity*=.85;hemi.intensity*=.95;}};
  const c0=snowCover;snowCover=on=>c0(on&&!(SNOW.on&&SNOW.cover)); // the old cover only tints whole surfaces

  /* ---------- every frame ---------- */
  const vel=V3(),last=V3(),wind=V3();let gust=0,scan=0,was=null;
  const r0=updateRain;updateRain=function(dt){
    const on=active();S.sEye.value.copy(EYE.p);kit.front=on&&SNOW.glass;r0(dt);const e=EYE.p,dts=paused?0:dt,state=(on?1:0)+(SNOW.cover?2:0);
    if(was!==state){was=state;snowCover(weather==='snow');applyLight();}
    const m=on&&SNOW.glass?1:0;if(mode!==m){mode=m;if(m){wsMesh.material=iced[0];sideMesh.material=iced[1];}else if(iced.includes(wsMesh.material)){wsMesh.material=glassPlain[0];sideMesh.material=glassPlain[1];}clear();}
    flakes.visible=weather==='snow'&&!SNOW.on;air.visible=on&&SNOW.flakes;puff.visible=on&&SNOW.powder;
    const to=on&&SNOW.cover?SNOW.depth:0,a=S.sAmt;a.value=SNOW.level??a.value+Math.max(-dt*.2,Math.min(dt*.12,to-a.value)); // settles and melts in a few seconds
    if(!SNOW.on)a.value=0;
    if(!on&&a.value<=0)return;
    if((scan-=dt)<=0){scan=2;coverAll();}
    if(on)U.rNow.value+=dts;
    if(SNOW.tracks)for(const c of cars)if(c.m.g.visible&&Math.abs(c.x-e.x)+Math.abs(c.z-e.z)<150)stamp(c,c.x,c.m.g.position.y,c.z,c.bus?1:.72);stamp(player,P.x,carY(),P.z,.72);S.sTrkOn.value=SNOW.tracks?1:0;drawTop(dt);
    if(!on)return;
    if(dt>0){const k=Math.min(1,dt*6),x=(e.x-last.x)/dt,y=(e.y-last.y)/dt,z=(e.z-last.z)/dt;if(Math.hypot(x,y,z)<90){vel.x+=(x-vel.x)*k;vel.y+=(y-vel.y)*k;vel.z+=(z-vel.z)*k;}else vel.set(0,0,0);last.copy(e);}
    gust+=dts;const w=SNOW.wind*5*(1+.5*Math.sin(gust*.5)+.3*Math.sin(gust*1.3));wind.set(w*.8,-1.35-.4*Math.abs(SNOW.wind),w*.6);S.sOff.value.addScaledVector(wind,dts);S.sVel.value.copy(wind).addScaledVector(vel,-.7);
    U.rPix.value=2*Math.tan(cam.fov*Math.PI/360)/Math.max(1,innerHeight);U.rDark.value=darkness;g.instanceCount=Math.min(N,Math.round(N*.7*SNOW.amount));
    air.material.uniforms.sFog.value=puff.material.uniforms.sFog.value=scene.fog.far*.6;kit.lights(dt);
    if(SNOW.powder&&!paused){powder(dt,P.x,P.z,P.h,P.v,.7,player.len*.42,carY());for(const c of cars)if(c.m.g.visible&&Math.abs(c.x-e.x)+Math.abs(c.z-e.z)<70)powder(dt,c.x,c.z,c.h,c.v,.7,c.m.len*.42,c.m.g.position.y);}};
  const glassPlain=[wsMesh.material,sideMesh.material];
}
