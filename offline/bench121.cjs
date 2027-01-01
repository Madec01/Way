// Real-time Web Audio. Seek to 46s for the contrary wave and the first Breach.
// Use same Chromium device and same time windows for both editions.
const {chromium}=require('playwright'),fs=require('fs');
const [base,out]=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:false,args:['--disable-accelerated-2d-canvas','--enable-precise-memory-info','--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});
 const results=[];
 try {
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:720,height:360},hasTouch:true,isMobile:true});
 p.on('pageerror',console.error);
 await p.addInitScript(()=>{if(location.protocol==='about:')return;sessionStorage.riftIdent='1';localStorage.riftPiano='off';localStorage.riftMode='expert';localStorage.riftSong='finalbattle'});
 await p.route('**/rift.js',async route=>{
  const r=await route.fetch();
  await route.fulfill({response:r,body:"import {perfectInputs,drive} from './offline/evolution-driver.js';let seq,idx=0;\n"+(await r.text()).replace(': -countdown * 3,',': 46,').replace('  paceFrame(t);',`
    if(!seq)seq=perfectInputs(session.notes,innerWidth,innerHeight);
    while(idx<seq.length && seq[idx].t<=t)drive(session,seq[idx++],innerWidth,innerHeight);
    window.riftFrameSamples ||= [];
    window.riftFrameSamples.push([t,performance.now(),performance.memory.usedJSHeapSize]);
    paceFrame(t);`)});
 });
 for(const profile of (process.env.PROFILE ? [process.env.PROFILE] : ['lite','standard']))for(const variant of (process.env.EDITION ? [process.env.EDITION] : ['original','evolution'])){
  await p.goto('about:blank');
  await p.goto(base+'#finalbattle',{timeout:90000});
  await p.waitForSelector('#start:enabled',{timeout:90000});
  await p.evaluate(profile=>{
    if(headphones.open)headphones.close();
    quality.value=profile;quality.onchange();
    document.querySelector('#modes [data-mode=expert]').click();
  },profile);
  await p.waitForSelector('#start:enabled',{timeout:90000});
  await p.evaluate(v=>{document.getElementById(v+'Choice').click();document.getElementById('start').click()},variant);
  await p.waitForFunction(()=>window.riftFrameSamples?.at(-1)?.[0]>69,null,{timeout:95000});
  const frames=await p.evaluate(()=>window.riftFrameSamples);
  if(!frames.some(x=>x[0]>=46 && x[0]<50))throw Error('Missing lead-in');
  for(const [name,a,z] of [['Wave',48,54],['Breach',60,64.9],['Magnétique',64.9,69]]){
    const ms=frames.map(([t,at],i)=>i&&t>=a&&t<z?at-frames[i-1][1]:0).filter(Boolean).sort((a,b)=>a-b);
    const q=r=>+ms[Math.ceil(ms.length*r)-1]?.toFixed(2);
    const row={profile,variant,name,n:ms.length,median:q(.5),p95:q(.95),max:q(1),heapMB:Math.round(Math.max(...frames.map(x=>x[2]))/1e6)};
    results.push(row);console.log(JSON.stringify(row));
  }
  fs.writeFileSync(out,JSON.stringify(results,null,2));
 }
 }finally{await b.close()}
})()
