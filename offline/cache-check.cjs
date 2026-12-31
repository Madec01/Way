// Run from repository root with Chromium and Playwright installed.
const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http');
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),hash=b=>crypto.createHash('sha256').update(b).digest('base64');
const worker=fs.readFileSync('sw.js','utf8');
const number=Number(worker.match(/way-run-(\d+)/)[1]);
const oldWorker=execFileSync('git',['show','40dc35e:sw.js'],{encoding:'utf8'});
const registry=src=>JSON.parse(src.split('const hashes=')[1].split(';\n// END GENERATED')[0]);
const previous=registry(oldWorker),current=registry(worker);
const required=require('node:vm').runInNewContext(worker.split('// BEGIN GENERATED')[0]+'files');
const changed=Array.from(required).filter(name=>previous[name]!==current[name]).sort();
const oldFiles=new Map([['sw.js',oldWorker]]);
for(const name of changed)if(previous[name])oldFiles.set(name,execFileSync('git',['show','40dc35e:'+name],{maxBuffer:32*1024*1024}));
const snapshot=new Map(changed.map(n=>[n,fs.readFileSync(n)]));snapshot.set('sw.js',worker);
let stage=0,downloads=[],bytes=0;
const release=fs.readFileSync('release.js','utf8');
const next=release.replace('V'+number,'V'+(number+1));
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),name=url.pathname.slice(1)||'index.html';
 if(name.includes('..')||!fs.existsSync(name)){res.writeHead(404);res.end();return}
 let data=stage===0&&oldFiles.has(name)?oldFiles.get(name):snapshot.get(name)??fs.readFileSync(name);
 if(stage>=2){
   if(name==='sw.js')data=worker.replace('way-run-'+number,'way-run-'+(number+1)).replace(hash(release),hash(next));
   if(name==='release.js')data=stage===2?'broken':next;
 }
 res.setHeader('content-type',({js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',mp3:'audio/mpeg'})[name.split('.').pop()]||'application/octet-stream');
 if(url.searchParams.has('rift')&&!url.searchParams.has('stream')){downloads.push(name);bytes+=data.length}
 res.end(data);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
 const errors=[];p.setDefaultTimeout(60000);
 p.on('console',m=>{if(m.text().startsWith('boot '))console.log(m.text())});
 await p.addInitScript(()=>{let prev;new MutationObserver(()=>{const v=document.querySelector('#bootStatus')?.textContent;if(v!==prev)console.log('boot '+(prev=v))}).observe(document,{childList:true,subtree:true})});
 p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>{sessionStorage.riftIdent='1'});
 const url='http://127.0.0.1:'+server.address().port+'/';
 // The previous build abandons its automatic check after eight seconds
 // on a busy renderer. Retry that cold check without faking a ready signal.
 const home=async v=>{
   if(v>96){
     const result=await p.waitForFunction(v=>document.querySelector('#buildLabel')?.textContent.endsWith('V'+v)?'current':document.querySelector('#bootStatus')?.textContent.includes('Connexion trop lente')?'slow':false,v);
     if(await result.jsonValue()==='slow'){
       await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
       await p.reload();
     }
   }
   await p.waitForFunction(v=>document.querySelector('#buildLabel')?.textContent.endsWith('V'+v)&&!document.querySelector('#bootUpdate').open,v);
   assert.ok(await p.evaluate(()=>!!navigator.serviceWorker.controller));
 };
 const extra='tracks/attraction2/music.mp3';
 await p.goto(url);await home(96);
 await p.evaluate(async f=>{localStorage.testRecord='567'; await (await fetch(f)).arrayBuffer()},extra);
 await p.waitForFunction(async f=>!!await caches.match(f,{ignoreSearch:true}),extra);
 downloads=[];bytes=0;stage=1;await p.reload();await home(number);
 console.log('Migration',downloads,bytes);
 assert.deepEqual(downloads.sort(),changed);
 await p.waitForSelector('#headphones[open]');
 if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE});
 await p.tap('#headphones');
 await p.waitForFunction(async()=>!!await caches.match('assets/entrance/first-pulse.mp3',{ignoreSearch:true}));
 downloads=[];stage=2;await p.reload();
 await p.waitForFunction(()=>document.querySelector('#bootStatus').textContent.includes('indisponible'));
 await home(number);assert.deepEqual(downloads,['release.js']);
 console.log('Bad response rejected');
 downloads=[];stage=3;await p.reload();await home(number+1);
 assert.deepEqual(downloads,['release.js']);console.log('Next patch',downloads);
 await p.context().setOffline(true);await p.reload();await home(number+1);
 assert.equal(await p.evaluate(async f=>(await (await fetch(f)).arrayBuffer()).byteLength,extra),fs.statSync(extra).size);
 assert.equal(await p.evaluate(()=>localStorage.testRecord),'567');
 assert.deepEqual(errors,[]);console.log('Offline song and save OK');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
