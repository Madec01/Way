const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const [dir,version]=process.argv.slice(2);
 const b=await chromium.launchPersistentContext(dir,{executablePath:'/usr/bin/chromium',args:['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl','--disable-software-rasterizer'],viewport:{width:390,height:844},hasTouch:true});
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
  if(v==='91')localStorage.updateWitness='V91';
  const assets=(await(await caches.open('way-run-'+v)).keys()).map(q=>q.url);
  return [document.querySelector('#buildLabel').textContent,await caches.keys(),assets.length,localStorage.updateWitness,assets.filter(k=>/attraction2.*(89|90|92)\.bin/.test(k))];
 },version);
 console.log(data);
 if(version==='92'){assert.equal(data[4].length,9);if(process.argv[4])assert.equal(data[3],'V91')}
 if(version==='92'){
   const base='https://madec01.github.io/Way/';
   const track=base+'tracks/attraction2/music.mp3';
   await p.goto(base+'?launch=start#attraction2');
   await p.waitForSelector('#start:enabled',{timeout:95000});
   await p.tap('#start');await p.waitForSelector('#pause',{timeout:95000});
   await p.waitForFunction(()=>parseFloat(document.getElementById('fill').style.width)>.4,null,{timeout:95000});
   await p.waitForFunction(async url=>!!(await caches.match(url)),track,{timeout:95000});
   await b.setOffline(true);
   await p.goto(base+'?launch=offline#attraction2',{waitUntil:'domcontentloaded'});
   await p.waitForSelector('#start:enabled',{timeout:95000});
   await p.tap('#start');await p.waitForSelector('#pause',{timeout:95000});
   await p.waitForFunction(()=>parseFloat(document.getElementById('fill').style.width)>.4,null,{timeout:95000});
   console.log('Reprise hors ligne',p.url(),await p.evaluate(()=>document.getElementById('fill').style.width));
   await p.screenshot({path:dir+'-offline.jpg'});
 }
 }finally{await b.close()}
})()
