// Launch with node offline/first-pulse-sound.cjs http://127.0.0.1:4797/
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-gpu','--autoplay-policy=document-user-activation-required']});
 try{
   const p=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844},hasTouch:true,isMobile:true});
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   await p.addInitScript(()=>{
     // Playwright's own evaluations can confer transient user activation.
     // Enforce the initial refusal until a trusted touch hits the page.
     let touched=false;
     addEventListener('pointerup',e=>{if(e.isTrusted)touched=true},true);
     const play=HTMLMediaElement.prototype.play;
     HTMLMediaElement.prototype.play=function(){
       if(this.id==='firstPulse'&&!touched)return Promise.reject(new DOMException('Gesture required','NotAllowedError'));
       return play.call(this);
     };
     localStorage.riftVolume=80;
     localStorage.riftHomeVolume=50;
     document.addEventListener('play',e=>{if(e.target.id==='firstPulse')window.plays=(window.plays||0)+1},true);
   });
   const click=id=>p.evaluate(id=>document.getElementById(id).click(),id);
   const vol=v=>p.waitForFunction(v=>Math.abs(firstPulse.volume-v)<.0001&&!firstPulse.paused,v);
   const paused=()=>p.waitForFunction(()=>firstPulse.paused&&firstPulse.volume===0);
   const pos=()=>p.evaluate(()=>firstPulse.currentTime);
   const plays=()=>p.evaluate(()=>window.plays);
   const menu=()=>vol(.14);
   const enter=async()=>{
     await p.tap('#introSkip');
     await p.tap('#enterRift');
     await p.tap('#headphones');
     await menu();
   };
   await p.goto(process.argv[2]||'http://127.0.0.1:4797/',{waitUntil:'commit'});
   await p.waitForSelector('#introSound:visible');
   await p.waitForFunction(()=>pulseAudio.time()>=2);
   const before=await p.evaluate(()=>pulseAudio.time());
   await p.tap('#introSound');
   await p.waitForFunction(()=>pulseAudio.active());
   assert.ok(await pos()>=before-.1);
   console.log('Late unlock at',await pos());
   await enter();
   assert.ok(await pos()>before);
   const initial=await plays();
   await click('openProfile');await menu();await click('closeProfile');
   await click('options');await vol(.08);
   await click('calibrate');await paused();await click('done');await menu();
   assert.equal(await plays(),initial+1);
   await click('openStudio');await paused();await click('back');await menu();
   await click('openMix');await paused();await click('closeMix');await menu();
   console.log('Headphones, menu, profile, settings, calibration, editor, mix OK');
   await click('sound');await paused();
   const held=await pos(),count=await plays();
   await click('next');await click('prev');
   await p.waitForSelector('#start:enabled');
   await p.waitForSelector('#cover.audition');
   await click('start');
   await p.waitForSelector('#home[hidden]',{state:'attached'});await paused();
   for(const action of ['resume','again','exit']){
     await click('pause');await p.waitForSelector('#panel[open]');
     assert.ok(Math.abs((await pos())-held)<.08);
     assert.equal(await plays(),count);
     await click(action);
     await p.waitForSelector('#panel',{state:'hidden'});
   }
   await menu();
   assert.equal(await plays(),count+1);
   console.log('Preview switch, game, pause, replay, return from',held,'OK');
   await click('sound');await paused();await menu();
   assert.equal(await plays(),count+2);
   console.log('Natural preview end OK');
   await p.evaluate(()=>{firstPulse.currentTime=firstPulse.duration-.6});
   await p.waitForFunction(()=>firstPulse.currentTime<5&&firstPulse.currentTime>.25);
   assert.equal(await p.evaluate(()=>studioIdent.open),false);
   console.log('Loop duration',await p.evaluate(()=>firstPulse.duration));
   await click('options');await click('resetWelcome');await p.waitForSelector('#studioIdent[open]');
   await vol(.34);
   assert.ok(await pos()<3);
   await enter();
   assert.equal(await p.locator('audio').count(),1);
   assert.deepEqual(errors,[]);
   console.log('Replay OK');
 } finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
