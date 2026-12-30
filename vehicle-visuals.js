/* Road Rules Trainer: vehicle surfaces and lamps. One lit material for everything on wheels or rails; no textures, no extra lights, no extra draw calls.

   VISUALS.applyVehicleVisuals(root, {width, height, grime, cabin, utility, key}) → control
       Gives every mesh under root the vehicle material. Topology, UVs and colours stay as they are. What a face is made of comes from the vertex
       attribute vhPart (see PART below); a mesh without it is treated as paint.
       width, height   metres, used by the view into the cabin and by the turn signals
       grime           0..1, road dirt on the lower body                    cabin  0..1, cabin light after dark (bus, tram)
       utility         true: the amber roof beacons turn (refuse truck)     key    vehicles with the same key share one material, so their lamps work together
       fine            true for a detailed model: own lamp parts, panel gaps, number plates and a cabin with seats
       seats           {front, rear, back: z of the seat rows and of the back wall · high: seat height · top: ceiling · side: seat from the middle · closed: no rear window}   run   true: somebody drives it (driver, daytime running lights)
       control.set({brake, left, right, beacon, lamps})   brake, left, right: 0/1 · beacon: 0 off, 1 left half, 2 right half · lamps: 0..1
   VISUALS.glowMaterial(colour, dir) → sprite material of a soft lamp glow; dir -1: a headlamp, seen only from the front, 0: from everywhere; VISUALS.contact(wheels, width, length) → soft shadow picture
   VISUALS.updateVehicleAtmosphere({wetness, night, zenith, horizon, sunDirection, sunColor, fogDensity, dt})   once per frame, for all vehicles together
   VISUALS.setQuality('low' | 'high')

   Performance notes
   - One shader program for all vehicles. Each moving vehicle has its own material object only because its lamps differ; parked cars share one, trams share one.
   - Reflections are worked out from the live sky colours and a simple skyline instead of a PMREM map: they follow the time of day and the weather in every frame,
     slide along the body while driving, and there is no map to refresh, which would cost processor time and cause a hitch.
   - The clear coat is one extra term in the shader, cheaper than MeshPhysicalMaterial, which would run the whole light calculation twice.
   - Lamps only glow (bloom does the halo). The one real spot light belongs to the player's car, the lit ground of the others is the flat beam the game already has.
   - 'low' leaves out the reflections, the cabins and the dirt; the lamps keep working. The cost is all on the graphics card and grows with the screen area vehicles cover. */
