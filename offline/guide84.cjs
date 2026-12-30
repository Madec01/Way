const {chromium}=require('playwright'),assert=require('node:assert');
(async()=>{let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader']});try{
for(const [width,height] of [[390,844],[568,320],[320,568]]){
const p=await b.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
await p.goto(process.env.BASE||'http://localhost:4684/',{waitUntil:'domcontentloaded'});
if(width!==390)await p.tap('#introSkip');
await p.waitForSelector('#welcome[open]');
for(let i=0;i<4;i++){
 if(i===2)await p.tap('#guideChoices button:last-child');
 if(i===3)await p.tap('#guideChoices button:nth-child(2)');
 await p.waitForTimeout(380);if(process.env.CAPTURE)await p.screenshot({path:width+'-'+i+'.jpg'});
 console.log(width,i,await p.locator('#welcome').evaluate(e=>[e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth]));
 await p.tap('#guideNext');
}
assert.equal(await p.inputValue('#autoMotion'),'stable');assert.equal(await p.inputValue('#pauseMotion'),'stable');
await p.reload();await p.waitForTimeout(300);assert.equal(await p.locator('#welcome[open]').count(),0);
await p.tap('#options');await p.tap('#replayGuide');await p.tap('#leaveGuide');
await p.waitForFunction(()=>localStorage.riftWelcome84==='1');
await p.evaluate(()=>localStorage.setItem('testRecord','9876'));
if(width===320)await p.emulateMedia({reducedMotion:'reduce'});
await p.tap('#resetWelcome');
if(width!==320)await p.tap('#introSkip');
await p.waitForSelector('#welcome[open]');
assert.equal(await p.textContent('#guideTitle'),'Au cœur du son');
assert.equal(await p.evaluate(()=>localStorage.riftWelcome84),undefined);
await p.tap('#guideNext');
assert.equal(await p.textContent('#guideTitle'),'Quatre gestes');
await p.tap('#leaveGuide');
await p.waitForFunction(()=>localStorage.riftWelcome84==='1');
assert.equal(await p.evaluate(()=>localStorage.testRecord),'9876');
assert.equal(await p.inputValue('#autoMotion'),'stable');
assert.deepEqual(errors,[]);await p.close();
}
}finally{await b.close()}})()
