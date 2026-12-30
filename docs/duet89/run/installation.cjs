const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const [dir,version]=process.argv.slice(2);
 const b=await chromium.launchPersistentContext(dir,{executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader'],viewport:{width:390,height:844},hasTouch:true});
 try {
 const p=await b.newPage();
 p.on('pageerror',console.error);p.on('response',r=>{if(r.status()>=400)console.log(r.url(),r.status())});
 await p.addInitScript(()=>{
   let prev='';
   new MutationObserver(()=>{
    const s=document.getElementById('bootStatus')?.textContent;
    if(s&&prev!==s){prev=s;console.log('Step',s)}
   }).observe(document,{subtree:true,childList:true});
 });
 p.on('console',m=>{if(m.text().startsWith('Step'))console.log(m.text())});
 await p.goto('https://madec01.github.io/Way/',{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(v=>navigator.serviceWorker.controller&&document.querySelector('#buildLabel')?.textContent.includes('V'+v)&&!document.querySelector('#bootUpdate').open,version,{timeout:160000});
 const data=await p.evaluate(async v=>{
  if(v==='88')localStorage.updateWitness='V88';
  const assets=(await(await caches.open('way-run-'+v)).keys()).map(q=>q.url);
  return [document.querySelector('#buildLabel').textContent,await caches.keys(),assets.length,localStorage.updateWitness,assets.filter(k=>/89\.bin/.test(k))];
 },version);
 console.log(data);
 if(version==='89'){assert.equal(data[4].length,5);if(process.argv[4])assert.equal(data[3],'V88')}
 }finally{await b.close()}
})()
