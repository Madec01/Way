// node offline/verify123.cjs /tmp/base122 /tmp/upgrade.json
// or node offline/verify123.cjs https://madec01.github.io/Way/ /tmp/live.json
// A transient same-origin HTTP server swaps between two actual checkout trees.
// No service-worker interception, manual cache deletion or forced skipWaiting.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const [source,output]=process.argv.slice(2);
const hosted=/^https?:/.test(source);
const obsolete=/\/(?:models\/(?:Ohra|Roux|Cendre)|(?:acting105|hands105|dance113|diction107|route105|singers112|crossing116)\.js|divas100|long-[\w-]+hairstyle|bald-female-head|african-woman-head|east-asian-woman-head)/i;
const server=http.createServer((req,res)=>{
 const f=decodeURIComponent(new URL(req.url,'http://localhost/').pathname);
 const file=path.resolve(root,'.'+(f==='/'?'/index.html':f));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
  res.writeHead(404);res.end();return;
 }
 const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webm':'video/webm','.woff2':'font/woff2'}[path.extname(file)]||'application/octet-stream';
 res.writeHead(200,{'Content-Length':fs.statSync(file).size,'Cache-Control':'no-cache','Content-Type':mime});
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});
let root=path.resolve(source);
const record='way.rift.v101.myboy.normal.quad';
const report={errors:[],requests:[],failed:[],cache:[],checks:[]};
const mark=(...items)=>{report.checks.push(items);console.log(...items)};
(async()=>{
 if(!hosted)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=hosted?source:'http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:!process.env.DISPLAY,args:process.env.DISPLAY?['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']});
 try{
 report.chromium=browser.version();
 let checking=hosted;
 async function device(width,height,profile){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(120000);
  p.context().on('request',r=>{if(checking)report.requests.push(new URL(r.url()).pathname)});
  p.on('requestfailed',r=>{
    const url=new URL(r.url()).pathname;
    if(checking&&/myboy|119\./.test(url)&&r.failure()?.errorText!=='net::ERR_ABORTED')
      report.failed.push([url,r.failure()?.errorText]);
  });
  p.on('response',r=>{
    const url=new URL(r.url()).pathname;
    if(checking&&/myboy|119\./.test(url)&&r.status()>=400)report.failed.push([url,r.status()]);
  });
  p.on('pageerror',e=>{console.warn(String(e));report.errors.push(String(e))});
  p.on('console',m=>{if(/Caldeira 3D indisponible|Shader Error|INVALID_|RIFT •|GL_INVALID|GL_FRAMEBUFFER/.test(m.text()))report.errors.push(m.text())});
  await p.addInitScript(choice=>{if(location.protocol==='about:')return;sessionStorage.riftIdent='1';localStorage.riftGraphics=choice;localStorage.riftPiano='off'},profile);
  return p;
 }
 let p=await device(390,844,'lite');
 const cache=async page=>page.evaluate(async()=>Array.from(await (await caches.open('rift-content-v1')).keys(),req=>new URL(req.url).pathname));
 async function ready(version){
   const check=v=>navigator.serviceWorker.controller&&!document.querySelector('#bootUpdate')?.open&&document.querySelector('#buildLabel')?.textContent.includes(v);
   try{await p.waitForFunction(check,version,{timeout:65000})}
   catch(e){
     const diagnosis=await p.evaluate(async()=>{
       const reg=await navigator.serviceWorker.getRegistration();
       return {build:document.querySelector('#buildLabel')?.textContent,dialog:document.querySelector('#bootUpdate')?.textContent.trim().replace(/\s+/g,' '),open:document.querySelector('#bootUpdate')?.open,installing:reg?.installing?.state,waiting:reg?.waiting?.state};
     });
     mark('Delayed start',diagnosis);
     if(!diagnosis.open&&diagnosis.build?.includes('V122')&&version==='V123'){
       mark('Second launch to check for delayed upgrade');
       // Leave the origin as when closing the last tab. Let the browser
       // finish activating an installed, waiting worker without intervention.
       await p.goto('about:blank');
       await p.waitForTimeout(1200);
       await p.goto(base+'#myboy');
     }
     await p.waitForFunction(check,version,{timeout:120000});
   }
   console.log('Controller ready',version);
   await p.waitForSelector('#start:enabled',{timeout:45000});
   await p.evaluate(()=>{if(headphones.open)headphones.close()});
   mark(await p.locator('#buildLabel').textContent());
 }
 if(!hosted){
   await p.goto(base+'#myboy');
   await ready('V122');
   await p.evaluate(key=>{localStorage.setItem(key,'87123');localStorage.riftDelay='15';localStorage.riftVisual='-10'},record);
   root=path.resolve(__dirname,'..');checking=true;
   // The old application may already have loaded all its lazy assets.
   // Observe new-version requests independently of the pre-update client.
   await p.goto(base+'#myboy');
   await p.reload();
 }else await p.goto(base+'#myboy');
 await ready('V123');
 if(!hosted){
   const saved=await p.evaluate(k=>[localStorage.getItem(k),localStorage.riftDelay,localStorage.riftVisual],record);
   assert.deepEqual(saved,['87123','15','-10']);
   mark('Upgrade, best score and calibration',saved);
   const archive=(await cache(p)).filter(s=>obsolete.test(s));
   mark('Archived cast after upgrade',archive.length);
   assert.deepEqual(archive,[]);
   await p.context().close();
   p=await device(390,844,'lite');
   await p.goto(base+'#myboy');
   await ready('V123');
 }

 await p.tap('#config');
 assert.equal(await p.getAttribute('#originalChoice','aria-pressed'),'true');
 await p.tap('#evolutionChoice');
 await p.tap('#sheetPlay');
 await p.waitForSelector('#pause:visible');
 await p.waitForTimeout(3300);
 await p.tap('#pause');
 assert.match(await p.textContent('#title'),/Evolution/);
 await p.tap('#resume');await p.waitForTimeout(1000);
 await p.tap('#pause');await p.tap('#exit');
 await p.waitForSelector('#start:enabled');
 mark('Evolution · pause et reprise');
 await p.tap('#config');await p.tap('#originalChoice');
 await p.tap('#trackSheet [data-close]');
 assert.match(await p.textContent('#config'),/Original/);
 await p.waitForFunction(async()=>{
   const entries=await (await caches.open('rift-content-v1')).keys();
   const files=entries.map(e=>new URL(e.url).pathname);
   return ['music.mp3','sync.json','phoenix123-lite.bin','vault123-lite.bin','mantle123-lite.bin'].every(
     name=>files.some(p=>p.endsWith('/myboy/'+name)));
 });
 await p.context().setOffline(true);
 await p.reload();
 await ready('V123');
 await p.tap('#config');await p.tap('#evolutionChoice');
 await p.tap('#tryEvolution');await p.waitForSelector('#exercise:visible');
 assert.equal(await p.locator('#gestureName option').count(),12);
 await p.tap('#attempt');await p.tap('[aria-label=Quitter]');
 await p.tap('#sheetPlay');
 await p.waitForSelector('#pause:visible');
 await p.waitForTimeout(2000);
 await p.tap('#pause');
 assert.match(await p.textContent('#title'),/Evolution/);
 mark('Offline · 12 exercices + partie My Boy');
 if(hosted){
   await p.context().setOffline(false);
   await p.goto('about:blank');
   await p.goto(base+'#myboy');
   await ready('V123');

   assert.equal(await p.inputValue('#song'),'myboy');
   await p.tap('#config');
   await p.tap('#evolutionChoice');await p.tap('#sheetPlay');
   await p.waitForSelector('#pause:visible');await p.waitForTimeout(5400);
   assert.ok(await p.isVisible('#calderaScene'));
   await p.screenshot({path:output+'.png'});
   mark('Deep link',base+'#myboy');
 }
 report.requests=[...new Set(report.requests)].sort();
 assert.deepEqual(report.requests.filter(x=>obsolete.test(x)),[]);
 assert.deepEqual(report.errors,[]);
 assert.deepEqual(report.failed,[]);
 mark('No retired assets requested, no script/shader errors');
 }finally{
  await browser.close();
  fs.writeFileSync(output,JSON.stringify(report,null,2));
 }
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
