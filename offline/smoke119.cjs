// Start each other public title from the same UI, with a different browser page.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:false,args:['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});
 try{
  for(const id of ['boss1','attraction2','finalbattle','roboticdancebattle']){
   const p=await b.newPage({serviceWorkers:'block',viewport:{width:480,height:270},isMobile:true,hasTouch:true});
   const errors=[];
   p.on('pageerror',err=>errors.push(err.message));
   p.on('console',m=>{if(/Shader Error|GL_INVALID/.test(m.text()))errors.push(m.text())});
   p.on('request',req=>{if(/phoenix.*bin|strata119.*bin/.test(req.url()))errors.push(req.url())});
   p.setDefaultTimeout(90000);
   await p.addInitScript(()=>{sessionStorage.riftIdent='1';localStorage.riftGraphics='lite';localStorage.riftPiano='off'});
   await p.goto(process.argv[2]+'#'+id);
   await p.waitForSelector('#start:enabled');
   assert.equal(await p.locator('#song').inputValue(),id);
   await p.evaluate(()=>{if(headphones.open)headphones.close()});
   await p.tap('#start');await p.waitForSelector('#pause:visible');
   await p.waitForTimeout(4100);
   await p.screenshot({path:process.argv[3]+'/'+id+'.jpg'});
   console.log(id,errors);
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b.close()}
})();
