/* Rain for Road Rules Trainer.
   Call initRain() once, when the map is ready; it returns the parts that other weather can share. It uses the game's own globals (scene, renderer, P, EYE, weather, ...).
   Four parts, each with a switch in RAIN: streaks in the air, splashes on the ground, wet road, drops on the glass.
   Nothing here depends on the map: it works from the camera, the ground height and the road meshes. */
const RAIN={on:true,streaks:true,splash:true,road:true,glass:true,amount:1,wind:.35,puddles:.5,level:null}; // level: 0-1 = how wet the road is, set from outside (atmosphere), null = by the weather

function initRain(){
  const NL=10, LAMP_COL=new THREE.Color(1,.72,.34), HEAD_COL=new THREE.Color(1,.93,.78), TAIL_COL=new THREE.Color(1,.06,.03);
  const V3=()=>new THREE.Vector3(), arr=(n,f)=>Array.from({length:n},f);
  const U={rOff:{value:V3()},rVel:{value:V3()},rAmt:{value:1},rPix:{value:.002},
    rLP:{value:arr(NL,V3)},rLC:{value:arr(NL,()=>new THREE.Color(0,0,0))},
    rBeamP:{value:V3()},rBeamD:{value:V3()},rBeam:{value:0},rNow:{value:0},
    rWet:{value:0},rFall:{value:0},rPud:{value:.5},rScr:{value:0},rPV:{value:new THREE.Matrix4()},rUp:{value:new THREE.Vector3(0,1,0)},rDark:{value:0},
    rBack:{value:null},rFront:{value:null},rRes:{value:new THREE.Vector2(1,1)}};
  const kit={front:false}; // front: another weather also needs the picture behind the glass
  const SKY={rTop:skyU.top,rHor:skyU.hor};
  const raining=()=>weather==='rain'||weather==='storm', active=()=>RAIN.on&&raining();
  const power=()=>RAIN.amount*(weather==='storm'?1.5:1);

  /* ---------- the picture behind the road and behind the glass ----------
     The road is drawn after everything else, so it can mirror what is already on the screen; no second drawing of the city is needed. */
  const shot=()=>{const t=new THREE.DataTexture(new Uint8Array(3),1,1,THREE.RGBFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;};
  U.rBack.value=shot();U.rFront.value=shot();
  const size=new THREE.Vector2(), zero=new THREE.Vector2();
  function grab(u){renderer.getDrawingBufferSize(size);U.rRes.value.copy(size);let t=u.value;
    if(t.image.width!==size.x||t.image.height!==size.y){t.dispose();t=u.value=shot();t.image={data:null,width:size.x,height:size.y};}
    renderer.copyFramebufferToTexture(zero,t);}
  const hook=(order,f)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(9),3));
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false}));m.frustumCulled=false;m.renderOrder=order;m.userData.noInk=true;m.onBeforeRender=f;scene.add(m);return m;};
  const onScreen=c=>!renderer.getRenderTarget()&&c.isPerspectiveCamera;
  hook(.5,(r,s,c)=>{const ok=U.rWet.value>.01&&onScreen(c);U.rScr.value=ok?1:0;
    if(ok){U.rPV.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);grab(U.rBack);}});
  hook(1.5,(r,s,c)=>{if((active()&&RAIN.glass||kit.front)&&onScreen(c)&&player.cabin.visible&&player.g.visible)grab(U.rFront);});
  for(const o of player.cabin.children)if(!o.renderOrder)o.renderOrder=2;
  player.steer.traverse(o=>{if(!o.renderOrder)o.renderOrder=2;});

  /* ---------- wet road ---------- */
  const WET=`
  varying vec3 rP;uniform vec3 rTop,rHor,rUp,rLP[${NL}],rLC[${NL}];uniform float rFall,rWet,rPud,rScr,rNow,rDark;uniform mat4 rPV;uniform sampler2D rBack;
  float rH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float rN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rH(i),rH(i+vec2(1,0)),f.x),mix(rH(i+vec2(0,1)),rH(i+vec2(1,1)),f.x),f.y);}
  vec2 rRing(vec2 p,float fade){vec2 g=vec2(0.);if(fade<=0.)return g;
    for(int k=0;k<2;k++){vec2 c=floor(p),f=fract(p)-.5;float h=rH(c+float(k)*31.7),t=fract(rNow*(1.1+h*.7)+h*7.);vec2 o=f-(vec2(h,fract(h*17.3))-.5)*.5;float r=length(o),d=r-t*.42;
      g+=o/max(r,.02)*sin(d*46.)*smoothstep(.1,0.,abs(d))*(1.-t);p=p*1.41+4.3;}
    return g*fade;}
  vec3 rainWet(vec3 col,float k){
    #if !defined(GROUND_SURFACE)||!defined(GS_HAS_PAVING)
      return col; // only pavement mirrors (ground-surface): no puddles on grass, soil or walls
    #else
    vec3 E=cameraPosition-rP;float far=length(E);vec3 V=E/far;
    float pud=gsPuddle;k*=gsLevel;
    float grain=rN(rP.xz*9.)-.5,near=1.-smoothstep(14.,34.,far);
    vec2 g=rRing(rP.xz*2.6,near*rFall)*(.05+.13*pud)+grain*.05*(1.-pud)*near;
    vec3 N=normalize(rUp+vec3(g.x,0.,g.y)),R=reflect(-V,N);R.y=max(R.y,.015);
    float F=.05+.95*pow(1.-clamp(dot(V,rUp),0.,1.),3.2);
    vec3 sky=mix(rHor,rTop,pow(clamp(R.y*1.6,0.,1.),.7)),ref=sky;
    if(rScr>.5){ // the taps lie in one column of the screen: a soft vertical smear, as on a wet road
      float j=rH(gl_FragCoord.xy*.37),sp=mix(1.6,1.35,pud);vec4 sum=vec4(0.);float d=mix(.7,1.5,j);
      for(int i=0;i<5;i++){vec4 q=rPV*vec4(rP+R*d,1.);vec2 u=q.xy/q.w*.5+.5;
        float w=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x)*smoothstep(1.,.9,u.y)*step(0.,q.w);sum+=vec4(pow(texture2D(rBack,clamp(u,0.,1.)).rgb,vec3(2.2)),1.)*w;d*=1.+sp;}
      if(sum.a>0.)ref=mix(sky,sum.rgb/sum.a,min(1.,sum.a*.4));}
    vec3 glow=vec3(0.);vec2 rh=normalize(R.xz);
    for(int i=0;i<${NL};i++){vec3 L=rLP[i]-rP;float d=length(L);L/=d;vec2 lh=normalize(L.xz);if(dot(rh,lh)<=0.)continue;
      float a=rh.x*lh.y-rh.y*lh.x,b=R.y-L.y;glow+=rLC[i]*exp(-a*a*mix(260.,900.,pud))*exp(-b*b*mix(9.,40.,pud))/(1.+d*.05);}
    float wet=mix(.42*min(1.,gsDamp*1.4),1.,pud);
    #ifdef AT_SHEEN
      wet*=mix(atSheen,1.,pud*.7); // foltonként más fényű felület (atmosphere)
    #endif
    return mix(col,ref,F*wet*k*.92)+glow*F*wet*k*1.5;
    #endif
  }
  `;
  const patched=new Set();
  function wetten(m,k){if(patched.has(m))return;patched.add(m);const old=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():'';
    m.onBeforeCompile=function(s,r){old&&old.call(this,s,r);Object.assign(s.uniforms,U,SKY);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 rP;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 r_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nr_=instanceMatrix*r_;\n#endif\nrP=(modelMatrix*r_).xyz;}');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+WET).replace('#include <tonemapping_fragment>',`if(rWet>.01)gl_FragColor.rgb=rainWet(gl_FragColor.rgb,rWet*${k.toFixed(2)});\n#include <tonemapping_fragment>`);};
    m.customProgramCacheKey=()=>'rain'+k+key;m.needsUpdate=true;}
  scene.traverse(o=>{if(!o.isMesh||!o.userData.road)return;const road=roadMats.includes(o.material);o.renderOrder=1;for(const m of [].concat(o.material))wetten(m,road?1:.55);});

  /* ---------- lights that shine on the drops and in the road: nearest street lamps and cars ---------- */
  const lampPos=[];{const M=new THREE.Matrix4();for(const [m] of LAMPS.sets)for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const v=V3().setFromMatrixPosition(M);if(v.y>-50)lampPos.push(v);}}
  let near=[],nearT=0;
  function lights(dt){
    const e=EYE.p,k=Math.min(1,darkness+(weather==='storm'?.25:0));let n=0;const put=(x,y,z,c,s)=>{if(n<NL){U.rLP.value[n].set(x,y,z);U.rLC.value[n++].copy(c).multiplyScalar(s);}};
    if((nearT-=dt)<=0){nearT=.4;near=lampPos.map(v=>[v,(v.x-e.x)**2+(v.z-e.z)**2-((v.x-e.x)*EYE.d.x+(v.z-e.z)*EYE.d.z>0?900:0)]).filter(q=>q[1]<6400).sort((a,b)=>a[1]-b[1]).slice(0,6).map(q=>q[0]);}
    if(k>.02)for(const v of near)put(v.x,v.y,v.z,LAMP_COL,k*2.2);
    const C=cars.filter(c=>c.m.g.visible).map(c=>[c,Math.hypot(c.x-e.x,c.z-e.z)]).filter(q=>q[1]<70&&Math.abs(q[0].m.g.position.y-carY())<1.5+q[1]*.05).sort((a,b)=>a[1]-b[1]);
    for(const [c] of C){const fx=Math.sin(c.h),fz=-Math.cos(c.h),l=c.m.len/2,face=(e.x-c.x)*fx+(e.z-c.z)*fz>0?1:-1,y=c.m.g.position.y+.7;
      if(face<0&&c.tail)put(c.tail.x-Math.sin(c.tail.h)*3.4,y,c.tail.z+Math.cos(c.tail.h)*3.4,TAIL_COL,.12+k*1.1);else put(c.x+fx*l*face,y,c.z+fz*l*face,face>0?HEAD_COL:TAIL_COL,(face>0?.35+k*2.4:.12+k*1.1));}
    for(;n<NL;n++)U.rLC.value[n].setRGB(0,0,0);
    const fx=Math.sin(P.h),fz=-Math.cos(P.h);U.rBeamP.value.set(P.x+fx*2,carY()+.8,P.z+fz*2);U.rBeamD.value.set(fx,-.03,fz).normalize();U.rBeam.value=lamp?(.12+k*(lamp===2?1.5:1)):0;}

  /* ---------- streaks: flat ribbons in three depths, leaning with the wind and the speed of the car ---------- */
  const N=5200, FALL_V=10.5;
  const sg=new THREE.InstancedBufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));sg.setIndex([0,1,2,0,2,3]);
  {const a=new Float32Array(N*4);for(let i=0;i<N*4;i++)a[i]=Math.random();sg.setAttribute('seed',new THREE.InstancedBufferAttribute(a,4));}
  const streaks=new THREE.Mesh(sg,new THREE.ShaderMaterial({uniforms:Object.assign({},U,SKY,{uEye:FALL.uEye,uCar:FALL.uCar,rFog:{value:120}}),transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`attribute vec4 seed;uniform vec3 uEye,rOff,rVel,rTop,rHor,rLP[${NL}],rLC[${NL}],rBeamP,rBeamD;uniform float rPix,rBeam,rFog;varying vec2 c;varying vec4 col;varying vec3 wp;
    void main(){
      float l=seed.w<.12?0.:seed.w<.45?1.:2.;vec3 box=l<.5?vec3(9.,7.,9.):l<1.5?vec3(26.,14.,26.):vec3(64.,24.,64.);
      float sp=.85+.3*fract(seed.w*91.7);
      vec3 lo=uEye-box*vec3(.5,.42,.5),p=mod(seed.xyz*box+rOff*vec3(1.,sp,1.)-lo,box)+lo;
      float len=l<.5?.028:l<1.5?.036:.055;vec3 ax=rVel*len*(.7+.6*fract(seed.w*37.3));
      vec3 E=cameraPosition-p;float d=length(E);vec3 s=normalize(cross(ax,E));
      float w=l<.5?.0022:l<1.5?.0045:.008,wm=max(w,d*rPix*.75);
      p-=ax*(1.-position.y);p+=s*wm*position.x;wp=p;
      vec2 q=abs(p.xz-uEye.xz)/box.xz;float a=smoothstep(.5,.4,max(q.x,q.y))*smoothstep(.7,2.2,d)*w/wm;
      a*=(l<.5?.42:l<1.5?.78:.85);
      vec3 li=vec3(0.);for(int i=0;i<${NL};i++){vec3 L=rLP[i]-p;li+=rLC[i]/(1.+dot(L,L)*.22);}
      vec3 B=p-rBeamP;float bd=length(B),cs=dot(B,rBeamD)/bd;li+=vec3(1.,.93,.78)*rBeam*smoothstep(.86,.985,cs)*1.3/(1.+bd*bd*.012);
      vec3 base=mix(rHor,rTop,.15)*1.45+.04;
      col=vec4(mix(base+li*.8,rHor,smoothstep(12.,rFog,d)),a*(1.+min(1.2,(li.r+li.g)*.9)));
      c=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform vec4 uCar;varying vec2 c;varying vec4 col;varying vec3 wp;
    void main(){vec2 d=wp.xz-uCar.xz;float s=sin(uCar.w),k=cos(uCar.w); // none inside the car
      if(abs(d.x*k+d.y*s)<${CAR_BOX[0]}&&abs(d.x*s-d.y*k)<${CAR_BOX[2]}&&wp.y<uCar.y+${CAR_BOX[1]}&&wp.y>uCar.y-1.)discard;
      float a=(1.-c.x*c.x)*smoothstep(0.,.25,c.y)*smoothstep(1.,.35,c.y);gl_FragColor=vec4(col.rgb,min(1.,col.a*a*1.5));
      #include <encodings_fragment>
    }`}));
  streaks.frustumCulled=false;streaks.renderOrder=1;streaks.visible=false;streaks.userData.onTerr=streaks.userData.noInk=true;scene.add(streaks);

  /* ---------- splashes: a small ring and four droplets ---------- */
  const SN=1100, LIFE=.42;let si=0,spawn=0;
  const pg=new THREE.InstancedBufferGeometry();{const p=[],q=[],ix=[];const K=7;
    for(let i=0;i<=K;i++){const a=i/K*Math.PI*2;p.push(Math.cos(a),0,Math.sin(a),Math.cos(a),0,Math.sin(a));q.push(0,0,0,1,0,0);if(i<K){const b=i*2;ix.push(b,b+1,b+3,b,b+3,b+2);}}
    for(let i=0;i<5;i++){const a=i*1.257+.4,b=p.length/3;for(const [x,y] of [[0,-1],[.62,0],[0,1.25],[-.62,0]]){p.push(Math.cos(a),0,Math.sin(a));q.push(x,y,1);}ix.push(b,b+1,b+2,b,b+2,b+3);}
    pg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));pg.setAttribute('kind',new THREE.Float32BufferAttribute(q,3));pg.setIndex(ix);}
  const sPos=new THREE.InstancedBufferAttribute(new Float32Array(SN*3),3),sLife=new THREE.InstancedBufferAttribute(new Float32Array(SN*2).fill(-9),2);sPos.usage=sLife.usage=THREE.DynamicDrawUsage;
  pg.setAttribute('at',sPos);pg.setAttribute('life',sLife);
  const splashes=new THREE.Mesh(pg,new THREE.ShaderMaterial({uniforms:Object.assign({},U,SKY),transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`attribute vec3 kind,at;attribute vec2 life;uniform float rNow,rPix,rBeam;uniform vec3 rTop,rHor,rBeamP,rBeamD,rLP[${NL}],rLC[${NL}];varying vec4 col;
    void main(){float t=(rNow-life.x)/${LIFE};if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);col=vec4(0.);return;}
      float s=life.y,d=distance(cameraPosition,at);s*=max(1.,d*rPix*7.);vec3 p=at;float a;
      if(kind.z<.5){float r=s*(.18+.95*sqrt(t));p.xz+=position.xz*(kind.x+1.)*0.+position.xz*r*(kind.y>.5?1.:.55);p.y+=.02;a=(1.-t)*(kind.y>.5?.75:.15);}
      else{float T=t*1.15;p.xz+=position.xz*s*(.12+.75*T);p.y+=s*(3.*T-2.9*T*T);vec3 E=normalize(cameraPosition-p),X=normalize(cross(vec3(0.,1.,0.),E));vec3 Y=normalize(vec3(position.x*.45,1.-1.2*T,position.z*.45));p+=(X*kind.x*.55+Y*kind.y*mix(1.9,.8,t))*s*.15;a=(1.-t*t)*.5;}
      vec3 li=vec3(0.);for(int i=0;i<${NL};i++){vec3 L=rLP[i]-at;li+=rLC[i]/(1.+dot(L,L)*.12);}vec3 B=at-rBeamP;float bd=length(B);li+=vec3(1.,.93,.78)*rBeam*smoothstep(.84,.98,dot(B,rBeamD)/bd)*1.4/(1.+bd*bd*.008);
      col=vec4(mix(rHor,rTop,.2)*1.35+.03+li*.6,a*smoothstep(32.,18.,d));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec4 col;void main(){gl_FragColor=col;
      #include <encodings_fragment>
    }`}));
  splashes.frustumCulled=false;splashes.renderOrder=1;splashes.visible=false;splashes.userData.noInk=true;scene.add(splashes);
  const floorY=(x,z)=>groundY(x,z)+liftAt(x,z,P.lift||0);
  function splash(dt){
    const e=EYE.p,low=!DEV.fly&&!DEV.view,yaw=Math.atan2(EYE.d.x,EYE.d.z);if(DEV.view)return;
    for(spawn=Math.min(140,spawn+dt*2100*Math.min(1.6,power()));spawn>=1;spawn--){
      const r=1.5+26*Math.pow(Math.random(),1.25),a=yaw+(Math.random()+Math.random()-1)*(low?1.5:3.1),x=e.x+Math.sin(a)*r+vel.x*.2,z=e.z+Math.cos(a)*r+vel.z*.2;
      if(low&&inCabin(x,carY()+.1,z)||inWater(x,z)&&!onAsphalt(x,z)||P.lift<=-3&&lvCovered(x,z,P.lift))continue;
      sPos.setXYZ(si,x,floorY(x,z)+.06,z);sLife.setXY(si,U.rNow.value+Math.random()*dt,.045+Math.random()*.05);si=(si+1)%SN;}
    sPos.needsUpdate=sLife.needsUpdate=true;}

  /* ---------- drops on the glass: the canvas holds the slope of the water, the shader bends the view through it ---------- */
  const sprite=document.createElement('canvas');sprite.width=sprite.height=64;{const g=sprite.getContext('2d'),I=g.createImageData(64,64);
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){const u=(x-31.5)/30,v=(y-31.5)/30,r=Math.hypot(u,v),i=(y*64+x)*4,k=Math.pow(Math.min(1,r),1.4)/(r||1);
      I.data[i]=127.5+127*u*k;I.data[i+1]=127.5-127*v*k;I.data[i+2]=255*(1-r*r);I.data[i+3]=255*Math.max(0,Math.min(1,(1-r)*6));}
    g.putImageData(I,0,0);}
  const lens=map=>new THREE.ShaderMaterial({uniforms:Object.assign({map:{value:map}},U,SKY),transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D map,rFront;uniform vec2 rRes;uniform vec3 rHor;varying vec2 u;
    void main(){vec4 t=texture2D(map,u);float a=smoothstep(.12,.55,t.a);if(a<.01)discard;vec2 n=t.rg*2.-1.;float r=dot(n,n);
      vec2 s=gl_FragCoord.xy/rRes+n*vec2(-.1,-.16);s=1.-abs(1.-abs(s));vec3 c=texture2D(rFront,s).rgb;
      float sk=pow(dot(rHor,vec3(.33)),.4545);
      c=c*(1.08-.5*r*r)+sk*.3*smoothstep(-.1,-.9,n.y)*r;                    // bright foot, dark rim
      c+=(.25+sk*.6)*smoothstep(.09,.02,distance(n,vec2(-.32,.42)));        // glint
      gl_FragColor=vec4(c,a*.96);}`});
  sideTex.wrapS=sideTex.wrapT=THREE.RepeatWrapping;sideTex.needsUpdate=true;
  const glassOld=[wsMesh.material,sideMesh.material],glassNew=[lens(dropTex),lens(sideTex)],sg2=sideCv.getContext('2d');
  const drop=(g,x,y,r,q=1.1)=>g.drawImage(sprite,x-r,y-r*q,r*2,r*2*q), rub=(g,x,y,w,h)=>{g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fillRect(x,y,w,h);g.globalCompositeOperation='source-over';};
  let runs=[],sruns=[],acc=0,dry=0,swept=angle;
  const oldGlass=wetGlass,oldSide=paintSide;let mode=null;
  function cleanGlass(){dc.clearRect(0,0,1024,488);sg2.clearRect(0,0,512,512);runs=[];sruns=[];runners=[];sideKind='';sideTex.needsUpdate=true;
    if(active()&&RAIN.glass){for(let i=0;i<420;i++)drop(sg2,Math.random()*512,Math.random()*512,1.4+Math.random()**3*5);for(let i=0;i<260;i++)drop(dc,Math.random()*1024,Math.random()*488,2+Math.random()**4*7);}}
  paintSide=function(){if(!(active()&&RAIN.glass))oldSide();};
  wetGlass=function(dt){
    if(!(active()&&RAIN.glass))return oldGlass(dt);
    const p=power(),v=Math.abs(P.v),up=Math.min(2.2,(v/24)**2*1.5); // from about 70 km/h the wind pushes the drops upwards
    if((dry+=dt)>.3){dry=0;for(const [g,w,h] of [[dc,1024,488],[sg2,512,512]]){g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,.03)';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';}}
    // a wiper takes the running drops with it
    if(angle!==swept){const full=t=>-.25+(Math.PI+.5)*(t-PARK)/(END-PARK),a=full(Math.min(angle,swept))-.05,b=full(Math.max(angle,swept))+.05;
      runs=runs.filter(o=>{const k=o.x<(SPLIT+WS.U)*WPX?0:1,q=Math.atan2(488-PIVOTS[k][1]*488/WS.H-o.y,o.x-(PIVOTS[k][0]+WS.U)*WPX);return q<a||q>b;});swept=angle;}
    for(acc+=dt*(90+v*5)*p;acc>=1;acc--){const k=Math.random(),r=k<.9?1.6+Math.random()*3:5+Math.random()*4.5;drop(dc,Math.random()*1024,Math.random()*488,r);
      if(Math.random()<.5)drop(sg2,Math.random()*512,Math.random()*512,1.2+Math.random()**3*4.5);}
    if(runs.length<26&&Math.random()<dt*(2+v*.12)*p)runs.push({x:Math.random()*1024,y:up>1?200+Math.random()*288:Math.random()*330,r:5+Math.random()*3.5,v:60+Math.random()*120,t:Math.random()*9});
    runs=runs.filter(o=>{o.t+=dt;const y0=o.y,x0=o.x,stick=Math.sin(o.t*7+x0)>-.35?1:.12;o.y+=o.v*(1-up)*dt*stick;o.x+=((o.x-512)*.0012*v*up+Math.sin(o.y*.06)*12)*dt*stick;
      const s=o.y>y0?-1:1;rub(dc,Math.min(x0,o.x)-o.r,Math.min(y0,o.y)-o.r*1.3,o.r*2+Math.abs(o.x-x0),Math.abs(o.y-y0)+o.r*2.6);
      if(Math.random()<dt*9)drop(dc,o.x+(Math.random()-.5)*3,y0+s*o.r*1.2,1.5+Math.random()*1.7);
      drop(dc,o.x,o.y,o.r,1.35);return o.y<505&&o.y>-20&&o.x>-20&&o.x<1044;});
    // side windows: straight down when standing, backwards when moving
    if(sruns.length<18&&Math.random()<dt*(1.5+v*.25)*p)sruns.push({x:Math.random()*512,y:Math.random()*400,r:3+Math.random()*2.5,v:50+Math.random()*70,t:0});
    sruns=sruns.filter(o=>{o.t+=dt;const x0=o.x,y0=o.y;o.y+=o.v*dt/(1+v*.12);o.x+=o.v*v*.11*dt;rub(sg2,x0-o.r,y0-o.r,o.r*2+o.x-x0,o.r*2+o.y-y0);if(Math.random()<dt*8)drop(sg2,x0,y0,1.2+Math.random());drop(sg2,o.x,o.y,o.r,1.1);return o.t<5&&o.x<530&&o.y<530;});
    sideTex.needsUpdate=true;};

  /* ---------- every frame ---------- */
  const vel=V3(),last=V3(),wind=V3();let gust=0;
  const oldRain=updateRain;updateRain=function(dt){
    oldRain(dt);const on=active(),dts=paused?0:dt,e=EYE.p;
    const m=on&&RAIN.glass;if(mode!==(m?1:0)){mode=m?1:0;wsMesh.material=(m?glassNew:glassOld)[0];sideMesh.material=(m?glassNew:glassOld)[1];cleanGlass();}
    rainMesh.visible=raining()&&!RAIN.on;streaks.visible=on&&RAIN.streaks;splashes.visible=on&&RAIN.splash&&!DEV.view;
    U.rWet.value=RAIN.level??(on&&RAIN.road?1:0);U.rFall.value=on?1:0;const wet=U.rWet.value;if(on&&RAIN.road)shines.visible=false;
    if(!on&&wet<=.01)return;
    if(dt>0){const k=Math.min(1,dt*6),dx=(e.x-last.x)/dt,dy=(e.y-last.y)/dt,dz=(e.z-last.z)/dt;if(Math.hypot(dx,dy,dz)<90){vel.x+=(dx-vel.x)*k;vel.y+=(dy-vel.y)*k;vel.z+=(dz-vel.z)*k;}else vel.set(0,0,0);last.copy(e);}
    gust+=dts;const w=(RAIN.wind*7+(weather==='storm'?3:0))*(1+.35*Math.sin(gust*.7)+.2*Math.sin(gust*1.9));wind.set(w*.8,-FALL_V,w*.6);
    U.rOff.value.addScaledVector(wind,dts);
    U.rVel.value.copy(wind).addScaledVector(vel,-.6);U.rNow.value+=dts;U.rPud.value=RAIN.puddles*Math.max(0,Math.min(1,(wet-.3)/.7));U.rDark.value=darkness;
    U.rPix.value=2*Math.tan(cam.fov*Math.PI/360)/Math.max(1,innerHeight);
    sg.instanceCount=Math.min(N,Math.round(N*.55*power()));
    {const s=2.5,x=e.x,z=e.z;U.rUp.value.set(groundY(x-s,z)-groundY(x+s,z),2*s,groundY(x,z-s)-groundY(x,z+s)).normalize();}
    streaks.material.uniforms.rFog.value=scene.fog.far*.6;
    lights(dt);if(on&&RAIN.splash&&!paused)splash(dt);};
  if(typeof updateShine==='function'){const s0=updateShine;updateShine=function(){s0();if(active()&&RAIN.road)shines.visible=false;};}
  return Object.assign(kit,{U,SKY,NL,lights,floorY,sprite});
}
