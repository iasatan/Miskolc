/* Épület- és építménytípusok: EZ AZ EGYETLEN TÁBLÁZAT. Ebből dolgozik a térképolvasó, a kirajzolás, a kistérkép és a játékbeli jelmagyarázat.
   Egy sor: [kulcs, angol név, magyar név, szín, a building címke értékei, más címkék (kulcs=érték minta), alapértelmezett magasság méterben (csak építménynél), sugár pontnál]
   Besorolás: 1. pontos building érték; 2. az épület saját egyéb címkéi; 3. általános building érték (public, commercial, …); 4. ismeretlen.
   Az ismeretlenek közül egyedül a családi házat becsüli meg méretből és környezetből (guessHouses); ezt a játék külön jelzi. */
window.BTYPES=(()=>{
  const T=[
  // lakás
  ['apartments','Apartments','Társasház','#e8553a','apartments|flats|block|tower_block|bungalow_court','building:flats=.+'],
  ['house','Detached house','Családi ház','#ffe135','house|detached|villa|bungalow|farm|farmhouse|manor|stilt_house|trullo',''],
  ['semi','Semi-detached house','Ikerház','#f79a2e','semidetached_house|semi|duplex|semidetached',''],
  ['terrace','Terraced houses','Sorház','#c98a12','terrace|terraced_house|townhouse|row_house',''],
  ['dormitory','Dormitory','Kollégium, szálló','#a8321f','dormitory|student_accommodation|barracks','amenity=(dormitory|student_accommodation)'],
  ['cabin','Cabin, holiday home','Nyaraló, faház','#ece58a','cabin|static_caravan|houseboat|allotment_house|summer_house|ger|tent|chalet|beach_hut','tourism=(chalet|cabin|wilderness_hut|alpine_hut)'],
  ['residential','Residential, no exact type','Lakóépület, pontos típus nélkül','#f7b0a0','~residential|residental|dwelling','residential=.+'],
  // iroda, üzlet, vendéglátás
  ['office','Office','Irodaház','#2f6fe0','office|offices','office=(?!government|diplomatic).+|amenity=(coworking_space|research_institute)'],
  ['mall','Mall, department store','Bevásárlóközpont, áruház','#0b2f8a','mall|department_store|shopping_centre','shop=(mall|department_store)'],
  ['supermarket','Supermarket','Szupermarket','#19b5e8','supermarket','shop=(supermarket|wholesale)'],
  ['market','Market hall','Piac, vásárcsarnok','#0e7c9e','marketplace|market|market_hall','amenity=marketplace'],
  ['food','Restaurant, café, bar','Étterem, kávézó, bár','#8ec5ff','restaurant|pub|cafe|bar|fast_food','amenity=(restaurant|cafe|pub|bar|fast_food|food_court|biergarten|ice_cream|nightclub|casino)'],
  ['hotel','Hotel, guest house','Hotel, panzió','#7b4fe0','hotel|hostel|motel|guest_house|pension','tourism=(hotel|hostel|motel|guest_house|apartment)'],
  ['bank','Bank, post office','Bank, posta','#6a7f9c','bank|post_office','amenity=(bank|post_office|bureau_de_change)'],
  ['fuel','Fuel station, car service','Benzinkút, autószerviz','#00c2b2','fuel_station|gas_station|car_repair|car_wash','amenity=(fuel|car_wash|vehicle_inspection|car_rental)|shop=(car|car_repair|tyres|motorcycle)'],
  ['kiosk','Kiosk','Pavilon, bódé','#b9f0ff','kiosk|pavilion|stall|booth','shop=(kiosk|newsagent)'],
  ['shop','Shop','Üzlet','#4aa3f0','~retail|shop|store','shop=(?!vacant|no).+|amenity=pharmacy'],
  ['commercial','Commercial, no exact type','Kereskedelmi épület, pontos típus nélkül','#a9b0f0','~commercial|business|mixed_use|mixed',''],
  // ipar, gazdaság
  ['industrial','Factory, industrial','Gyár, ipari épület','#8a5a34','~industrial|factory|manufacture|works|workshop|brewery','man_made=(works|wastewater_plant)|craft=.+|industrial=.+'],
  ['warehouse','Warehouse','Raktár','#c08a5a','warehouse|storage|depot|storage_rental|hangar','amenity=(storage)|aeroway=hangar'],
  ['farm','Farm building, greenhouse','Gazdasági épület, üvegház','#9aa52e','barn|farm_auxiliary|stable|cowshed|sty|chicken_coop|greenhouse|agricultural|livestock|riding_hall|slurry_tank|conservatory|granary',''],
  ['utility','Utility, power, water works','Közmű, trafóház, vízmű','#5e4a3c','transformer_tower|transformer_house|service|substation|power|utility|water_works|pumping_station|air_shaft|elevator|technical|boiler_house|heating_plant|digester|data_center|data_centre','power=(substation|transformer|plant|generator)|man_made=(pumping_station|water_works|ventilation_shaft|gas_station)|telecom=.+|pipeline=.+'],
  // közlekedés
  ['garage','Garage','Garázs','#6f7780','garage|garages|carport|boathouse',''],
  ['parking','Parking building','Parkolóház','#a9b2bc','parking|multi-storey_car_park|parking_garage|bicycle_parking','amenity=(parking|bicycle_parking|parking_entrance)'],
  ['station','Station, transport','Állomás, közlekedési épület','#4d5560','train_station|transportation|station|railway_station|bus_station|subway_entrance|signal_box|terminal|airport|control_tower|tram_depot|ferry_terminal','railway=(station|halt|signal_box|subway_entrance|train_station_entrance|engine_shed|depot)|amenity=(bus_station|ferry_terminal)|public_transport=station|aeroway=terminal'],
  // közintézmény
  ['kindergarten','Kindergarten, nursery','Óvoda, bölcsőde','#b6ef5a','kindergarten|nursery|childcare','amenity=(kindergarten|childcare)'],
  ['school','School','Iskola','#2faa4a','school|music_school','amenity=(school|music_school|language_school|training|driving_school|prep_school|dancing_school)'],
  ['university','University, college','Egyetem, főiskola','#0f5a2a','university|college|academy|laboratory','amenity=(university|college)'],
  ['hospital','Hospital, clinic, doctor','Kórház, rendelő','#ff8fc4','hospital|clinic|doctors|healthcare|nursing_home','amenity=(hospital|clinic|doctors|dentist|nursing_home|veterinary)|healthcare=.+'],
  ['emergency','Police, fire, ambulance','Rendőrség, tűzoltó, mentő','#7a0f3a','fire_station|police|police_station|ambulance_station|rescue_station','amenity=(police|fire_station|ranger_station)|emergency=(ambulance_station|fire_service_annex)'],
  ['military','Military, prison','Katonai épület, börtön','#4b5320','military|bunker|prison','amenity=prison|military=(?!no).+'],
  ['culture','Theatre, museum, library, cinema','Színház, múzeum, könyvtár, mozi','#d06ce8','theatre|museum|library|cinema|concert_hall|opera|gallery|arts_centre|exhibition_hall|exhibition_centre|cultural_centre','amenity=(theatre|cinema|library|arts_centre|concert_hall|music_venue|events_venue|conference_centre|exhibition_centre|planetarium)|tourism=(museum|gallery|aquarium)'],
  ['sport','Sports hall, stadium, pool','Sportcsarnok, stadion, uszoda','#8fe0a8','sports_hall|sports_centre|stadium|grandstand|gym|gymnasium|swimming_pool|swimming_hall|ice_rink|pool|clubhouse|riding_school','leisure=(sports_centre|sports_hall|stadium|fitness_centre|swimming_pool|swimming_area|ice_rink|bowling_alley|horse_riding|water_park|sauna)|amenity=(public_bath|swimming_pool)'],
  ['government','Government, court, town hall','Kormányzati épület, bíróság, városháza','#5b8f7a','government|townhall|town_hall|courthouse|embassy|parliament|ministry','amenity=(townhall|courthouse|embassy)|office=government|government=.+|diplomatic=.+'],
  ['public','Public, no exact type','Középület, pontos típus nélkül','#bfe0c8','~public|civic|community_centre|community|social_facility','amenity=(community_centre|social_facility|social_centre|public_building|crematorium|funeral_hall|mortuary|animal_shelter)'],
  // vallás, történelmi
  ['religious','Church, religious','Templom, vallási épület','#4b1f86','church|chapel|cathedral|basilica|mosque|synagogue|temple|shrine|religious|monastery|convent|minster|presbytery|campanile|bell_tower|pagoda|kingdom_hall','amenity=(place_of_worship|monastery)|religion=.+'],
  ['castle','Castle, fort, historic tower','Vár, kastély, történelmi torony','#7d6a2f','castle|palace|fort|fortress|gatehouse|city_gate|tower|watchtower|city_wall|defensive_works','historic=(castle|fort|city_gate|tower|manor|palace|fortress|tower_house|castle_wall)'],
  // kis és ideiglenes épületek
  ['shed','Shed, hut, outbuilding','Fészer, melléképület','#d8b48a','shed|hut|outbuilding|outhouse|carriage_house|gazebo|tree_house|sauna|cellar|root_cellar|annex|summer_kitchen',''],
  ['toilets','Public toilet','Nyilvános vécé','#e6e04a','toilets|toilet|restroom','amenity=(toilets|shower)'],
  ['roof','Roof, canopy, shelter','Tető, féltető, váró','#d5dbe2','roof|canopy|shelter|bandstand|bus_shelter|porch|arcade|awning|entrance','amenity=shelter|leisure=bandstand|shelter_type=.+'],
  ['container','Container, temporary','Konténer, ideiglenes','#f3c6f5','container|temporary|portable|modular',''],
  ['bridge','Bridge as building','Hídként jelölt épület','#7fa0a0','bridge|skyway|footbridge|passage|corridor','man_made=bridge|bridge:support=.+'],
  ['construction','Under construction','Építés alatt','#ff6a00','construction|proposed|planned','construction=.+'],
  ['ruin','Ruin, abandoned','Rom, elhagyott épület','#7a4f7a','ruins|ruin|abandoned|collapsed|disused|destroyed|derelict|razed|demolished','historic=ruins|ruins=yes|abandoned=yes|disused=yes|(abandoned|disused|ruined):building=.+',3],
  // építmények: ezek nem házak, akkor sem, ha a térképen épületként szerepelnek
  ['*statue','Statue, sculpture','Szobor','#ffb000','statue|sculpture','artwork_type=(statue|sculpture|bust|installation|stone)|memorial=(statue|bust|sculpture)|man_made=statue',3.5,.8],
  ['*monument','Monument, memorial','Emlékmű','#a88f00','monument|memorial|obelisk|tomb|mausoleum|grave|pyramid','historic=(monument|memorial|tomb|tank|cannon|aircraft|locomotive|ship|boundary_stone|milestone)|man_made=(obelisk|column|cairn)|cemetery=.+',3,.7],
  ['*cross','Wayside cross, shrine','Út menti kereszt, képoszlop','#fffbd0','wayside_shrine|wayside_cross|calvary','historic=(wayside_cross|wayside_shrine|wayside_chapel)|man_made=cross',3,.4],
  ['*art','Other artwork','Más műalkotás','#ff5fa0','artwork','tourism=artwork',2.5,.7],
  ['*fountain','Fountain','Szökőkút','#00e5ff','fountain','amenity=fountain|artwork_type=fountain',.7,1.7],
  ['*chimney','Chimney','Kémény','#5a1010','chimney|cooling_tower','man_made=(chimney|cooling_tower)|tower:type=cooling',35,1.6],
  ['*tank','Tank, silo, gasometer','Tartály, siló, gáztartály','#a08cb0','silo|storage_tank|gasometer|tank|water_tank|oil_tank|bunker_silo','man_made=(storage_tank|silo|gasometer|water_tank|reservoir_covered|tank)',9,2.5],
  ['*watertower','Water tower','Víztorony','#1f5f9e','water_tower','man_made=water_tower',28,2.5],
  ['*tower','Tower, mast, pole','Torony, árboc, oszlop','#0c0f14','communications_tower|mast|lighthouse|windmill|watermill|radar|observation_tower|cooling|clock_tower|minaret','man_made=(tower|mast|communications_tower|lighthouse|windmill|watermill|antenna|flagpole|telescope|crane)|power=(tower|pole|portal)|amenity=clock',14,.35],
  ['*cabinet','Utility box, charger','Kapcsolószekrény, töltő','#a07cff','','man_made=street_cabinet|amenity=charging_station|power=(cabinet|switchgear)',1.6,.45],
  ['*column','Advertising column, billboard','Hirdetőoszlop, óriásplakát','#ff2d2d','','advertising=(column|billboard|totem|poster_box|board)',3.4,.65],
  ['*planter','Planter','Virágláda, növénytartó','#6fae3a','planter','man_made=planter|barrier=planter',.6,.8],
  ['*play','Playground equipment','Játszótéri eszköz','#ff8a80','playground','playground=.+|leisure=fitness_station',1.8,.9],
  ['*pool','Swimming pool','Medence','#35e8c0','','leisure=(swimming_pool|hot_tub)',.25,1.5],
  ['wall','Wall','Fal','#f2dcae','|','',1.6,.25],
  ['city_wall','City or castle wall','Városfal, várfal','#4f2f12','|','',5,1.4],
  ['retaining_wall','Retaining wall','Támfal','#777f63','|','',1.4,.4],
  ['fence','Fence','Kerítés','#2f5a78','|','',1.3,.08],
  ['guard_rail','Guard rail, barrier','Korlát, terelőfal','#a8ffcb','|','',.9,.2],
  // jelölések
  ['other','Tagged, but not in this list','Van címkéje, de a táblázat nem ismeri','#ffffff','|',''],
  ['unknown','Unknown building','Ismeretlen épület','#ff00d4','|','']];
  const by={},list=T.map(([k,en,hu,color,b,tag,h,r])=>{const solid=k[0]==='*',key=solid?k.slice(1):k,loose=b[0]==='~',re=s=>s?new RegExp('^('+s+')$'):null;
    return by[key]={key,en,hu,color,solid,loose,b:b==='|'?null:re(loose?b.slice(1):b),tag:re(tag),h,r};});
  const SKIP=/^(memorial=(plaque|blue_plaque|stolperstein|plate)|artwork_type=(mural|graffiti|mosaic|relief|painting|tilework|street_art)|location=(underground|indoor|roof|rooftop|wall)|indoor=yes|tunnel=yes)$/;
  const pairs=t=>Object.entries(t).map(([k,v])=>k+'='+String(v).split(';')[0].trim());
  const NOT=/^(memorial|artwork_type)=/;
  const solids=list.filter(q=>q.solid),houses=list.filter(q=>!q.solid&&q.b);
  const hit=(l,p)=>{for(const q of l)if(q.tag){const m=p.find(v=>q.tag.test(v));if(m)return [q.key,m];}return null;};
  // épület típusa: [kulcs, a döntő címke]
  function building(t,part){
    const v=String((part?t['building:part']:t.building)||'yes').toLowerCase().split(';')[0].trim(),p=pairs(t).filter(q=>!/^building(:part)?=/.test(q)),own=(part?'building:part=':'building=')+v;
    if(t.amenity==='fuel'&&!part&&!/^(roof|canopy)$/.test(v))return ['fuel','amenity=fuel']; // a kút épülete akkor is benzinkút, ha bolt is van benne
    const exact=list.find(q=>q.b&&q.b.test(v));
    if(exact&&!exact.loose)return [exact.key,own];
    return hit(solids,p.filter(q=>!/^(playground|barrier|amenity=charging_station)/.test(q)))||hit(houses,p.filter(q=>!NOT.test(q)))||(exact?[exact.key,own]:/^(yes|true|1|building|part|parts|main|unclassified|undefined|unknown|no)$/.test(v)?['unknown',own]:['other',own]);}
  // különálló építmény (nem épületként jelölt pont vagy terület): kulcs vagy null
  function solid(t){const p=pairs(t);if(p.some(q=>SKIP.test(q))||+t.level<0||+t.layer<0)return null;return hit(solids,p);}
  // vonalas építmény
  const LINE={wall:'wall',city_wall:'city_wall',retaining_wall:'retaining_wall',fence:'fence',guard_rail:'guard_rail',handrail:'guard_rail',jersey_barrier:'guard_rail',cable_barrier:'guard_rail',railing:'guard_rail',hedge:'hedge'};
  const line=t=>/^(citywalls|city_wall|castle_wall)$/.test(t.historic||'')||t.barrier==='wall'&&/^(castle_wall|city_wall)$/.test(t.wall||'')?'city_wall':LINE[t.barrier]||null;
  // telek, amelyen a közelebbről meg nem jelölt épület az intézményhez tartozik
  const SITE=/^(amenity=(school|kindergarten|childcare|college|university|hospital|clinic|prison|fire_station|police|fuel|monastery|bus_station)|power=(substation|plant)|landuse=military)$/;
  const site=t=>{if(t.building)return null;const m=pairs(t).filter(q=>SITE.test(q));if(!m.length)return null;return m[0]==='landuse=military'?['military',m[0]]:hit(houses,m);};
  /* családi ház felismerése ott, ahol a térkép nem mond típust. Csak a jelöletlen (unknown) épületekhez nyúl, és g:1 jelzi, hogy ez becslés.
     Ház, ha: 60–300 m², legalább 6 m széles, legfeljebb 2 szint (ha ismert), kerülete legfeljebb 70%-ban ér más épülethez; nem egy nagyobb ház mellett álló kis melléképület;
     és 100 m-es körben a tömbszerű épület (társasház vagy 450 m² fölött) legfeljebb harmadannyi, mint a ház. bad: ipari, kereskedelmi… terület; poi: boltok, irodák pontjai. */
  const HOUSE={min:60,max:300,wide:6,touch:.7,yard:100,near:15,big:450,round:100,ratio:.35},FLATS=/^(apartments|dormitory|residential)$/,HOMES=/^(house|semi|terrace|cabin)$/;
  const NOHOUSE=/^(landuse=(industrial|railway|commercial|retail|cemetery|allotments|port|garages)|amenity=(school|kindergarten|college|university|hospital))$/,noHouse=t=>pairs(t).some(q=>NOHOUSE.test(q)),shopLike=t=>!!(t.shop||t.amenity||t.office||t.tourism||t.craft||t.healthcare);
  const inside=(x,z,p)=>{let v=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])v=!v;return v;};
  const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.hypot(x-a[0]-u*t,z-a[1]-v*t);};
  const dist=(x,z,p)=>{let d=1e9;for(let i=0;i<p.length;i++)d=Math.min(d,seg(x,z,p[i],p[(i+1)%p.length]));return d;},gap=(p,q)=>Math.min(...p.map(a=>dist(a[0],a[1],q)),...q.map(a=>dist(a[0],a[1],p)));
  function width(p){let A=1e18,w=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue;const c=(b[0]-a[0])/l,s=(b[1]-a[1])/l,u=p.map(q=>q[0]*c+q[1]*s),v=p.map(q=>q[1]*c-q[0]*s),U=Math.max(...u)-Math.min(...u),V=Math.max(...v)-Math.min(...v);if(U*V<A){A=U*V;w=Math.min(U,V);}}return w;}
  function guessHouses(list_,bad,poi){
    const O=HOUSE,G=100,grid=new Map(),L=list_.filter(h=>!h.part&&!by[h.ty].solid).map(h=>{const x=h.p.map(q=>q[0]),z=h.p.map(q=>q[1]);return {h,p:h.p,a:h.a,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),x:(Math.min(...x)+Math.max(...x))/2,z:(Math.min(...z)+Math.max(...z))/2,home:HOMES.test(h.ty)&&h.a>45};});
    const cell=(x,z)=>Math.floor(x/G)+','+Math.floor(z/G);for(const o of L){const k=cell(o.x,o.z);grid.has(k)?grid.get(k).push(o):grid.set(k,[o]);}
    const around=o=>{const l=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of grid.get(cell(o.x+i*G,o.z+j*G))||[])if(q!==o)l.push(q);return l;};
    const hitBox=(o,q,r)=>q.x0<o.x1+r&&q.x1>o.x0-r&&q.z0<o.z1+r&&q.z1>o.z0-r;
    for(const o of L){o.big=!o.home&&o.a>45&&(FLATS.test(o.h.ty)||o.a>O.big);o.main=false;
      if(o.h.ty!=='unknown'||o.a<O.min||o.a>O.max||o.h.lv>2.5||width(o.p)<O.wide)continue;const N=around(o);
      if(o.a<O.yard&&N.some(q=>q.a*.7>o.a&&q.a<=O.big&&hitBox(o,q,O.near)&&gap(o.p,q.p)<O.near))continue;
      const T=N.filter(q=>hitBox(o,q,.6));let all=0,on=0;o.p.forEach((a,i)=>{const b=o.p[(i+1)%o.p.length],m=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])));for(let k=0;k<m;k++){const x=a[0]+(b[0]-a[0])*(k+.5)/m,z=a[1]+(b[1]-a[1])*(k+.5)/m;all++;if(T.some(q=>dist(x,z,q.p)<.6||inside(x,z,q.p)))on++;}});
      o.main=on<=all*O.touch;}
    const out=[];for(const o of L){if(!o.main||o.h.n)continue;let b=0,h=0;for(const q of around(o))if(Math.hypot(q.x-o.x,q.z-o.z)<O.round){if(q.big)b++;if(q.home||q.main)h++;}
      if(b>O.ratio*h||bad.some(p=>inside(o.x,o.z,p))||poi.some(q=>q[0]>o.x0&&q[0]<o.x1&&q[1]>o.z0&&q[1]<o.z1&&inside(q[0],q[1],o.p)))continue;out.push(o.h);}
    for(const h of out){h.ty='house';h.g=1;h.tg='guessed from '+h.a+' m² and its neighbours';}return out.length;}
  /* Benzinkutak: a térkép sokszor csak egy pontot vagy telket jelöl kútnak, a mellette álló épületet pedig boltnak. Ilyenkor a legközelebbi bolt- vagy jelöletlen épület a kút háza,
     a közelében álló önálló tető alá pedig kútoszlopok kerülnek (pump:1). poi: [x,z,fajta,név]; épületjelek: fs = a homlokzat felirata, cn:1 = van külön térképi teteje. */
  const SHOPS=/^(unknown|other|shop|kiosk|supermarket|commercial|food|shed|garage|house|utility)$/;
  function fuelStations(H,poi){
    const c=h=>[h.p.reduce((s,q)=>s+q[0],0)/h.p.length,h.p.reduce((s,q)=>s+q[1],0)/h.p.length],F=[],at=[];
    for(const h of H)if(h.ty==='fuel'&&!h.part){const g=h.tg||'';h.fs=/car_wash/.test(g)?'CAR WASH':/tyres/.test(g)?'TYRES':/rental|shop=(car|motorcycle)$/.test(g)?'CARS':/repair|inspection/.test(g)?'CAR SERVICE':'FUEL';if(h.fs==='FUEL'){F.push(h);at.push(c(h));}}
    for(const p of poi||[]){if(p[2]!=='fuel')continue;at.push([p[0],p[1]]);if(F.some(h=>dist(p[0],p[1],h.p)<40||inside(p[0],p[1],h.p)))continue;
      let b=null,d=30;for(const h of H){if(h.part||h.mh>0||by[h.ty].solid||h.ty==='roof'||Math.abs(h.p[0][0]-p[0])>90||Math.abs(h.p[0][1]-p[1])>90)continue;const q=inside(p[0],p[1],h.p)?-1:dist(p[0],p[1],h.p);if(q<d){d=q;b=h;if(q<0)break;}}
      if(b&&b.a>=20&&b.a<=600&&(SHOPS.test(b.ty)&&(b.ty!=='house'||b.g))){b.ty='fuel';b.tg='at amenity=fuel';b.fs='FUEL';if(b.est)b.h=Math.min(b.h,4.4);F.push(b);}}
    for(const h of H)if(h.ty==='roof'&&!h.part&&h.a>=60&&h.a<=1500){const [x,z]=c(h);if(at.some(q=>Math.hypot(q[0]-x,q[1]-z)<45)){h.pump=1;for(const f of F)if(dist(x,z,f.p)<60)f.cn=1;}}
    return F.length;}
  /* Szintszám és magasság ott, ahol a térkép nem mondja meg. Két szabály, mindkettő bármilyen térképen ugyanaz:
     1. nagy alapterületű bolt: egyetlen magas csarnok, a területtel nő; bevásárlóközpont (vagy sok üzletet rejtő nagy bolt): két ilyen szint;
     2. minden más: a betöltött térkép ismert szintszámú, ugyanolyan fajtájú, hasonló méretű és közeli épületeinek középértéke; ha nincs elég ilyen, a fajta szokásos szintszáma (DEF) marad.
     known: [{ty, a, x, z, lv}]. Vissza: {lv} vagy {lv,h}, vagy null (marad az alapérték). */
  const HALL=/^(shop|supermarket|mall|market)$/,NEAR=7,ENOUGH=3;
  function storeys(h,shops,known){
    const {ty,a,p}=h;let L=0;p.forEach((q,i)=>{const e=p[(i+1)%p.length];L+=Math.hypot(e[0]-q[0],e[1]-q[1]);});
    if(HALL.test(ty)&&a>=450&&2*a/L>=10){const one=4.2+Math.sqrt(a)/28,two=ty==='mall'&&a>=1000||ty!=='market'&&a>=3000&&shops>=4;return {lv:two?2:1,h:two?Math.min(6,one)*2+.8:one+.6};}
    const x=p.reduce((s,q)=>s+q[0],0)/p.length,z=p.reduce((s,q)=>s+q[1],0)/p.length;
    const l=known.filter(k=>k.ty===ty).map(k=>[Math.abs(Math.log(a/k.a))*2+Math.min(3,Math.hypot(k.x-x,k.z-z)/250),k.lv]).sort((u,v)=>u[0]-v[0]).slice(0,NEAR);
    if(l.length<ENOUGH||l[ENOUGH-1][0]>4)return null;const v=l.map(q=>q[1]).sort((u,w)=>u-w);return {lv:v[(v.length-1)>>1]};}
  /* A bejárat helye: pontok a falon, amelyek közül a kirajzolás választ. Sorrend, az első találat dönt:
     1. a térképen jelölt bejárat; 2. a falnál végződő járda; 3. a benne levő üzletek fala; 4. a címében szereplő utca felé néző fal; 5. ha nincs a közelében utca: a hozzá vezető szervizút.
     Ha egyik sincs, null: akkor a homlokzat a legközelebbi út felé néz (houses.js, front).
     doors: [x,z,rang]; ends: [x,z]; shops: [x,z]; ways: [x,z,utcanév vagy '',szerviz-e]; mind rácsban: q=>közeli elemek. */
  function entrance(p,street,on,G){
    const W=p.map((a,i)=>{const b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return {a,b,l};}).filter(w=>w.l>1);if(!W.length)return null;
    let A=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length];A+=a[0]*b[1]-b[0]*a[1];});const sg=A>0?1:-1;for(const w of W){w.n=[(w.b[1]-w.a[1])/w.l*sg,-(w.b[0]-w.a[0])/w.l*sg];w.m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];}
    if(on.length){const r=Math.min(...on.map(q=>q[2]));return on.filter(q=>q[2]===r).map(q=>[q[0],q[1]]);}
    const near=q=>{let b=null,d=1e9;for(const w of W){const e=seg(q[0],q[1],w.a,w.b);if(e<d){d=e;b=w;}}return [b,d];};
    const at=(w,q)=>{const t=Math.max(.5,Math.min(w.l-.5,((q[0]-w.a[0])*(w.b[0]-w.a[0])+(q[1]-w.a[1])*(w.b[1]-w.a[1]))/w.l))/w.l;return [w.a[0]+(w.b[0]-w.a[0])*t,w.a[1]+(w.b[1]-w.a[1])*t];};
    const x0=Math.min(...p.map(q=>q[0])),x1=Math.max(...p.map(q=>q[0])),z0=Math.min(...p.map(q=>q[1])),z1=Math.max(...p.map(q=>q[1]));
    let l=[];G.ends(x0-3,z0-3,x1+3,z1+3,q=>{const [w,d]=near(q);if(d<3||inside(q[0],q[1],p))l.push([d,at(w,q)]);});if(l.length){const m=Math.min(...l.map(q=>q[0]))+.5;return l.filter(q=>q[0]<=m).map(q=>q[1]);}
    const n=new Map();G.shops(x0-1.5,z0-1.5,x1+1.5,z1+1.5,q=>{const [w,d]=near(q);if(d<1.5||inside(q[0],q[1],p))n.set(w,(n.get(w)||[]).concat([at(w,q)]));});if(n.size)return [...n.values()].sort((a,b)=>b.length-a.length)[0];
    const face=(r,ok)=>{let b=null,bs=1e9;G.ways(x0-r,z0-r,x1+r,z1+r,q=>{if(!ok(q))return;for(const w of W){if(w.l<2.4)continue;const dx=q[0]-w.m[0],dz=q[1]-w.m[1],d=Math.hypot(dx,dz)||1,c=(dx*w.n[0]+dz*w.n[1])/d;if(c<.35||d>r)continue;const s=d+(1-c)*14-Math.min(w.l,16)*.6;if(s<bs){bs=s;b=w;}}});return b&&[b.m];};
    const by_=street&&face(90,q=>q[2]===street);if(by_)return by_;
    let road=false;G.ways(x0-60,z0-60,x1+60,z1+60,q=>{if(!q[3])road=true;});return road?null:face(60,q=>q[3]);}
  return {storeys,entrance,fuelStations,list,by,building,solid,line,site,guessHouses,noHouse,shopLike};
})();
