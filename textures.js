/* Saját kép bármelyik felületre. Graphics menü, Textures rész: egy letöltött .zip vagy a benne lévő képek (szín, normál, érdesség).
   Amihez nincs saját kép, azt a beépített készlet (default-textures.js) adja; ha abban sincs, az árnyaló számolt mintája látszik.
   A választás ebben a böngészőben marad meg; a Save egyetlen .zip fájlba teszi az összeset, a Load visszatölti.
   Menet közben cserélhető: csak képek és számok változnak, árnyaló nem fordul újra. */
function initTextures(surfaces){
  const N=ATMOSPHERE.PICTURE_SIZE,S={},BASE={},rows={}; // S: ami most látszik; BASE: a beépített készlet
  const base=k=>BASE[k]?{...BASE[k]}:undefined;
  /* felület: [név, egy ismétlés méterben, a kép saját színe, ismétlődés elrejtése]. A sorrend és a kulcs az ATMOSPHERE.SLOTS szerint kötött nevek. */
  const GROUPS={
    Ground:{road:['Road',3,1,1],sidewalk:['Sidewalk',2,1,0],square:['Squares',2.5,1,0],bike:['Bike lanes',2,0,1],kerb:['Kerbs',1,1,0],tram:['Tram tracks',2,1,0],bridge:['Bridges',3,0,0]},
    Nature:{grass:['Grass',3,1,1],leaves:['Leaves',2,0,1],trunk:['Tree trunks',1,0,0],sand:['Sand',3,1,1],rock:['Rock',3,1,1],water:['Water',6,0,1]},
    Houses:{wall:['Walls',3,0,0],base:['Wall base',2,0,0],roof:['Roofs',2.5,0,0],flat:['Flat roofs',3,0,1],door:['Doors',1.5,0,0],trim:['Window frames',1,0,0],balcony:['Balconies and ledges',2,0,0]},
    Street:{fence:['Fences and walls',2,0,0],street:['Poles and benches',1,0,0]}},KINDS=Object.assign({},...Object.values(GROUPS));
  const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('rrt-textures',1);r.onupgradeneeded=()=>r.result.createObjectStore('t');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
  const store=k=>db().then(d=>{const t=d.transaction('t','readwrite').objectStore('t'),s=S[k];s&&!s.base?t.put({name:s.name,size:s.size,own:s.own,mix:s.mix,files:s.files},k):t.delete(k);}).catch(()=>{});

  /* ---------- .zip olvasása a böngésző saját kitömörítőjével, és írása tömörítés nélkül ---------- */
  async function unzip(file){
    const b=await file.arrayBuffer(),v=new DataView(b),out=[];let e=b.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('Not a zip file');
    let p=v.getUint32(e+16,true);for(let n=v.getUint16(e+10,true);n>0;n--){
      const how=v.getUint16(p+10,true),len=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),at=v.getUint32(p+42,true),name=new TextDecoder().decode(new Uint8Array(b,p+46,nl));
      p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true);if(!/\.(jpe?g|png|webp)$|(^|\/)textures\.json$/i.test(name)||/(^|\/)(\._|__MACOSX)/.test(name))continue;
      const raw=new Blob([new Uint8Array(b,at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true),len)]);
      out.push({name,blob:how?await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob():raw});}
    return out;}
  const TAB=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0;}),crc=d=>{let c=~0;for(let i=0;i<d.length;i++)c=TAB[(c^d[i])&255]^c>>>8;return ~c>>>0;};
  async function zip(files){
    const parts=[],dir=[];let at=0,dl=0;for(const f of files){const d=new Uint8Array(await f.blob.arrayBuffer()),n=new TextEncoder().encode(f.name),c=crc(d);
      const head=(sig,central)=>{const h=new DataView(new ArrayBuffer(central?46:30)),o=central?6:4;h.setUint32(0,sig,true);if(central)h.setUint16(4,20,true);h.setUint16(o,20,true);h.setUint16(o+8,33,true);h.setUint32(o+10,c,true);h.setUint32(o+14,d.length,true);h.setUint32(o+18,d.length,true);h.setUint16(o+22,n.length,true);if(central)h.setUint32(42,at,true);return h.buffer;};
      dir.push(head(0x02014b50,true),n);dl+=46+n.length;parts.push(head(0x04034b50,false),n,d);at+=30+n.length+d.length;}
    const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,dl,true);e.setUint32(16,at,true);return new Blob([...parts,...dir,e.buffer],{type:'application/zip'});}

  /* ---------- képek ---------- */
  /* melyik kép micsoda: az ambientCG, a Poly Haven és a legtöbb gyűjtemény fájlnevei szerint */
  function sort(list){
    const base=f=>f.name.split('/').pop(),find=re=>list.find(f=>re.test(base(f))),o={};
    const nor=find(/normal_?gl|nor_gl/i)||find(/(normal|nrm|_nor)(?!.*dx)/i),dx=nor?null:find(/normal_?dx|nor_dx/i);
    o.normal=nor||dx;o.flip=!!dx;o.arm=find(/_arm[_.]/i);o.rough=find(/rough/i)||o.arm;if(o.rough!==o.arm)o.arm=null;
    const other=/normal|nor_|nrm|rough|displace|height|disp|metal|_ao[_.]|occlusion|opacity|_arm[_.]|spec/i,pics=list.filter(f=>!/\.json$/i.test(f.name));
    o.colour=find(/colou?r|diff|albedo|_col[_.]/i)||pics.find(f=>!other.test(base(f)));return o;}
  async function draw(blob,up){const i=await createImageBitmap(blob),c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';if(up){g.translate(0,N);g.scale(1,-1);}g.drawImage(i,0,0,N,N);i.close();return c;}
  const pixels=async f=>(await draw(f.blob,true)).getContext('2d').getImageData(0,0,N,N).data; // alulról fölfelé, ahogy a videokártya várja
  async function build(files){
    const o=sort(files);if(!o.colour)throw new Error('No color image found');
    const c=await pixels(o.colour),n=o.normal&&await pixels(o.normal),r=o.rough&&await pixels(o.rough),d=new Uint8Array(N*N*4);let mean=0;
    for(let i=0;i<d.length;i+=4){d[i]=n?n[i]:128;d[i+1]=n?(o.flip?255-n[i+1]:n[i+1]):128;d[i+2]=r?r[i+(o.arm?1:0)]:235;d[i+3]=255;
      if(i%64===0)mean+=.2126*Math.pow(c[i]/255,2.2)+.7152*Math.pow(c[i+1]/255,2.2)+.0722*Math.pow(c[i+2]/255,2.2);}
    return {colour:new Uint8Array(c.buffer),relief:d,mean:mean/(N*N/16),has:['color',n&&'normal',r&&'roughness'].filter(Boolean).join(', ')};}

  const apply=()=>{const o={};for(const k in S)if(S[k])o[k]={picture:S[k].pic,size:S[k].size,ownColours:S[k].own,mix:S[k].mix};surfaces.setImages(o);};
  const expand=async files=>{const l=[];for(const f of files)/\.zip$/i.test(f.name)?l.push(...await unzip(f)):l.push({name:f.name,blob:f.blob||f});return l;};
  const num=(v,d)=>Number.isFinite(+v)&&+v>0?Math.min(20,Math.max(.2,+v)):d;
  /* előkészít egy felületet, de még nem teszi ki: több kép egyszerre kerülhet a videokártyára */
  async function load(k,files,keep={}){
    const q=KINDS[k],l=await expand(files);if(l.some(f=>/textures\.json$/i.test(f.name)))throw new Error('This is a saved set. Use Load.');
    const pic=await build(l),used=sort(l),old=S[k]||{};
    S[k]={name:String(keep.name||used.colour.name.split('/').pop().replace(/\.\w+$/,'')).slice(0,80),size:num(keep.size,old.size||q[1]),own:keep.own??old.own??!!q[2],mix:keep.mix??old.mix??!!q[3],pic,files:[...new Set([used.colour,used.normal,used.rough].filter(Boolean))]};}
  async function choose(k,files,keep){await load(k,files,keep);apply();}

  /* ---------- mentés és betöltés egyetlen fájlba ---------- */
  async function pack(){
    const out=[],set={};for(const k in S){const s=S[k];if(!s)continue;const o=sort(s.files);set[k]={name:s.name,size:s.size,own:s.own,mix:s.mix};
      for(const [f,n] of [[o.colour,'color'],[o.normal,o.flip?'normal_dx':'normal_gl'],[o.rough,o.arm?'arm':'roughness']])if(f){const c=await draw(f.blob);out.push({name:k+'/'+k+'_'+n+'.jpg',blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.92))});}}
    return zip([{name:'textures.json',blob:new Blob([JSON.stringify(set,null,1)])},...out]);}
  async function unpack(file){
    const l=await unzip(file),j=l.find(f=>/(^|\/)textures\.json$/i.test(f.name));if(!j)throw new Error('Not a saved set');
    const set=JSON.parse(await j.blob.text()),old={...S};try{for(const k in KINDS)delete S[k];for(const k in KINDS){const s=set[k],f=l.filter(f=>f.name.split('/').slice(-2)[0]===k);if(s&&f.length)await load(k,f,s);}}
    catch(e){for(const k in KINDS)delete S[k];Object.assign(S,old);throw e;}
    for(const k in KINDS)if(!S[k]&&BASE[k])S[k]=base(k);apply();for(const k in KINDS)store(k);}

  /* ---------- menü ---------- */
  function menu(){
    const pane=document.getElementById('pGfx');if(!pane){setTimeout(menu,200);return;}
    const box=document.createElement('div');box.className='set';box.id='texSet';
    box.innerHTML='<b>Textures</b><div style="font-size:13px;margin:3px 0 8px">Pick a texture .zip, or its color, normal and roughness images.</div><div><button class="opt saveAll">Save all</button> <button class="opt loadAll">Load</button> <button class="opt offAll">Reset all</button> <span class="texName" style="font-size:13px"></span><input type="file" class="setFile" accept=".zip" style="display:none"></div>';
    const $=c=>box.querySelector(c),say=t=>{$('.texName').textContent=t||'';},all=()=>{for(const k in KINDS)rows[k]();const l=Object.values(S).filter(Boolean);$('.saveAll').disabled=!l.length;$('.offAll').disabled=!l.some(s=>!s.base);};
    for(const [title,list] of Object.entries(GROUPS)){
      const h=document.createElement('div');h.textContent=title;h.style.cssText='font-weight:700;margin:12px 0 2px';box.appendChild(h);
      for(const k in list){
        const d=document.createElement('div');d.dataset.tex=k;d.style.margin='4px 0';
        d.innerHTML='<span style="display:inline-block;min-width:9.5em"></span><button class="opt pick">Choose…</button> <button class="opt off">Reset</button><input type="file" multiple accept=".zip,.jpg,.jpeg,.png,.webp" style="display:none"><div class="more" style="margin:2px 0 8px"><div class="texInfo" style="font-size:13px"></div><label>Size: <input type="range" min="0.5" max="12" step="0.1"> <b class="m"></b></label><br><label><input type="checkbox" class="keep"> Keep game colors</label> <label><input type="checkbox" class="mix"> Hide repeats</label></div><div class="texErr" style="font-size:13px"></div>';
        const q=c=>d.querySelector(c),f=q('[type=file]'),z=q('[type=range]'),c=q('.keep'),x=q('.mix');q('span').textContent=list[k][0];
        rows[k]=t=>{const s=S[k];q('.more').style.display='';q('.off').style.display=s&&!s.base?'':'none';q('.more').style.display=s?'':'none';q('.texErr').textContent=t||'';if(s){z.value=s.size;q('.m').textContent=s.size+' m';c.checked=!s.own;x.checked=s.mix;q('.texInfo').textContent=s.name+' ('+s.pic.has+')';}};
        q('.pick').onclick=()=>f.click();
        f.onchange=async()=>{const l=[...f.files];f.value='';if(!l.length)return;q('.texErr').textContent='Loading…';try{await choose(k,l,{name:/\.zip$/i.test(l[0].name)?l[0].name.replace(/\.zip$/i,''):''});store(k);all();}catch(e){rows[k](e.message);}};
        q('.off').onclick=()=>{S[k]=base(k);apply();store(k);all();};
        z.oninput=()=>{S[k].base=false;S[k].size=+z.value;apply();q('.m').textContent=z.value+' m';};z.onchange=()=>store(k);
        c.onchange=()=>{S[k].base=false;S[k].own=!c.checked;apply();store(k);};x.onchange=()=>{S[k].base=false;S[k].mix=x.checked;apply();store(k);};
        box.appendChild(d);}}
    $('.saveAll').onclick=async()=>{say('Saving…');try{const a=document.createElement('a');a.href=URL.createObjectURL(await pack());a.download='my-textures.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);say('Saved: my-textures.zip');}catch(e){say(e.message);}};
    $('.loadAll').onclick=()=>$('.setFile').click();
    $('.setFile').onchange=async()=>{const f=$('.setFile').files[0];$('.setFile').value='';if(!f)return;say('Loading…');try{await unpack(f);say('Loaded');}catch(e){say(e.message);}all();};
    $('.offAll').onclick=()=>{for(const k in KINDS){S[k]=base(k);store(k);}apply();say('');all();};
    pane.appendChild(box);all();window.TEXTURES.show=all;}
  window.TEXTURES={choose,pack,unpack,state:S,apply,kinds:KINDS};menu();

  /* előbb a beépített készlet, aztán a legutóbbi saját választás */
  (async()=>{
    const B=window.RRT_TEXTURES||{};await Promise.all(Object.keys(B).filter(k=>Array.isArray(B[k].files)).map(async k=>{if(KINDS[k])try{
      const b=B[k];await load(k,b.files.map(([name,d])=>({name,blob:new Blob([Uint8Array.from(atob(d),c=>c.charCodeAt(0))],{type:'image/jpeg'})})),b);S[k].base=true;BASE[k]={...S[k]};}catch(e){console.warn(e);}}));
    for(const k in B){const b=B[k],o=BASE[b.files];if(o&&KINDS[k]){S[k]={...o,name:b.name,size:b.size,own:b.own,mix:b.mix};BASE[k]={...S[k]};}} // közös kép: egyszer van a fájlban és a videokártyán is
    window.RRT_TEXTURES=null;apply();if(window.TEXTURES.show)window.TEXTURES.show();
    try{const d=await db(),get=k=>new Promise((ok,no)=>{const r=d.transaction('t').objectStore('t').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}),old=get('paving'),got=await Promise.all(Object.keys(KINDS).map(async k=>[k,await get(k)||(k==='sidewalk'||k==='square'?await old:null)]));
    let n=0;for(const [k,v] of got)if(v&&(!S[k]||S[k].base))try{await load(k,v.files,v);n++;}catch(e){console.warn(e);}
    if(await old){for(const k of ['sidewalk','square'])store(k);(await db()).transaction('t','readwrite').objectStore('t').delete('paving');} // az előző próbaváltozat közös járdaképe
    if(n){apply();if(window.TEXTURES.show)window.TEXTURES.show();}}catch(e){}})();
}
