const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [width,height,hash] of [[390,844,'evolution'],[844,390,'myboy']]){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('request',req=>{if(/\/(evo-school|evolution-.*)\.js/.test(req.url()))errors.push(req.url())});
 await p.addInitScript(()=>{sessionStorage.riftIdent='1';localStorage.riftGraphics='lite';localStorage.riftPiano='off';localStorage['rift.evolution.v1.myboy.normal.duo.pair.0.full']='500'});
 await p.goto(process.argv[2]+'#'+hash);
 await p.waitForSelector('#start:enabled',{timeout:60000});
 await p.evaluate(()=>{if(headphones.open)headphones.close()});
 console.log(p.url(),await p.textContent('#config'),await p.textContent('#buildLabel'));
 assert.match(await p.textContent('#buildLabel'),/V124/);
 assert.equal(await p.textContent('#sheetTitle'),hash==='evolution'?'Final Battle Drop':'My Boy');
 await p.tap('#config');
 assert.equal(await p.locator('#edition,#evolutionChoice,#tryEvolution').count(),0);
 await p.tap('#sheetPlay');
 await p.waitForSelector('#pause:visible');
 await p.waitForTimeout(4300);
 await p.touchscreen.tap(width*.26,height*.65);
 await p.screenshot({path:'/tmp/'+hash+'124.jpg'});
 await p.tap('#pause');
 await p.tap('#resume');
 await p.waitForTimeout(1200);
 await p.tap('#pause');await p.tap('#exit');
 await p.waitForSelector('#start:enabled');
 assert.equal(await p.evaluate(()=>localStorage['rift.evolution.v1.myboy.normal.duo.pair.0.full']),'500');
 assert.deepEqual(errors,[]);
 console.log('ok',hash);
 await p.context().close();
 }
 }finally{await b.close()}
})();
