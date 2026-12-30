/* Road Rules Trainer: a pályaépítés lassú síkidom-számításainak eredménye a böngészőben marad, így egy már járt terület gyorsabban épül fel.
   A kulcs a bemenet ujjlenyomata: ha a térkép vagy a számítás változik, magától újraszámol, elavult eredmény nem kerülhet be. A 12 legutóbbi terület marad meg.
   Használat: GEOMEM.run(jel, sokszögek, f) → f() eredménye; launch() hívja: open(térkép), majd a betöltés végén close(). */
window.GEOMEM=(()=>{
  const KEEP=12,MIN=1.5; // ennél rövidebb számítást (ms) nem érdemes megjegyezni
  let on=false,id='',old=new Map(),now=new Map(),fresh=0;
  const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('rrt-geo',1);r.onupgradeneeded=()=>r.result.createObjectStore('g');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
  const tx=(mode,f)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('g',mode),r=f(t.objectStore('g'));t.oncomplete=()=>{d.close();ok(r&&r.result);};t.onerror=t.onabort=()=>{d.close();no(t.error);};}));
  function key(tag,sets){let a=2166136261,b=5381,n=0;for(const ps of sets){a=Math.imul(a^ps.length,16777619);b=Math.imul(b,33)+7|0;for(const p of ps){a=Math.imul(a^p.length,16777619);n+=p.length;for(let i=0;i<p.length;i++){const x=p[i].X|0,y=p[i].Y|0;a=Math.imul(a^x,16777619);a=Math.imul(a^y^a>>>15,16777619);b=Math.imul(b^x,1540483477);b=Math.imul(b^b>>>13^y,1597334677);}}}return tag+':'+(a>>>0)+':'+(b>>>0)+':'+n;}
  const pack=ps=>{let n=1;for(const p of ps)n+=1+p.length*2;const o=new Int32Array(n);let k=0;o[k++]=ps.length;for(const p of ps){o[k++]=p.length;for(const q of p){if((q.X|0)!==q.X||(q.Y|0)!==q.Y)return null;o[k++]=q.X;o[k++]=q.Y;}}return o;};
  const unpack=o=>{let k=0;const out=new Array(o[k++]);for(let i=0;i<out.length;i++){const p=out[i]=new Array(o[k++]);for(let j=0;j<p.length;j++)p[j]={X:o[k++],Y:o[k++]};}return out;};
  return {
    async open(map){on=false;old=new Map();now=new Map();fresh=0;try{id=(map.geo||[]).join()+'/'+map.E.length+'/'+map.H.length;const v=await Promise.race([tx('readonly',s=>s.get(id)),new Promise(r=>setTimeout(r,4000))]);if(v){let a=0;v.k.forEach((k,i)=>{old.set(k,v.d.subarray(a,a+=v.n[i]));});}on=true;}catch(e){console.warn('geomem',e);}},
    run(tag,sets,f){if(!on)return f();let n=0;for(const s of sets)for(const p of s)n+=p.length;if(n<60)return f();
      const k=key(tag,sets),v=now.get(k)||old.get(k);if(v){now.set(k,v);return unpack(v);}
      const t=performance.now(),r=f();if(performance.now()-t>MIN){const p=pack(r);if(p){now.set(k,p);fresh++;}}return r;},
    close(){if(!on)return;on=false;const m=now,i=id;old=now=new Map();if(!fresh||!m.size)return;
      setTimeout(async()=>{try{let n=0;for(const v of m.values())n+=v.length;const d=new Int32Array(n),l=[];let a=0;for(const v of m.values()){d.set(v,a);a+=v.length;l.push(v.length);}
        const list=[i].concat((await tx('readonly',s=>s.get('list'))||[]).filter(x=>x!==i));await tx('readwrite',s=>{s.put({k:[...m.keys()],n:l,d},i);s.put(list.slice(0,KEEP),'list');for(const x of list.slice(KEEP))s.delete(x);});window.__geomem=[m.size,n*4];}catch(e){console.warn('geomem',e);}},4000);}
  };
})();
