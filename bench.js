/* Road Rules Trainer: beépített teljesítménymérés. Mindig ugyanazokon a helyeken, ugyanúgy vezet végig (nappal három helyen, egyszer esős éjjel), ezért két változat vagy beállítás eredménye összevethető.
   Térképtől független: a helyeket a betöltött térkép hosszabb útszakaszaiból veszi. Utána ugyanott rövid próbák: valami mindig kimarad (képpontok, tükrök, árnyék, képernyőhatások, minden rajzolás), és a különbségből látszik, melyik mennyibe kerül.
   initBench() a betöltés végén fut; a játék ciklusa hívja: begin() a képkocka elején, move() a léptetés után, end() a rajzolás után. */
function initBench(){
  const SPEED=13,MAIN=4,PLAN=[['Street 1, day',0,12,'clear'],['Street 2, day',1,12,'clear'],['Street 3, day',2,12,'clear'],['Rainy night',0,23,'rain'],
    ['Small picture',0,12,'clear','pixels'],['No mirrors',0,12,'clear','mirrors'],['No shadows',0,12,'clear','shadows'],['No screen effects',0,12,'clear','effects'],['Nothing drawn',0,12,'clear','all']];
  let run=null,ui=null,ext=null,gl=null;const waiting=[];
  const avg=a=>a.reduce((s,v)=>s+v,0)/(a.length||1),f1=v=>v.toFixed(1);
  function spots(){const l=links.filter(L=>L.len>=60),a=l.length?l:links.slice().sort((p,q)=>q.len-p.len).slice(0,3);return [.17,.5,.83].map(k=>a[Math.floor(k*a.length)]);}
  function panel(html){if(!ui){ui=document.createElement('div');ui.id='benchUI';ui.style.cssText='position:fixed;width:max-content;left:50%;top:14px;transform:translateX(-50%);z-index:70;background:rgba(18,22,30,.95);color:#fff;border:1px solid #f4b942;border-radius:10px;padding:12px 18px;font:14px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums;max-width:94vw;max-height:94vh;overflow:auto;box-sizing:border-box';document.body.appendChild(ui);}
    ui.innerHTML=html;ui.style.display=html?'':'none';}
  function place(){const L=run.spots[PLAN[run.i][1]],a=along(L.p,L.c,Math.min(L.len-1,3+run.s));run.L=L;Object.assign(P,{x:a.x,z:a.z,h:a.h,v:run.on?SPEED:0,steer:0,ind:0,link:L});}
  // egy próba idejére kihagy valamit; a visszatérési érték visszaállítja
  function without(what){const draw=renderer.render,after=afterPass,sm=renderer.shadowMap;
    if(what==='pixels'){renderer.setPixelRatio(run.ratio/2);resize();return ()=>{renderer.setPixelRatio(run.ratio);resize();};}
    if(what==='mirrors'||what==='all'){if(what==='all')renderer.info.render.calls=renderer.info.render.triangles=0;renderer.render=what==='all'?()=>{}:(s,c)=>{if(c!==mirrorCam&&!sides.some(q=>q.c===c))draw(s,c);};return ()=>{renderer.render=draw;};}
    if(what==='shadows'){Object.defineProperty(sm,'needsUpdate',{get:()=>false,set(){},configurable:true,enumerable:true});return ()=>Object.defineProperty(sm,'needsUpdate',{value:true,writable:true,configurable:true,enumerable:true});}
    if(what==='effects'){afterPass=null;return ()=>{afterPass=after;};}
    return ()=>{};}
  function phase(){const [name,,hour,w,k]=PLAN[run.i];run.back&&run.back();run.back=null;setWeather(w);setTime(hour);
    Object.assign(run,{s:0,on:false,wait:0,t:0,frames:[],cpu:[],gpu:[],calls:0,tris:0});place();panel('<b>Benchmark '+(run.i+1)+'/'+PLAN.length+'</b> · '+name+'<br><small>Hands off for a minute. Esc stops it.</small>');}
  function start(){if(run)return;if(exam){msg('Finish the exam first',false);return;}
    const c=$('devClose');if(c)c.click();
    gl=renderer.getContext();ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    run={i:0,size:renderer.domElement.width+'×'+renderer.domElement.height,rows:[],spots:spots(),ratio:renderer.getPixelRatio(),old:{P:{x:P.x,z:P.z,h:P.h,v:0,steer:0,link:P.link},tod,weather,view,timeMode}};
    timeMode='fixed';view=0;DEV.toggle(true);pause(false);phase();}
  function stop(text){const o=run.old;run.back&&run.back();run=null;for(const q of waiting)gl.deleteQuery(q[0]);waiting.length=0;
    setWeather(o.weather);timeMode=o.timeMode;setTime(o.tod);view=o.view;Object.assign(P,o.P);DEV.toggle(false);panel('');if(text)msg(text,false);}
  function row(){if(ext&&gl.getParameter(ext.GPU_DISJOINT_EXT))run.gpu.length=0; // ez a kérdés megvárja a videokártyát, ezért csak szakaszonként egyszer
    const f=run.frames,s=f.slice().sort((a,b)=>b-a),n=Math.max(1,Math.ceil(s.length/100));
    return {name:PLAN[run.i][0],fps:1000/avg(f),low:1000/avg(s.slice(0,n)),slow:s[0],cpu:avg(run.cpu),gpu:run.gpu.length?avg(run.gpu):null,calls:Math.round(run.calls/f.length),tris:run.tris/f.length/1e6};}
  function verdict(r){const a=r[0],b=r[MAIN];if(r.slice(0,MAIN).every(q=>q.fps>=55))return 'Runs at full screen speed.';
    return b.fps>a.fps*1.25?'The graphics card is the limit here.':a.cpu>800/a.fps?'The processor is the limit here (the game itself).':'Drawing many separate objects is the limit here.';}
  function finish(){const r=run.rows,main=r.slice(0,MAIN),score=avg(main.map(q=>q.fps)),x=gl.getExtension('WEBGL_debug_renderer_info'),card=x?String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)):'unknown',key='rrt-bench';
    const where=(window.__MAPNAME||'map')+' · '+GX.preset+' · '+run.size;
    let was=null;try{was=JSON.parse(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify({where,score,at:new Date().toLocaleString('en-GB')}));}catch(e){}
    const text=['Road Rules Trainer benchmark',where,card,...r.map(q=>q.name+': '+Math.round(q.fps)+' fps, slowest 1% '+Math.round(q.low)+' fps, longest '+Math.round(q.slow)+' ms, processor '+f1(q.cpu)+' ms, graphics card '+(q.gpu===null?'?':f1(q.gpu)+' ms')+', '+q.calls+' draw calls, '+q.tris.toFixed(2)+' M triangles'),'Average: '+f1(score)+' fps',verdict(r)].join('\n');
    stop();pause(true);
    const esc=s=>{const e=document.createElement('i');e.textContent=s;return e.innerHTML;},td=(v,l)=>'<td style="padding:2px 10px;white-space:nowrap;text-align:'+(l?'left':'right')+'">'+v+'</td>';
    panel('<b style="font-size:18px">📊 '+f1(score)+' fps on average</b>'+(was&&was.where===where?' <small>(last time '+f1(was.score)+', '+esc(was.at)+')</small>':'')+'<br>'+verdict(r)+'<table style="border-collapse:collapse;margin:8px 0"><tr style="color:#b9c0cc">'+td('',1)+td('fps')+td('slowest 1%')+td('longest')+td('processor')+td('graphics')+td('draw calls')+'</tr>'
      +r.map(q=>'<tr>'+td(q.name,1)+td('<b>'+Math.round(q.fps)+'</b>')+td(Math.round(q.low))+td(Math.round(q.slow)+' ms')+td(f1(q.cpu)+' ms')+td(q.gpu===null?'–':f1(q.gpu)+' ms')+td(q.calls)+'</tr>').join('')+'</table><small>'+esc(where)+'<br>'+esc(card)+'</small><br><textarea id="benchText" readonly style="display:none;width:100%;height:120px;font:11px monospace"></textarea><button class="opt" id="benchCopy">📋 Copy</button> <button class="opt" id="benchAgain">↻ Again</button> <button class="opt" id="benchClose">✕ Close</button>');
    $('benchCopy').onclick=()=>{const t=$('benchText');t.value=text;const show=()=>{t.style.display='block';t.select();};try{navigator.clipboard.writeText(text).then(()=>{$('benchCopy').textContent='✓ Copied';},show);}catch(e){show();}};
    $('benchAgain').onclick=()=>{panel('');start();};$('benchClose').onclick=()=>panel('');api.last=r;}
  addEventListener('keydown',e=>{if(!run)return;e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape')stop('Benchmark stopped');},true);
  document.addEventListener('visibilitychange',()=>{if(run&&document.hidden)stop('Benchmark stopped');});
  let t0=0,before=0,query=null;
  const api={start,last:null,get running(){return !!run;},
    begin(now){if(!run)return;t0=performance.now();run.gap=now-before;before=now;
      if(ext&&run.on&&waiting.length<8){query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query);}},
    move(dt){if(!run)return;for(const k in key)key[k]=false;
      if(run.on){run.s+=SPEED*dt;if(run.s>run.L.len-6)run.s=0;}place();},
    end(){if(!run)return;const spent=performance.now()-t0;
      if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);waiting.push([query,run.i]);query=null;}
      while(waiting.length&&gl.getQueryParameter(waiting[0][0],gl.QUERY_RESULT_AVAILABLE)){const [q,i]=waiting.shift();if(i===run.i)run.gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q);}
      const g=Math.min(run.gap,1000);
      if(!run.on){run.wait+=g;if(run.wait>1500&&!HOUSES.S.need||run.wait>12000){run.on=true;run.skip=6;run.back=without(PLAN[run.i][4]);}return;} // előbb betöltenek a házak és beáll az idő
      if(run.skip-->0)return;
      run.t+=g;run.frames.push(run.gap);run.cpu.push(spent);run.calls+=renderer.info.render.calls;run.tris+=renderer.info.render.triangles;
      if(run.t<(run.i<MAIN?6000:3500))return;run.rows.push(row());if(++run.i<PLAN.length)phase();else{run.i--;finish();}}};
  setTimeout(()=>{const f=()=>{const b=document.createElement('button');b.className='opt';b.textContent='📊 Benchmark (1 min)';b.onclick=()=>{b.blur();start();};return b;};
    const s=$('pSet'),d=$('devClose');if(s)s.appendChild(f());if(d)d.parentNode.insertBefore(f(),d);},300);
  return api;
}
