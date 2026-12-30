/* Road Rules Trainer: hely választása a térképen. Kereső + nagyítható térkép; a kijelölt hely környékét letölti, és .osm szövegként adja tovább.
   Térkép: OpenFreeMap (© OpenMapTiles, © OpenStreetMap contributors), megjelenítő: MapLibre GL JS (BSD-3-Clause, picker-map.js / picker-map.css). */
window.PICKER=(()=>{
  const SIDE=2000; // a letöltött négyzet oldala méterben
  /* nyilvános Overpass-szerverek, mindkettő bármilyen projekthez használható. Az első az egész világot tudja, és szabadon a leggyorsabb, de gyakran foglalt (ezt fél másodperc alatt közli);
     a második (Christian Dresel, Németország) földrészenként külön cím. A téglalapok [dél, nyugat, észak, kelet] átfedhetnek: ha az egyik címen nincs út a helyen, jön a következő */
  const WORLD='https://overpass.private.coffee/api/interpreter',PART=[['api',34,-32,82,45],['api-as',-11,25,82,180],['api-af',-36,-26,38,64],['api-ca',7,-93,28,-59],['api-na',14,-170,84,-10],['api-sa',-56,-93,14,-32],['api-oc',-50,110,25,180],['api-oc',-50,-180,30,-120]];
  const servers=(la,lo)=>[WORLD].concat(PART.filter(r=>la>=r[1]&&la<=r[3]&&lo>=r[2]&&lo<=r[4]).map(r=>'https://ovp.dresel.systems/'+r[0]+'/interpreter'));
  const roads=x=>(x.match(/k="highway" v="(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?"/g)||[]).length;
  const SEARCH=[
    [q=>'https://photon.komoot.io/api/?limit=6&lang=en&q='+q,j=>j.features.map(f=>{const p=f.properties,e=p.extent;return {n:p.name||[p.street,p.housenumber].filter(Boolean).join(' '),s:[p.city,p.state,p.country].filter((v,i,a)=>v&&v!==p.name&&a.indexOf(v)===i).join(', '),la:f.geometry.coordinates[1],lo:f.geometry.coordinates[0],b:e&&[[e[0],e[3]],[e[2],e[1]]]};})],
    [q=>'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=en&q='+q,j=>j.map(r=>{const d=r.display_name.split(', '),b=r.boundingbox.map(Number);return {n:r.name||d[0],s:d.slice(1).slice(-3).join(', '),la:+r.lat,lo:+r.lon,b:[[b[2],b[0]],[b[3],b[1]]]};})]];
  const get=async(url,opt,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
    try{const r=await fetch(url,Object.assign({credentials:'omit',signal:c.signal},opt));if(!r.ok)throw new Error('HTTP '+r.status);return await r.text();}finally{clearTimeout(t);}};
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  function box(la,lo,side=SIDE){const a=side/2/110540,o=side/2/(111320*Math.cos(la*Math.PI/180));return [la-a,lo-o,la+a,lo+o];}
  /* ugyanazt kéri, amit az openstreetmap.org Export gombja ad: a terület pontjai, a belenyúló utak teljes hosszukban, és a kapcsolataik */
  async function download(la,lo,step,live=()=>true,side=SIDE){
    const q='[out:xml][timeout:25][maxsize:134217728][bbox:'+box(la,lo,side).map(v=>v.toFixed(6)).join()+'];(node;way;)->.a;(.a;node(w.a););out body qt;rel["type"~"^(multipolygon|building|site|route|restriction)$"];out body qt;';
    let text='';
    for(let end=performance.now()+90000;!text;){
      for(const u of servers(la,lo)){if(!live())break;
        try{const x=await get(u,{method:'POST',body:new URLSearchParams({data:q})},45000);if(!/<osm[\s>]/.test(x)||/<remark>[^<]*error/i.test(x))throw new Error('busy');text=x;if(u===WORLD||roads(x))break;}catch(e){console.warn('map data',u,e);}}
      if(text||performance.now()>end||!navigator.onLine||!live())break;step('The map servers are busy, trying again');await wait(7000);}
    // ritkán lakott vidéken kevés az út: ott nagyobb négyzet kell
    if(text)return side<4*SIDE&&roads(text)<12?download(la,lo,step,live,side*2):text;
    throw new Error('The map could not be downloaded. Check your internet or try again in a minute.');
  }
  // a letöltött területen a középponthoz legközelebbi településnév
  function nameIn(text,la,lo){let b=null;for(const m of text.matchAll(/<node [^>]*?lat="([^"]+)" lon="([^"]+)"[^>]*>((?:\s*<tag [^>]*>)+)/g)){if(!/k="place" v="(?:city|town|village|suburb|hamlet|borough|quarter|neighbourhood)"/.test(m[3]))continue;const n=/k="name" v="([^"]+)"/.exec(m[3]);if(!n)continue;
    const d=Math.hypot(m[1]-la,(m[2]-lo)*Math.cos(la*Math.PI/180));if(!b||d<b[0])b=[d,n[1]];}if(!b)return '';const t=document.createElement('textarea');t.innerHTML=b[1];return t.value;}
  async function search(text){let err;for(const [u,read] of SEARCH)try{return read(JSON.parse(await get(u(encodeURIComponent(text)),{},8000)));}catch(e){err=e;console.warn('search',e);}throw err;}
  const load=()=>window.maplibregl?Promise.resolve():new Promise((ok,no)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='picker-map.css';document.head.appendChild(l);const s=document.createElement('script');s.src='picker-map.js';s.onload=ok;s.onerror=()=>no(new Error('picker-map.js is missing.'));document.head.appendChild(s);});

  const CSS=`#pick{position:fixed;inset:0;z-index:1000001;background:#eef1f5;color:var(--ink);touch-action:auto}#pick .m{position:absolute;inset:0}
#pick .top{position:absolute;left:12px;top:12px;width:min(400px,calc(100vw - 24px));z-index:2}#pick form{display:flex;gap:8px;margin:0}
#pick input{flex:1;min-width:0;font-size:17px;padding:9px 14px;background:#fff;color:var(--ink);border:3px solid var(--ink);border-radius:14px;box-shadow:0 4px 0 var(--ink);user-select:text;-webkit-user-select:text}
html body #pick button.b{background:var(--cream);color:var(--ink);border:3px solid var(--ink);border-radius:14px;box-shadow:0 4px 0 var(--ink);padding:8px 14px;font-size:17px;font-weight:700;cursor:pointer;white-space:nowrap}
html body #pick button.go{background:var(--blue);font-size:21px;padding:12px 26px}#pick button.b:disabled{opacity:.55;cursor:default}
#pick ul{list-style:none;margin:10px 0 0;padding:4px;background:var(--cream);border:3px solid var(--ink);border-radius:14px;box-shadow:0 4px 0 var(--ink);max-height:50vh;overflow:auto}#pick ul:empty{display:none}
html body #pick li button{display:block;width:100%;text-align:left;background:none;border:0;color:var(--ink);font-size:16px;padding:7px 10px;border-radius:9px;cursor:pointer}#pick li button:hover,#pick li button:focus{background:var(--soft)}#pick li small{color:var(--grey);display:block}
#pick .bot{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);z-index:2;text-align:center;width:max-content;max-width:94vw}#pick .tip{display:inline-block;margin:0 0 10px;padding:5px 14px;background:var(--cream);border:2.5px solid var(--ink);border-radius:12px;font-weight:700}
#pick .car{font-size:34px;line-height:1;filter:drop-shadow(0 3px 0 #0005);cursor:grab}`;

  // places: [{name,la,lo,k}] a már letöltött helyek; go(hely): indulás; back(): vissza a kezdőlapra
  async function open({places,go,back,message}){
    await load();
    if(!document.getElementById('pickCss')){const s=document.createElement('style');s.id='pickCss';s.textContent=CSS;document.head.appendChild(s);}
    const root=document.createElement('div');root.id='pick';
    root.innerHTML='<div class="m"></div><div class="top"><form><button type="button" class="b" aria-label="Back">←</button><input type="search" placeholder="Search a town or street" aria-label="Search a town or street" autocomplete="off"><button class="b" aria-label="Search">🔍</button></form><ul></ul></div><div class="bot"><div class="tip" role="status"></div><br><button class="b go" disabled>🚗 Drive here</button></div>';
    document.body.appendChild(root);
    const $=s=>root.querySelector(s),tip=t=>{$('.tip').textContent=t;},list=$('ul'),input=$('input'),drive=$('.go');
    let last=null;try{last=JSON.parse(localStorage.getItem('rrt-pick'));}catch(e){}
    const ok=last&&isFinite(last.lat)&&isFinite(last.lng);
    const map=new maplibregl.Map({container:$('.m'),style:'https://tiles.openfreemap.org/styles/liberty',center:ok?[last.lng,last.lat]:[15,48],zoom:ok?11:3.4,attributionControl:{compact:false},dragRotate:false,pitchWithRotate:false,touchPitch:false});
    map.touchZoomRotate.disableRotation();map.addControl(new maplibregl.NavigationControl({showCompass:false}),'bottom-right');
    let pin=null,found='',spot=null;
    const FIRST='Zoom in and click a street to place your car';tip(message||FIRST);
    const square=()=>{if(!spot||!map.getSource('area'))return;const [a,b,c,d]=box(spot.lat,spot.lng);map.getSource('area').setData({type:'Polygon',coordinates:[[[b,a],[d,a],[d,c],[b,c],[b,a]]]});};
    map.on('style.load',()=>{map.addSource('area',{type:'geojson',data:{type:'FeatureCollection',features:[]}});map.addLayer({id:'area-f',type:'fill',source:'area',paint:{'fill-color':'#5b8fc7','fill-opacity':.14}});map.addLayer({id:'area-l',type:'line',source:'area',paint:{'line-color':'#26272b','line-width':3}});square();});
    map.on('error',e=>{if(!map.isStyleLoaded()&&!spot)tip('The map needs internet');console.warn('picker',e.error);});
    function put(ll){spot=ll;if(!pin){const c=document.createElement('div');c.className='car';c.textContent='🚗';pin=new maplibregl.Marker({element:c,draggable:true}).setLngLat(ll).addTo(map);pin.on('dragend',()=>{found='';put(pin.getLngLat());});}else pin.setLngLat(ll);square();drive.disabled=false;tip('2 × 2 km will be loaded');}
    map.on('click',e=>{list.innerHTML='';if(map.getZoom()<12){map.flyTo({center:e.lngLat,zoom:Math.min(14,map.getZoom()+4)});tip(FIRST);return;}found='';put(e.lngLat.wrap());});
    const row=(n,s,f)=>{const l=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=n;if(s){const m=document.createElement('small');m.textContent=s;b.appendChild(m);}b.onclick=()=>{list.innerHTML='';f();};l.appendChild(b);list.appendChild(l);};
    const recent=()=>{list.innerHTML='';for(const p of places)row('↻ '+p.name,'Saved, no download',()=>done(()=>go(p)));};
    input.onfocus=()=>{if(!input.value&&places.length)recent();};
    let turn=0;
    $('form').onsubmit=async e=>{e.preventDefault();const t=input.value.trim();if(!t)return;const me=++turn;list.innerHTML='';tip('Searching…');
      try{const r=await search(t);if(me!==turn)return;tip(r.length?(spot?'2 × 2 km will be loaded':FIRST):'Nothing found');
        for(const p of r)row(p.n,p.s,()=>{map.stop();const ll=new maplibregl.LngLat(p.lo,p.la);map.jumpTo({center:ll,zoom:14.2});put(ll);found=p.n;});}
      catch(x){if(me===turn)tip('Search is not available now. Find the place on the map.');}};
    // a hely neve: a keresés találata, különben a térképen legközelebbi településnév
    const nameOf=()=>{if(found)return found;let b=null;try{for(const f of map.querySourceFeatures('openmaptiles',{sourceLayer:'place'})){const p=f.properties;if(f.geometry.type!=='Point'||!/^(city|town|village|suburb|hamlet|borough|quarter|neighbourhood)$/.test(p.class))continue;const [x,y]=f.geometry.coordinates,d=Math.hypot((x-spot.lng)*Math.cos(y*Math.PI/180),y-spot.lat);if(!b||d<b[0])b=[d,p['name:latin']||p['name:en']||p.name];}}catch(e){}return b&&b[1]||spot.lat.toFixed(3)+', '+spot.lng.toFixed(3);};
    const done=f=>{turn++;map.remove();root.remove();f();};
    drive.onclick=()=>{const p={name:nameOf(),la:+spot.lat.toFixed(6),lo:+spot.lng.toFixed(6)};try{localStorage.setItem('rrt-pick',JSON.stringify({lat:p.la,lng:p.lo}));}catch(e){}done(()=>go(p));};
    $('form button').onclick=()=>done(back);
    window.__pick={map,put:(la,lo)=>{found='';put(new maplibregl.LngLat(lo,la));}}; // próbákhoz
  }
  return {open,download,nameIn};
})();