const VISUALS=(()=>{
  /* 0 paint · 1 rubber, plastic, underbody · 2 tarpaulin · 3 glass · 4 metal · 5 headlamp · 6 tail lamp · 7 amber signal · 8 blue beacon · 9 amber beacon · 10 satin plastic, plates · 11 lit roof sign · 12 gloss black; +32 on a wheel.
     Detailed models (fine: true) also have: 13 panel gap · 14 headlamp projector · 15 daytime running light · 16 tail light · 17 brake light · 18 number plate, its vertex colour is the place on the plate */
  const V3=(r,g,b)=>({value:new THREE.Vector3(r,g,b)}),col=(r,g,b)=>({value:new THREE.Color(r,g,b)});
  const U={vhWet:{value:0},vhNight:{value:0},vhFog:{value:0},vhTime:{value:0},vhZen:col(.2,.42,.8),vhHor:col(.6,.75,.85),vhSun:V3(.4,.7,.5),vhSunC:col(1,.95,.85)};
  let high=true,serial=5;const all=new Map();
  // the characters of the number plates, one strip: 0-9 A-Z -
  function letters(){const n=37,w=40,h=64,c=document.createElement('canvas');c.width=n*w;c.height=h;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,n*w,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='bold 66px "Arial Narrow",Arial,sans-serif';
    [...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-'].forEach((q,i)=>{g.save();g.beginPath();g.rect(i*w,0,w,h);g.clip();g.translate(i*w+w/2,h/2+3);const k=Math.min(1,(w-6)/g.measureText(q).width);g.scale(k,1.08);g.fillText(q,0,0);g.restore();});
    const t=new THREE.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;return t;}
  const VERT=`
attribute float vhPart;varying float vPart;varying vec3 vOb,vDir,vWp;varying float vSeed;uniform vec4 vhSeat;`;
  const VERT_MAIN=`
{vPart=vhPart;vOb=position;mat4 m_=modelMatrix;vSeed=vhSeat.w;
#ifdef USE_INSTANCING
m_=m_*instanceMatrix;vSeed=floor(fract(dot(instanceMatrix[3].xz,vec2(.0137,.0291)))*997.);
#endif
vWp=(m_*vec4(transformed,1.)).xyz;vDir=(vWp-cameraPosition)*mat3(m_);}`;
  const FRAG=`
varying float vPart,vSeed;varying vec3 vOb,vDir,vWp;uniform sampler2D vhType;uniform vec4 vhSeat,vhCab; // seat: front row, rear row (over 9: none), driven, number · cab: seat height, back wall (negative look.w: closed), ceiling, seat from the middle
#define IS(n) (abs(vhK-n)<.5)
uniform float vhWet,vhNight,vhFog,vhTime;uniform vec3 vhZen,vhHor,vhSun,vhSunC;
uniform vec4 vhLamp,vhBody,vhLook; // lamp: brake, left, right, beacon · body: half width, height, cabin light, utility · look: grime, lamps
float vhCoat=0.,vhGloss=1.,vhF0=.04;vec3 vhIn=vec3(0.);
float vhH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vhN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(vhH(i),vhH(i+vec3(1,0,0)),f.x),mix(vhH(i+vec3(0,1,0)),vhH(i+vec3(1,1,0)),f.x),f.y),mix(mix(vhH(i+vec3(0,0,1)),vhH(i+vec3(1,0,1)),f.x),mix(vhH(i+vec3(0,1,1)),vhH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float vhL(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// the surroundings in direction d: sky, a skyline that slides by as the vehicle moves, dark road; blur 0 = mirror, 1 = no detail
vec3 vhAround(vec3 d,float blur){
  vec3 sky=mix(vhHor,vhZen,pow(clamp(d.y,0.,1.),.55));
  vec2 g=normalize(d.xz+1e-4),p=(vWp.xz+g*38.)/15.;float far=smoothstep(25.,70.,length(vWp-cameraPosition));
  float h=mix(.05+.3*vhH(vec3(floor(p),7.)),.2,max(far,blur*.6)),w=.015+blur*.35+far*.1;
  vec3 town=vhHor*mix(.42,.3,vhH(vec3(floor(p),3.)))+vec3(.5,.34,.16)*vhNight*step(.84,vhH(vec3(floor(p*7.),floor(d.y*40.))))*step(blur,.03)*.6*(1.-far);
  vec3 c=mix(town,sky,smoothstep(h-w,h+w,d.y));
  vec3 road=vec3(vhL(vhHor))*mix(.16,.09,vhWet);return mix(road,c,smoothstep(-.06-blur*.4,.02+blur*.4,d.y));}
// what is behind the glass: far side windows, floor, ceiling and rows of seats in a plain box
vec3 vhCabin(vec3 o,vec3 d){
  float a=vhBody.x-.1,H=vhBody.y,fl=H*.3,ro=H*.9;vec3 s=vec3(d.x>0.?a:-a,d.y>0.?ro:fl,0.);
  float tx=max(.05,(s.x-o.x)/(abs(d.x)<1e-3?1e-3:d.x)),ty=max(.05,(s.y-o.y)/(abs(d.y)<1e-3?1e-3:d.y)),t=min(min(tx,ty),3.2);vec3 p=o+d*t;
  float amb=vhL(vhHor),lit=vhBody.z*vhNight;vec3 warm=vec3(1.,.78,.5)*lit,c;
  if(t==tx){float win=smoothstep(H*.56,H*.59,p.y)*(1.-smoothstep(H*.84,H*.87,p.y))*smoothstep(.04,.07,abs(fract(p.z/1.35)-.5));c=mix(vec3(.05,.055,.07)*amb+warm*.3,vhHor*(VH_FINE==1?.2:.42)+warm*.05,win);}
  else if(t==ty)c=d.y>0.?vec3(.09)*amb+warm*(.5+1.1*smoothstep(.16,.1,abs(abs(p.x)-a*.45))):vec3(.03)*amb+warm*.12;
  else c=vec3(.04,.045,.055)*amb+warm*.22;
  vec3 q=o+d*min(t,abs(d.x)>abs(d.z)*.8?a*.75/abs(d.x):.75);float row=abs(fract(q.z/.92)-.5),side=abs(abs(q.x)-a*.48);
  float seat=(abs(d.x)>abs(d.z)*.8?smoothstep(.3,.26,row):smoothstep(a*.34,a*.3,side))*smoothstep(H*.66,H*.645,q.y);
  c=mix(c,vec3(.05,.075,.13)*amb+warm*vec3(.10,.12,.2),seat*.9);return c;}
#if VH_FINE==1
float vhR(float k){return fract(sin(floor(vSeed+.5)*12.9898+k*78.233)*43758.5453);}
void vhBox(vec3 o,vec3 d,vec3 c,vec3 h,vec3 tone,inout float t,inout vec3 col){vec3 a=(c-h*sign(d)-o)/d,b=(c+h*sign(d)-o)/d;float n=max(a.x,max(a.y,a.z)),f=min(b.x,min(b.y,b.z));
  if(n<f&&f>0.&&n>-.3&&n<t){t=n;col=tone*(a.y==n?1.5:a.x==n?.75:1.)*mix(.55,1.1,smoothstep(c.y-h.y,c.y+h.y,o.y+d.y*n));}}
// a cabin worth looking into: dashboard, one or two rows of seats, head rests
vec3 vhInside(vec3 o,vec3 d){
  float amb=vhL(vhHor)*.38+.012*vhNight,t,f=vhSeat.x,r=vhSeat.y,h=vhCab.x,back=vhCab.y,top=vhCab.z,a=vhBody.x-.12;if(o.z>back+.12)return vec3(.03)*amb; // cargo space
  d+=vec3(1e-4);vec3 s=(vec3(sign(d.x)*a,d.y>0.?top:h-.5,d.z>0.?back:f-1.5)-o)/d;t=max(.02,min(s.x,min(s.y,s.z)));vec3 p=o+d*t,c=vec3(.030,.032,.036);float win=smoothstep(h+.15,h+.19,p.y)*(1.-smoothstep(top-.13,top-.09,p.y));
  if(s.x<=s.y&&s.x<=s.z)c=mix(c,vec3(.16,.19,.20),win*step(f-.75,p.z)*step(p.z,min(r+.35,back-.1)));else if(s.y<=s.z&&d.y>0.)c=vec3(.075);else if(s.z<s.y)c=mix(c,vec3(.15,.18,.19),win*(d.z<0.?1.:vhLook.w));
  vec3 seat=vec3(.075,.08,.092);
  vhBox(o,d,vec3(0.,h+.06,f-.86),vec3(a,.12,.24),vec3(.05),t,c);if(r<9.)vhBox(o,d,vec3(0.,h-.02,r+.20),vec3(a*.86,.27,.08),seat,t,c);
  for(float i=-1.;i<2.;i+=2.){vhBox(o,d,vec3(i*vhCab.w,h+.02,f+.22),vec3(.23,.32,.075),seat,t,c);vhBox(o,d,vec3(i*vhCab.w,h+.41,f+.25),vec3(.125,.075,.04),seat*.9,t,c);if(r<9.)vhBox(o,d,vec3(i*vhCab.w,h+.31,r+.22),vec3(.12,.06,.04),seat*.9,t,c);}
  return c*amb;}
// number plate: made-up registration, three letters and three figures drawn from a strip of characters
vec3 vhPlate(vec2 u){
  float n=floor((u.x-.115)/.123),fig=clamp(n,0.,6.);vec2 q=vec2((u.x-.115)/.123-n,(u.y-.13)/.74);float ch=n<1.?33.+floor(vhR(11.)*3.):n<3.?10.+floor(vhR(11.+fig)*23.99):n<4.?36.:floor(vhR(11.+fig)*9.99);
  float ink=n<0.||n>6.||q.y<0.||q.y>1.?0.:texture2D(vhType,vec2((ch+clamp(q.x,.02,.98))/37.,q.y)).r;ink=mix(ink,n<0.||n>6.||q.y<0.||q.y>1.?0.:.42,smoothstep(12.,30.,length(vWp-cameraPosition)));
  vec3 c=mix(vec3(.80,.81,.80),vec3(.018,.02,.025),ink);c=mix(c,vec3(.015,.06,.36),step(u.x,.085));vec2 e=min(u,1.-u)*vec2(4.6,1.);return mix(c,vec3(.03),1.-smoothstep(.025,.05,min(e.x,e.y)));}
#endif`;
  const SURF=`
float vhK=floor(vPart+.5),vhWheel=step(31.5,vhK);vhK-=32.*vhWheel;float vhD=length(vWp-cameraPosition),vhNear=1.-smoothstep(12.,45.,vhD);
if(IS(1.)){roughnessFactor=.88;vhCoat=.18;vhGloss=.25;}else if(IS(2.)){roughnessFactor=.95;vhCoat=.1;vhGloss=.1;}
else if(IS(3.)){roughnessFactor=.3;vhCoat=1.;vhF0=.08;}else if(IS(4.)){roughnessFactor=.42;metalnessFactor=.3;vhCoat=1.;vhGloss=.72;vhF0=.38;}
else if(IS(5.)&&VH_FINE==0||IS(6.)||IS(7.)||IS(8.)||IS(9.)){roughnessFactor=.3;vhCoat=.9;}else if(IS(10.)||IS(11.)){roughnessFactor=.65;vhCoat=.4;vhGloss=.5;}
else if(IS(12.)){roughnessFactor=.3;vhCoat=1.;vhF0=.05;}
#if VH_FINE==1
else if(IS(13.)){float f=smoothstep(12.,36.,vhD);diffuseColor.rgb*=mix(.34,1.,f);roughnessFactor=.6;vhCoat=mix(.2,.85,f);vhGloss=.7;} // little light reaches the bottom of a panel gap
else if(IS(5.)){diffuseColor.rgb*=vec3(.34,.37,.42);roughnessFactor=.3;vhCoat=1.;} // the simple far model: as dark as the real lamp looks from there
else if(vhK>13.5&&vhK<17.5){roughnessFactor=.25;vhCoat=1.;vhF0=.05;if(IS(14.))diffuseColor.rgb*=vec3(.55,.62,.68);}
else if(IS(18.)){diffuseColor.rgb=vhPlate(vColor.rg);roughnessFactor=.55;vhCoat=.5;vhGloss=.5;}
#endif
else{roughnessFactor=.5;vhCoat=.85;vhGloss=VH_FINE==1?.80:.93;}
#if VH_HIGH==1
if(IS(1.)||IS(2.)){float n=mix(.5,vhN(vOb*vec3(9.,9.,9.))*.6+vhN(vOb*31.)*.4,vhNear);diffuseColor.rgb*=.86+.28*n;roughnessFactor+=(n-.5)*.16;}
{float g=vhLook.x*(vhWheel>.5?.55:smoothstep(1.25,.2,vOb.y))*(.45+.8*mix(.5,vhN(vOb*vec3(3.,5.,2.2))*.6+vhN(vOb*13.)*.4,vhNear))*(1.-.35*vhWet);if(IS(3.))g*=.25;if(vhK>4.5&&vhK<9.5||vhK>13.5&&vhK<18.5)g*=.3;g=clamp(g,0.,.75);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.088,.068),g);roughnessFactor=mix(roughnessFactor,.95,g);vhCoat*=1.-g*.85;}
#endif
{float open=IS(1.)||IS(2.)?1.:.35;diffuseColor.rgb*=1.-vhWet*open*.32;roughnessFactor=mix(roughnessFactor,min(roughnessFactor,IS(1.)||IS(2.)?.5:.22),vhWet*.85);vhCoat=mix(vhCoat,max(vhCoat,IS(2.)?.45:IS(1.)?.55:1.),vhWet);vhGloss=mix(vhGloss,max(vhGloss,.75),vhWet);}
if(IS(3.)){diffuseColor.rgb*=.10;
#if VH_HIGH==1
#if VH_FINE==1
{vec3 d_=normalize(vDir);if(vhBody.z>0.){vhIn=vhCabin(vOb,d_);}else vhIn=vhInside(vOb,d_);}vhF0=.04;vhGloss=.5;vhCoat=.62;
#else
vhIn=vhCabin(vOb,normalize(vDir));
#endif
#else
vhIn=vec3(.04,.055,.09)*vhL(vhHor)+vec3(1.,.78,.5)*.35*vhBody.z*vhNight;
#endif
}`;
  const LAMPS_=`
{float out_=smoothstep(.70,.74,abs(vOb.x)/vhBody.x),turn=vOb.x<0.?vhLamp.y:vhLamp.z,on=vhLook.y;vec3 amber=vec3(1.,.33,.02);
if(IS(3.))totalEmissiveRadiance+=vhIn;
else if(IS(5.))totalEmissiveRadiance+=mix(vec3(1.,.93,.78)*on*1.7,amber*2.2,turn*out_);
else if(IS(6.))totalEmissiveRadiance+=mix(vec3(1.,.03,.015)*(on*.42+vhLamp.x*1.5),amber*2.2,turn*out_);
else if(IS(7.))totalEmissiveRadiance+=VH_FINE==1?vec3(1.,.07,.0)*turn*.95:amber*turn*2.6;
else if(IS(8.))totalEmissiveRadiance+=vec3(.0,.16,1.)*(vhLamp.w>.5&&(vhLamp.w<1.5)==(vOb.x<0.)?1.5:0.);
else if(IS(9.))totalEmissiveRadiance+=vec3(1.,.28,.0)*vhBody.w*pow(.5+.5*sin(vhTime*7.+(vOb.x>0.?3.1:0.)),6.)*1.2;
else if(IS(11.))totalEmissiveRadiance+=diffuseColor.rgb*vhNight*.9;
#if VH_FINE==1
else if(IS(14.))totalEmissiveRadiance+=vec3(1.,.95,.86)*on*2.;
else if(IS(15.))totalEmissiveRadiance+=vec3(.92,.96,1.)*max(vhSeat.z*.85,on*.6);
else if(IS(16.))totalEmissiveRadiance+=vec3(1.,.02,.012)*(on*.75+vhLamp.x*.7);
else if(IS(17.))totalEmissiveRadiance+=vec3(1.,.035,.02)*(on*.06+vhLamp.x*1.7);
#endif
}`;
  const COAT=`
{float up_=inverseTransformDirection(normal,viewMatrix).y,ao=vhWheel>.5?.72:mix(.42,1.,smoothstep(.1,.85,vOb.y+max(up_,0.)*.5));reflectedLight.indirectDiffuse*=ao; // little sky light reaches the sills and the underside
#if VH_HIGH==1
vec3 v_=normalize(vWp-cameraPosition),n_=inverseTransformDirection(normal,viewMatrix),r_=reflect(v_,n_);float f_=vhF0+(1.-vhF0)*pow(1.-clamp(-dot(v_,n_),0.,1.),5.)*(IS(1.)||IS(2.)?.35:.8);
vec3 tint_=IS(4.)?mix(vec3(1.),diffuseColor.rgb,.5):vec3(1.);
reflectedLight.indirectSpecular+=vhAround(r_,1.-vhGloss)*tint_*f_*vhCoat*mix(.35,1.,ao);
float lit_=clamp(vhL(reflectedLight.directDiffuse)/(vhL(material.diffuseColor)*vhL(vhSunC)*.25+.002),0.,1.);
reflectedLight.directSpecular+=vhSunC*pow(max(dot(r_,vhSun),0.),mix(40.,900.,vhGloss*vhGloss))*vhCoat*lit_*mix(.2,1.6,vhGloss)*(1.-vhNight);
#endif
}`;
  const put=(s,a,b)=>{if(!s.includes(a))console.warn('vehicle-visuals: '+a);return s.replace(a,a+b);};
  function material(o){
    const k=o.key;if(k&&all.has(k))return all.get(k);
    const own={vhLamp:{value:new THREE.Vector4()},vhBody:{value:new THREE.Vector4((o.width||1.9)/2,o.height||1.5,o.cabin||0,o.utility?1:0)},vhLook:{value:new THREE.Vector2(o.grime===undefined?.25:o.grime,0)}};own.vhLook.value=new THREE.Vector4(own.vhLook.value.x,0,0,0);const q=o.seats||{},H=o.height||1.5;own.vhSeat={value:new THREE.Vector4(q.front===undefined?99:q.front,q.rear===undefined?99:q.rear,o.run?1:0,serial=(serial*31+17)%997)};own.vhCab={value:new THREE.Vector4(q.high||H*.5,q.back===undefined?1.75:q.back,q.top||H*.92,q.side||.36)};own.vhLook.value.w=q.closed?0:1;
    const fine=o.fine?1:0;if(fine&&!U.vhType)U.vhType={value:letters()};
    const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});m.userData.vehicle=true;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,own);s.vertexShader=put(put(s.vertexShader,'#include <common>',VERT),'#include <project_vertex>',VERT_MAIN);
      let f=`#define VH_HIGH ${high?1:0}\n#define VH_FINE ${fine}\n`+s.fragmentShader;f=put(f,'#include <common>',FRAG);f=put(f,'#include <metalnessmap_fragment>',SURF);f=put(f,'#include <emissivemap_fragment>',LAMPS_);s.fragmentShader=put(f,'#include <aomap_fragment>',COAT);};
    m.customProgramCacheKey=()=>'vehicle'+(high?1:0)+fine;
    const c={m,set({brake=0,left=0,right=0,beacon=0,lamps=0}){own.vhLamp.value.set(brake,left,right,beacon);own.vhLook.value.y=lamps;}};
    all.set(k||m.uuid,c);return c;}
  function applyVehicleVisuals(root,o={}){const c=material(o);root.traverse(q=>{if(q.isMesh&&(q.geometry.attributes.vhPart||o.every)){q.material=c.m;q.castShadow=q.receiveShadow=true;}});return c;}
  function updateVehicleAtmosphere(s){U.vhWet.value=s.wetness||0;U.vhNight.value=s.night||0;U.vhFog.value=s.fogDensity||0;U.vhTime.value=(U.vhTime.value+(s.dt||0))%6283;
    if(s.zenith)U.vhZen.value.copy(s.zenith);if(s.horizon)U.vhHor.value.copy(s.horizon);if(s.sunDirection)U.vhSun.value.copy(s.sunDirection).normalize();if(s.sunColor)U.vhSunC.value.copy(s.sunColor);}
  function setQuality(q){const h=q!=='low';if(h===high)return;high=h;for(const c of all.values())c.m.needsUpdate=true;}
  /* soft glow of a lamp; it turns away with the vehicle, so a headlamp does not glow from behind */
  let round=null;const soft_=()=>round||(round=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),d=g.createImageData(128,128);for(let i=0;i<16384;i++){const r=Math.hypot(i%128-63.5,(i>>7)-63.5)/63.5,q=Math.max(0,1-r);d.data[i*4]=255;d.data[i*4+1]=255;d.data[i*4+2]=255;d.data[i*4+3]=255*Math.min(1,.55*Math.exp(-r*r*60)+.45*q*q*q*q);}g.putImageData(d,0,0);return new THREE.CanvasTexture(c);})());
  function glowMaterial(color,dir){const m=new THREE.SpriteMaterial({map:soft_(),color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    if(dir)m.onBeforeCompile=s=>{s.vertexShader=put(put(s.vertexShader,'#include <common>','\nvarying float vAim;'),'#include <fog_vertex>',`\nvAim=smoothstep(-.05,.75,dot(normalize((modelViewMatrix*vec4(0.,0.,${dir.toFixed(1)},0.)).xyz),-normalize(mvPosition.xyz)));`);s.fragmentShader=put(put(s.fragmentShader,'#include <common>','\nvarying float vAim;'),'#include <alphatest_fragment>','\ndiffuseColor.a*=vAim;');};
    if(dir)m.customProgramCacheKey=()=>'glow'+dir;return m;}
  /* amber glow of the turn signals: shown only while blinking */
  let halo=null;function signal(){if(!halo){halo=glowMaterial(0xff5a00,0);halo.opacity=.6;}const s=new THREE.Sprite(halo);s.scale.set(1.15,1.15,1);s.visible=false;return s;}
  /* shadow right under a vehicle: soft under the whole body, darkest where the tyres stand; covers (width+1) x (length+1) metres */
  function contact(wheels,wid,len){const k=48,W=(wid+1)*k,H=(len+1)*k,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),R=(x,z,w,l,b,a)=>{g.filter='blur('+b*k+'px)';g.fillStyle='rgba(0,0,0,'+a+')';g.fillRect(W/2+(x-w/2)*k,H/2+(z-l/2)*k,w*k,l*k);};
    R(0,0,wid+.02,len,.17,.85);R(0,0,wid-.4,len-.45,.09,.8);for(const [,x,,z] of wheels)R(x,z,.27,.46,.05,.95);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
  return {glowMaterial,contact,applyVehicleVisuals,updateVehicleAtmosphere,setQuality,signal,materials:all,uniforms:U};
})();
