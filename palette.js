/* A világ színei: 81 alapszín. Minden megvilágított anyag a hozzá legközelebbit kapja, ezért bármilyen színt visel egy tárgy, a paletta egységes marad;
   a fény és a meleg árnyék lágyan rajzolja ki rajta a formákat. PALETTE.snap(szín): a legközelebbi alapszín; initPalette() a játékkód végén fut. */
const PALETTE=(()=>{
  const BASE='fe4449 fe0000 bd0104 ffa252 ff7900 c65900 fffb51 fffc00 b7b301 7aff87 00c708 019607 00f7ff 01cfe7 0091ac 838bff 0100c7 010084 cf79fe a500ff 7400be ff7ae7 ff01c6 aa0185 fee7d5 fecba4 d79a6b d67958 b85127 8c3310 c7c5c7 848683 595958 ffffff f0ebef c5c4c8 deffa4 acff31 6bbb00 c59a94 ad6d63 724741 e5b350 b18d43 81632f 94c473 6aa23c 416a22 5bbaa6 288b77 0c493c 6c94c8 2a558b 103464 b57dbe 7b3a8d 4b2458 b59eb6 9c6c9c 6a4a6a cdfffe 89fffe 5cb7b6 7287a6 495f85 29344f b5fffe 01ffff 01bdbe 7c80ff 0000fe 0200c6 fff4a5 fdd900 cea902 ff71bd ff008c b40063 ccff30 719f00 426201'.split(' ').map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)));
  const lin=v=>v>.04045?Math.pow((v+.055)/1.055,2.4):v/12.92,f=v=>v>.008856?Math.cbrt(v):7.787*v+16/116;
  const lab=(r,g,b)=>{r=lin(r/255);g=lin(g/255);b=lin(b/255);const x=f((.4124*r+.3576*g+.1805*b)/.9505),y=f(.2126*r+.7152*g+.0722*b),z=f((.0193*r+.1192*g+.9505*b)/1.089);return [116*y-16,500*(x-y),200*(y-z)];};
  const near=(q,L)=>{let k=0,d=1e9;for(let i=0;i<L.length;i++){const e=(q[0]-L[i][0])**2+(q[1]-L[i][1])**2+(q[2]-L[i][2])**2;if(e<d){d=e;k=i;}}return k;};
  const LB=BASE.map(c=>lab(...c));
  // keresőkép: 32×32×32 szín legközelebbi alapszíne
  const N=32,data=new Uint8Array(N*N*N*4);for(let b=0;b<N;b++)for(let g=0;g<N;g++)for(let r=0;r<N;r++){const c=BASE[near(lab(r*255/31,g*255/31,b*255/31),LB)],i=(g*N*N+b*N+r)*4;data[i]=c[0];data[i+1]=c[1];data[i+2]=c[2];data[i+3]=255;}
  const lut=new THREE.DataTexture(data,N*N,N,THREE.RGBAFormat);lut.minFilter=lut.magFilter=THREE.NearestFilter;lut.generateMipmaps=false;lut.needsUpdate=true;lut.clone=function(){return this;}; // minden anyag ugyanazt a képet használja
  const DEF=`
uniform sampler2D uLut;
vec3 toPalette(vec3 c){vec3 s=floor(clamp(LinearTosRGB(vec4(c,1.)).rgb,0.,1.)*31.+.5);return sRGBToLinear(texture2D(uLut,vec2((s.r+s.b*32.+.5)/1024.,(s.g+.5)/32.))).rgb;}
`;
  for(const k of ['toon','phong','standard','physical','lambert']){const L=THREE.ShaderLib[k];L.uniforms.uLut={value:lut};L.fragmentShader=L.fragmentShader.replace('#include <common>','#include <common>\n'+DEF).replace('#include <alphatest_fragment>','#include <alphatest_fragment>\ndiffuseColor.rgb=toPalette(diffuseColor.rgb);');}
  const snap=c=>{const h=new THREE.Color(c);return '#'+BASE[near(lab(h.r*255,h.g*255,h.b*255),LB)].map(v=>v.toString(16).padStart(2,'0')).join('');};
  return {snap};
})();
function initPalette(){
  const {snap}=PALETTE,C3=h=>new THREE.Color(h).convertSRGBToLinear(),q=new THREE.Color();
  /* ---------- lágy fény a sávos árnyékolás helyett ---------- */
  const seen=new Set(),mats=new Set();scene.traverse(o=>{for(const m of [].concat(o.material||[]))mats.add(m);});
  for(const m of mats)if(m.gradientMap&&!seen.has(m.gradientMap)){seen.add(m.gradientMap);const d=m.gradientMap.image.data;for(let i=0;i<128;i++)d.fill(Math.round(255*Math.max(0,(i/127-.5)*2)),i*3,i*3+3);m.gradientMap.needsUpdate=true;}
  renderer.toneMapping=THREE.NoToneMapping;
  // ami magától világít vagy egyszínű vonal: a legközelebbi alapszín
  for(const m of mats)if((m.isMeshBasicMaterial||m.isLineBasicMaterial)&&!m.map&&m.color)m.color.set(snap(q.copy(m.color).convertLinearToSRGB())).convertSRGBToLinear();
  /* ---------- lámpaoszlopok és jelzőlámpák: horganyzott szürke oszlop, sötét ház ---------- */
  {const done=new Set(),steel=C3('#848683'),dark=C3('#29344f'),re=(g,f)=>{const a=g.attributes.color;if(!a||done.has(a))return;done.add(a);const v=a.array,k=v instanceof Uint8Array?255:1;for(let i=0;i<v.length;i+=a.itemSize){const c=f(v[i]*.3/k+v[i+1]*.59/k+v[i+2]*.11/k);v[i]=c.r*k;v[i+1]=c.g*k;v[i+2]=c.b*k;}a.needsUpdate=true;};
    for(const n of ['traffic-light','traffic-light-object-hanging'])re(prop(n),l=>l<.2?dark:steel);re(prop('light-curved'),()=>steel);}
  /* ---------- ég és felhők, napszakonként a paletta színeiből ---------- */
  const SKY={day:['#8ebbfc','#b5fffe','#cdfffe','#ffffff','#cdfffe'],dusk:['#b57dbe','#ffa252','#fecba4','#fee7d5','#fe7e73'],nite:['#191f26','#292538','#29344f','#2a3044','#292538'],rain:['#6b84a4','#7287a6','#c5c4c8','#c5c4c8','#7287a6'],snow:['#c5c4c8','#f0ebef','#ffffff','#ffffff','#f0ebef']};
  const S5=[0,1,2,3,4].map(()=>({value:new THREE.Color()})),noise=(()=>{const n=64,d=new Uint8Array(n*n*4);let s=7;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s>>>8&255;}const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;})(),V={uCl:{value:1},uDrift:{value:0},uNo:{value:noise}};
    {const f=skyDome.material;Object.assign(f.uniforms,{s0:S5[0],s1:S5[1],s2:S5[2],s3:S5[3],s4:S5[4]},V);f.fragmentShader=`uniform vec3 s0,s1,s2,s3,s4,sunDir;uniform float stars,moon,grey,uCl,uDrift;uniform sampler2D uNo;varying vec3 d;
float cl(vec2 p){return texture2D(uNo,p).r*.62+texture2D(uNo,p*2.1+.37).g*.26+texture2D(uNo,p*4.3+.71).b*.12;}
void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(s2,s1,smoothstep(.02,.24,y));c=mix(c,s0,smoothstep(.2,.6,y));
 float s=dot(n,sunDir);if(grey<.5)c=mix(c,moon<.5?vec3(1.,.905,.376):vec3(1.),smoothstep(moon<.5?.9985:.9990,moon<.5?.9987:.9992,s));
 vec3 g=floor(n*140.);float h=fract(sin(dot(g,vec3(12.9898,78.233,37.719)))*43758.5453);c=mix(c,vec3(1.),step(.9965,h)*step(.3,stars)*step(.05,n.y)*(1.-grey));
 if(uCl>.01){vec2 p=n.xz/(max(n.y,0.)+.16)*.022+uDrift;float f=cl(p),fw=fwidth(f)*1.2+.02,m=step(.03,n.y)*uCl;c=mix(c,s4,smoothstep(.6-fw,.6+fw,f)*m);c=mix(c,s3,smoothstep(.6-fw,.6+fw,cl(p+vec2(.004,.006))-.012)*smoothstep(.6-fw,.6+fw,f)*m);}
 gl_FragColor=vec4(c,1.);
 #include <encodings_fragment>
}`;f.extensions={derivatives:true};f.needsUpdate=true;}
  for(const c of clouds.children)c.visible=false;
  const P=Object.fromEntries(Object.entries(SKY).map(([k,l])=>[k,l.map(C3)])),W=new THREE.Color(1,1,1);
  // meleg napfény, barackos árnyék; este hűvösebb, de még meleg
  const LIGHT={sun:[C3('#fff6e6'),C3('#ffc48a'),C3('#b9c6ff')],hemi:[C3('#fff3ed'),C3('#ffdccb'),C3('#b3a9d6')],gnd:[C3('#f1cfc3'),C3('#d9a09a'),C3('#6a5a86')]};
  const day0=dayApply;dayApply=function(){day0();SIGNS.glow(darkness);for(const c of clouds.children)c.visible=false;const clear=weather==='clear',n=darkness,noon=(1-n)*Math.max(0,Math.min(1,(Math.min(tod-6.6,18.4-tod))/.6));
    const base=clear?P.day:weather==='snow'?P.snow:P.rain,nk=Math.max(0,Math.min(1,(n-.45)*5));S5.forEach((u,i)=>{u.value.copy(clear?P.dusk[i]:base[i]).lerp(base[i],noon).lerp(P.nite[i],nk);});
    skyU.top.value.copy(S5[0].value);skyU.hor.value.copy(S5[2].value);const three=(k,o)=>o.copy(LIGHT[k][1]).lerp(LIGHT[k][0],noon).lerp(LIGHT[k][2],nk);three('sun',sun.color);three('hemi',hemi.color);three('gnd',hemi.groundColor);
    const w=clear?1:weather==='snow'?.7:.4;sun.intensity=.5*w*(1-nk)+.1*nk;hemi.intensity=(.66+(1-w)*.22)*(1-nk)+.2*nk;
    if(weather==='snow'){hemi.color.lerp(W,.7*(1-nk));hemi.groundColor.lerp(W,.4*(1-nk));hemi.intensity+=.12*(1-nk);} // a hó fehér marad
    scene.fog.color.copy(S5[2].value);if(clear){scene.fog.near=Math.max(260,GX.far*.8);scene.fog.far=Math.max(560,GX.far*1.7);}V.uCl.value=clear?1:0;};
  const step0=dayStep;dayStep=function(dt){step0(dt);V.uDrift.value+=dt*.0003;};
  dayApply();
}
