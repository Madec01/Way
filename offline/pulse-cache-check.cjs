// Run from the repository root. Exercise the exact optional cache and streaming
// code with a tiny shell so any MP3 request is observable independently.
const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const file='assets/entrance/first-pulse.mp3',motion='assets/entrance/first-pulse-motion.json';
const audio=fs.readFileSync(file),track=fs.readFileSync(motion);
const digest=b=>crypto.createHash('sha256').update(b).digest('base64');
const hashes={[file]:digest(audio),[motion]:digest(track)};
const worker=fs.readFileSync('sw.js','utf8').replace(/const files = \[[^]*?\/\/ END GENERATED/,'const files=[];const hashes='+JSON.stringify(hashes)+';');
let downloads=0,mode='ok',finish;
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice('/Way/'.length);
 if(name==='sw.js'||name==='pulse-cache.js'){
   res.setHeader('content-type','text/javascript');
   return res.end(name==='sw.js'?worker:fs.readFileSync(name));
 }
 if(name===file||name===motion){
   if(mode==='missing'){res.writeHead(404);res.end();return}
   res.setHeader('content-type',name===file?'audio/mpeg':'application/json');
   if(mode==='fragment'){res.writeHead(206);res.end(audio.subarray(0,512));return}
   if(mode==='corrupt')return res.end('invalid');
   if(name===motion)return res.end(track);
   downloads++;
   res.setHeader('content-length',audio.length);
   res.write(audio.subarray(0,180000));
   finish=()=>res.end(audio.subarray(180000));
   return;
 }
 res.setHeader('content-type','text/html');
 res.end('<audio id="song"></audio><script src="pulse-cache.js"></script>');
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(10000);
 await p.goto('http://127.0.0.1:'+server.address().port+'/Way/');
 const launch=async()=>p.evaluate(async file=>{
   song.src=await firstPulseAsset(file);await song.play();
 },file);
 await launch();
 await p.waitForFunction(()=>song.currentTime>.14);
 assert.equal(downloads,1);
 console.log('Progressive play before EOF',await p.evaluate(()=>song.currentTime));
 finish();
 await p.waitForFunction(()=>Number.isFinite(song.duration)&&song.duration>359);
 console.log('Stream duration',await p.evaluate(()=>song.duration));
 await p.evaluate(async file=>{song.currentTime=340;await firstPulseAsset(file)},motion);
 await p.waitForFunction(()=>song.currentTime>340.1);
 await p.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready});
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.context().setOffline(true);
 await p.evaluate(async file=>{song.pause();song.src=await firstPulseAsset(file)},file);
 // Use a clean JS environment: prove the player can start with just the SW.
 const offline=await p.context().newPage();
 await offline.route('**/offline.html',r=>r.fulfill({contentType:'text/html',body:'<audio id="song"></audio>'}));
 await offline.goto('http://127.0.0.1:'+server.address().port+'/Way/offline.html');
 await offline.addScriptTag({content:fs.readFileSync('pulse-cache.js','utf8')});
 await offline.evaluate(async file=>{song.src=await firstPulseAsset(file);await song.play();song.currentTime=270},file);
 await offline.waitForFunction(()=>song.currentTime>270.1,null,{timeout:6000});
 const range=async value=>offline.evaluate(async({file,value})=>{
   const r=await fetch(file,{headers:{Range:'bytes='+value}});
   return [r.status,r.headers.get('Content-Range'),Array.from(new Uint8Array(await r.arrayBuffer()))]
 },{file,value});
 assert.deepEqual(await range('700-723'),[206,'bytes 700-723/'+audio.length,[...audio.subarray(700,724)]]);
 assert.deepEqual(await range('-16'),[206,'bytes '+(audio.length-16)+'-'+(audio.length-1)+'/'+audio.length,[...audio.subarray(-16)]]);
 assert.deepEqual(await range('999999999-'),[416,'bytes */'+audio.length,[]]);
 assert.equal(await offline.evaluate(async f=>(await (await fetch(f)).json()).frames.length,motion),7197);
 assert.equal(downloads,1);
 console.log('Offline playback, seek, range, suffix, HTTP 416, motion JSON OK');
 await offline.close();await p.context().setOffline(false);
 await p.evaluate(async()=>{song.pause();await caches.delete('rift-content-v1')});
 for(mode of ['missing','fragment','corrupt']){
   await p.reload();
   await p.evaluate(async files=>{for(const f of files){await fetch(f).then(r=>r.arrayBuffer());await firstPulseAsset(f).catch(()=>{})}},[file,motion]);
   assert.equal(await p.evaluate(async()=> (await (await caches.open('rift-content-v1')).keys()).length),0);
 }
 assert.deepEqual(errors,[]);console.log('Absent, partial and corrupt assets never cached');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
