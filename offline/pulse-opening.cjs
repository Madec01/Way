// The real app runs throughout. Hold only the ready signal to model a slow boot.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:4797/';
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
 try{
 const errors=[];
 async function page(){
   const p=await b.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
   p.on('pageerror',e=>errors.push(String(e)));
   return p;
 }
 let p=await page();
 await p.addInitScript(()=>{
   document.addEventListener('rift-home-ready',e=>e.stopImmediatePropagation(),{capture:true,once:true});
 });
 await p.goto(url);
 await p.waitForFunction(()=>pulseAudio.active());
 await p.evaluate(()=>{firstPulse.currentTime=18.6});
 await p.waitForSelector('#studioIdent[data-phase=title]');
 assert.ok(await p.isDisabled('#enterRift'));
 await p.evaluate(()=>firstPulse.currentTime=27);
 await p.waitForFunction(()=>pulseAudio.time()>27);
 assert.ok(await p.isVisible('#loadingR'));
 await p.evaluate(()=>document.dispatchEvent(new Event('rift-home-ready')));
 await p.tap('#enterRift');await p.tap('#headphones');
 assert.ok(await p.evaluate(()=>firstPulse.currentTime>=27));
 console.log('Late readiness, no premature entry or restart');
 await p.evaluate(()=>{document.querySelector('#studioIdent').dispatchEvent(new Event('replayIdent'))});
 await p.waitForFunction(()=>firstPulse.currentTime<5&&!firstPulse.paused);
 await p.evaluate(()=>{firstPulse.currentTime=12});
 await p.waitForSelector('#studioIdent[data-phase=loading]');
 await p.tap('#introSkip');
 assert.ok(await p.isEnabled('#enterRift'));
 await p.evaluate(()=>studioIdent.dispatchEvent(new Event('save-pulse')));
 await p.reload({waitUntil:'commit'});
 await p.waitForSelector('#studioIdent[data-phase=title]');
 await p.waitForFunction(()=>firstPulse.currentTime>=12&&!firstPulse.paused);
 assert.equal(await p.evaluate(()=>sessionStorage.riftResumeTunnel),undefined);
 console.log('Skip and restore OK');
 await p.close();
 for(const key of ['riftPiano','riftVolume','riftHomeVolume','missing']){
   p=await page();
   if(key==='missing')await p.route('**/first-pulse*',r=>r.abort());
   else await p.addInitScript(k=>localStorage[k]=k==='riftPiano'?'off':'0',key);
   await p.goto(url,{waitUntil:'commit'});
   await p.waitForSelector('#introSkip:visible');
   await p.evaluate(()=>introSkip.click());
   await p.tap('#enterRift');await p.tap('#headphones');
   assert.ok(await p.evaluate(()=>firstPulse.paused&&firstPulse.volume===0));
   await p.close();console.log(key,'OK');
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
