const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const errors=[];
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
 p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(process.env.BASE||'http://localhost:4684/',{waitUntil:'domcontentloaded'});
 let last=0;
 async function check(phase,paused=false){
   const state=await p.evaluate(()=>[menuPiano.currentTime,menuPiano.paused,menuPiano.volume]);
   console.log(phase,state);assert.equal(state[1],paused);assert.ok(state[0]>=last);last=state[0];
 }
 await p.waitForFunction(()=>menuPiano.currentTime>.08);
 await check('boot');
 await p.waitForSelector('#studioIdent[open]',{timeout:100000});
 await check('intro');
 await p.tap('#introSkip');await p.waitForSelector('#headphones[open]');await check('advice');await p.tap('#headphones');
 await p.waitForSelector('#sound:enabled');await check('menu');
 await p.tap('#sound');await p.waitForSelector('#cover.audition');await check('preview',true);
 await p.tap('#sound');await p.waitForTimeout(500);await check('resume');
 await p.tap('#start');await p.waitForSelector('#pause');await check('game',true);
 await p.tap('#pause');await p.tap('#exit');await p.waitForTimeout(500);await check('home');
 await p.tap('#options');await p.tap('#pianoEnabled');await check('disabled',true);
 await p.reload();await p.waitForTimeout(600);assert.equal(await p.isChecked('#pianoEnabled'),false);
 assert.ok(await p.evaluate(()=>menuPiano.paused));
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()
