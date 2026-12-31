const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:375,height:720}});
 await p.addInitScript(()=>{window.life=[];for(const e of ['freeze','resume','visibilitychange'])document.addEventListener(e,()=>life.push([e,document.hidden,firstPulse.currentTime]))});
 await p.goto('http://127.0.0.1:4797/');
 await p.waitForFunction(()=>pulseAudio.active());
 const c=await p.context().newCDPSession(p);
 const before=await p.evaluate(()=>firstPulse.currentTime);
 await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));document.dispatchEvent(new Event('freeze'))});
 await p.waitForTimeout(1700);
 await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('resume'));document.dispatchEvent(new Event('visibilitychange'))});
 await p.waitForFunction(()=>pulseAudio.active(),null,{timeout:5000});
 const after=await p.evaluate(()=>firstPulse.currentTime);
 console.log('freeze',before,after,await p.evaluate(()=>life));
 assert.ok(after-before<.7);
 await p.goto('http://127.0.0.1:4797/?deep#atelier');
 await p.waitForSelector('#studio[open]');
 console.log('deep',await p.evaluate(()=>[studioIdent.open,firstPulse.paused]));
 }finally{await b.close()}
})();
