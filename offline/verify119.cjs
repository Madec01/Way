// node offline/verify119.cjs ../v118 /tmp/upgrade.json
// or node offline/verify119.cjs https://madec01.github.io/Way/ /tmp/live.json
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
  p.setDefaultTimeout(70000);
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
   try{await p.waitForFunction(check,version,{timeout:35000})}
   catch(e){
     const diagnosis=await p.evaluate(async()=>{
       const reg=await navigator.serviceWorker.getRegistration();
       return {build:document.querySelector('#buildLabel')?.textContent,dialog:document.querySelector('#bootUpdate')?.textContent.trim().replace(/\s+/g,' '),open:document.querySelector('#bootUpdate')?.open,installing:reg?.installing?.state,waiting:reg?.waiting?.state};
     });
     mark('Delayed start',diagnosis);
     if(!diagnosis.open&&diagnosis.build?.includes('V118')&&version==='V119'){
       mark('Second launch to check for delayed upgrade');
       // Leave the origin as when closing the last tab. Let the browser
       // finish activating an installed, waiting worker without intervention.
       await p.goto('about:blank');
       await p.waitForTimeout(1200);
       await p.goto(base+'#boss1');
     }
     await p.waitForFunction(check,version,{timeout:70000});
   }
   console.log('Controller ready',version);
   await p.waitForSelector('#start:enabled',{timeout:45000});
   await p.evaluate(()=>{if(headphones.open)headphones.close()});
   mark(await p.locator('#buildLabel').textContent());
 }
 if(!hosted){
   await p.goto(base+'#myboy');
   await ready('V118');
   // Exercise replacement of the actual previous instrument cache, not
   // just the application shell. V118 lazy-loads Ohra and its textures.
   await p.evaluate(async()=>{
    for(const name of ['models/Ohra-Lite.glb','bald-female-head.webp','long-wavy-hairstyle.webp']){
      const r=await fetch('./tracks/myboy/'+name);
      if(!r.ok)throw Error('Missing archived resource '+name);
      await r.arrayBuffer();
    }
   });
   const previous=await p.evaluate(async()=>Array.from(await (await caches.open('rift-content-v1')).keys(),req=>new URL(req.url).pathname));
   assert.ok(previous.some(x=>x.endsWith('/Ohra-Lite.glb')));
   mark('Archived cast cached',previous.filter(x=>obsolete.test(x)).length);
   await p.evaluate(key=>{localStorage.setItem(key,'87123');localStorage.riftDelay='15';localStorage.riftVisual='-10'},record);
   root=path.resolve(__dirname,'..');checking=true;
   // The old application may already have loaded all its lazy assets.
   // Observe new-version requests independently of the pre-update client.
   await p.goto(base+'#boss1');
   await p.reload();
 }else await p.goto(base+'#boss1');
 await ready('V119');
 if(!hosted){
   const saved=await p.evaluate(k=>[localStorage.getItem(k),localStorage.riftDelay,localStorage.riftVisual],record);
   assert.deepEqual(saved,['87123','15','-10']);
   mark('Upgrade, best score and calibration',saved);
   const archive=(await cache(p)).filter(s=>obsolete.test(s));
   mark('Archived cast after upgrade',archive.length);
   assert.deepEqual(archive,[]);
   await p.context().close();
   p=await device(390,844,'lite');
   await p.goto(base+'#boss1');
   await ready('V119');
 }
 async function start(){
   await p.tap('#start');mark('Offline game launch');await p.waitForSelector('#pause:visible');
   await p.waitForSelector('#calderaScene:visible');
   await p.waitForFunction(()=>document.querySelector('#calderaScene').height>400);
   await p.waitForTimeout(3000);
   await p.tap('#pause');await p.tap('#resume');await p.waitForSelector('#pause:visible');
   await p.waitForTimeout(700);
   mark('Game, pause & resume',await p.locator('#trackTitle').textContent());
 }
 await p.tap('#musics');
 const list=await p.locator('#albums b').allTextContents();
 mark('Library',list);
 await p.locator('#albums .album').filter({hasText:'My Boy'}).tap();
 await p.waitForFunction(()=>song.value==='myboy'&&!document.querySelector('#sheetPlay').disabled);
 await p.tap('#sheetPlay');
 await p.waitForSelector('#pause:visible');
 await p.waitForSelector('#calderaScene:visible');
 await p.waitForTimeout(4400);
 for(let i=0;i<16;i++){
   await p.touchscreen.tap(i%2?95:295,580);
   await p.waitForTimeout(200);
   if(Number((await p.locator('#score').textContent()).replace(/\D/g,''))>0)break;
 }
 const score=Number((await p.locator('#score').textContent()).replace(/\D/g,''));
 mark('Cold game, touch score',score);
 assert.ok(score>0);
 await p.tap('#pause');await p.tap('#exit');await p.waitForSelector('#start:enabled');
 await p.context().setOffline(true);
 await p.goto(base+'#myboy');
 await p.reload();
 await ready('V119');
 await start();
 await p.goto(base+'myboy.html?check');
 await p.waitForSelector('#play:enabled');
 const snap=await p.evaluate(()=>{
   const {draw,web}=window.check;
   const gl=web.getContext();
   const pixel=new Uint8Array(4);
   const sample=t=>{
    draw(t);
    const out=[];
    for(const x of [.1,.4,.7])for(const y of [.22,.5,.75]){
     gl.readPixels(Math.floor(x*gl.drawingBufferWidth),Math.floor(y*gl.drawingBufferHeight),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     out.push(...pixel);
    }
    return out;
   };
   const times=[10.6,32.71,75.85,109.5,145.45,162.14,179.6,198.8];
   const before=times.map(sample);
   const after=times.map(sample);
   return {maxDelta:Math.max(...before.flat().map((x,i)=>Math.abs(x-after.flat()[i]))),distinct:new Set(before.map(x=>x.join(','))).size,error:gl.getError()};
 });
 mark('Offline preview, eight seeks, repeated pixels',snap);
 assert.equal(snap.error,0);assert.ok(snap.maxDelta<=1);assert.equal(snap.distinct,8);
 await p.tap('#play');await p.waitForFunction(()=>Number(seek.value)>.25);
 await p.evaluate(()=>document.querySelector('#play').click());
 const at=await p.locator('#seek').inputValue();
 await p.waitForTimeout(350);assert.equal(await p.locator('#seek').inputValue(),at);
 await p.evaluate(()=>document.querySelector('#play').click());
 await p.waitForFunction(t=>Number(seek.value)>Number(t)+.3,at);
 mark('Preview playback pause/resume');

 report.cache=await cache(p);
 assert.deepEqual(report.cache.filter(s=>obsolete.test(s)),[]);
 await p.context().close();
 if(!hosted){
  const q=await device(640,360,'standard');
  await q.goto(base+'myboy.html?check');
  await q.waitForSelector('#play:enabled');
  await q.waitForFunction(()=>navigator.serviceWorker.controller);
  await q.waitForLoadState('networkidle');
  await q.waitForFunction(()=>document.querySelector('#film').dataset.warmed==='yes');
  await q.waitForFunction(async()=>{
    const entries=await (await caches.open('rift-content-v1')).keys();
    return entries.some(r=>new URL(r.url).pathname.endsWith('/myboy/strata119-lite.bin'));
  },null,{polling:400,timeout:35000});
  const warmed=(await cache(q)).filter(x=>x.includes('/tracks/myboy/'));
  mark('Cold preview cached assets',warmed);
  assert.ok(warmed.some(x=>x.endsWith('/music.mp3')));
  await q.context().setOffline(true);
  await q.reload();
  await q.waitForSelector('#play:enabled');
  await q.evaluate(()=>check.draw(162.6));
  mark('Cold preview, standard, direct offline reload');
  const lifecycle=await q.evaluate(async()=>{
    const {makeWorld}=await import('./myboy-world.js');
    const canvas=document.createElement('canvas');
    const world=await makeWorld(canvas,true);
    world.web.setSize(256,144,false);
    for(const t of [5,42,76,108,145,162,200])world.paint(t,'off',.75,16/9);
    const before={...world.web.info.memory};
    world.releaseBuffers();
    world.releaseBuffers();
    return {before,after:{...world.web.info.memory},children:world.scene.children.length};
  });
  mark('Unload called twice',lifecycle);
  assert.ok(lifecycle.before.geometries>0);
  assert.equal(lifecycle.children,0);
  assert.equal(lifecycle.after.geometries,0);
  await q.context().close();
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
