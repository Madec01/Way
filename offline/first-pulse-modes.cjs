// In-browser integration check for the other three experiences. No audio mocks.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
   const p=await browser.newPage({serviceWorkers:'block',viewport:{width:670,height:340},hasTouch:true,isMobile:true});
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   await p.addInitScript(()=>{
     sessionStorage.riftIdent='1';
     localStorage.riftGraphics='lite';
     document.addEventListener('play',e=>{if(e.target.id==='firstPulse')window.plays=(window.plays||0)+1},true);
   });
   const click=id=>p.evaluate(id=>document.getElementById(id).click(),id);
   const plays=()=>p.evaluate(()=>window.plays);
   const menu=()=>p.waitForFunction(()=>pulseAudio.active()&&firstPulse.volume>.29);
   await p.goto(process.argv[2]||'http://127.0.0.1:4797/');
   await p.waitForSelector('#start:enabled');
   await p.evaluate(()=>{if(headphones.open)headphones.close()});
   await menu();
   for(const mode of ['zen','chrono','live']){
     const n=await plays();
     await click('config');
     await p.evaluate(mode=>document.querySelector('#experiences [data-experience="'+mode+'"]').click(),mode);
     await click('sheetPlay');
     await p.waitForFunction(()=>home.hidden&&firstPulse.paused&&firstPulse.volume===0,null,{timeout:60000});
     const held=await p.evaluate(()=>firstPulse.currentTime);
     await p.waitForTimeout(1100);
     await click(mode==='zen'?'pause':'stagePause');
     await p.waitForSelector(mode==='zen'?'#panel[open]':'#stageCard[open]');
     assert.ok(Math.abs((await p.evaluate(()=>firstPulse.currentTime))-held)<.08);
     assert.equal(await plays(),n);
     await click(mode==='zen'?'exit':'stageExit');
     await menu();
     assert.equal(await plays(),n+1);
     console.log(mode,held,'OK');
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
