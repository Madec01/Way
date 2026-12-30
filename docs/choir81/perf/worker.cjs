const run=require('./common.cjs'),fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto');
const [dir,file]=process.argv.slice(2);
const version=fs.readFileSync(dir+'/release.js','utf8').match(/V\d+/)[0],cache='way-run-'+version.slice(1);
const result=[];
async function exercise(update){
 await run(async(ctx,origin,swap,errors)=>{
 ctx.setDefaultTimeout(100000);let p=await ctx.newPage();
 const installed=async p=>{
   await p.goto(origin+'install.html');await p.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready});
   await p.waitForFunction(()=>navigator.serviceWorker.controller);
   return p.evaluate(()=>caches.keys());
 }
 let initial=await installed(p);
 assert.deepEqual(initial,[update?'way-run-80':cache]);
 const key='way.rift.v69.finalbattle.normal.quad';
 await p.evaluate(key=>{
   localStorage.setItem(key,'123456');
   localStorage.setItem('rift.sacredLight','40');localStorage.setItem('riftCamera26','stable');localStorage.setItem('riftGraphics','lite');
 },key);
 let waiting;
 if(update){
   swap(dir);
   await p.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()});
   await p.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting);
   waiting=await p.evaluate(()=>caches.keys());assert.ok(waiting.includes(cache));assert.ok(waiting.includes('way-run-80'));
   await p.close();p=await ctx.newPage();for(let i=0;i<100;i++){const keys=await ctx.serviceWorkers().at(-1).evaluate(()=>caches.keys()).catch(()=>[]);if(keys.length===1&&keys[0]===cache)break;await new Promise(r=>setTimeout(r,500))}
 }
 const current=await installed(p);assert.deepEqual(current,[cache]);
 assert.equal(await p.evaluate(()=>new Promise(resolve=>{navigator.serviceWorker.addEventListener('message',e=>{if(e.data.type==='RIFT_VERSION')resolve(e.data.version)});navigator.serviceWorker.controller.postMessage('RIFT_VERSION')})), 'way-run-'+version.slice(1));
 const files=await p.evaluate(async key=>{
   const cache=await caches.open(key),list=[];
   for(const req of await cache.keys()){
     const response=await cache.match(req);
     const arr=new Uint8Array(await crypto.subtle.digest('SHA-256',await response.arrayBuffer()));
     list.push([new URL(req.url).pathname.slice(1)||'index.html',Array.from(arr,b=>b.toString(16).padStart(2,'0')).join('')]);
   }
   return list;
 },cache);
 for(const [path,sum] of files)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(dir+'/'+path)).digest('hex'),sum,path);
 const read=async p=>{
   await p.goto(origin+'#finalbattle');
   await p.waitForFunction(()=>document.querySelector('#start:enabled')&&document.querySelector('#song').value==='finalbattle');
   return p.evaluate(async()=>({version:(await import('./release.js')).release,score:document.querySelector('#best').textContent.replace(/\D/g,''),light:document.querySelector('#sacredLight').value,cam:document.querySelector('#autoMotion').value}));
 };
 const online=await read(p);
 await p.waitForFunction(async()=>!!(await caches.match("tracks/finalbattle/music.mp3")));
 assert.deepEqual(online,{version,score:'123456',light:'40',cam:'stable'});
 await p.close();await ctx.setOffline(true);
 p=await ctx.newPage();const offline=await read(p);assert.deepEqual(online,offline);
 await p.evaluate(()=>document.querySelector('#start').click());await p.waitForSelector('#pause');await p.waitForFunction(()=>parseFloat(document.querySelector('#fill').style.width)>0,null,{timeout:85000});
 const playing=await p.evaluate(()=>document.querySelector('#fill').style.width);assert.ok(parseFloat(playing)>0);
 result.push({update,initial,waiting,current,sanctuary:files.filter(([p])=>p.includes('solar')||p.includes('sanctuary')),filesChecked:files.length,online,offline,playing,errors});
 console.log(result.at(-1));fs.writeFileSync(file,JSON.stringify(result,null,2));
 },update?process.argv[4]:dir,false,true);
}
(async()=>{await Promise.all([exercise(true),exercise(false)])})()
