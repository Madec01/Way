const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 await p.goto(process.argv[2]+'docs/reve92/',{waitUntil:'domcontentloaded'});
 for (const btn of await p.locator('button').all()){
  await btn.click();
  await p.waitForFunction(()=>document.querySelector('video').currentTime>.08,null,{timeout:35000});
  console.log(await p.locator('video').evaluate(v=>[v.src,v.duration,v.videoHeight]));
 }
 }finally{await b.close()}
})()
