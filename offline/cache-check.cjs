// Run from repository root with Chromium and Playwright installed.
const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http');
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),hash=b=>crypto.createHash('sha256').update(b).digest('base64');
const worker=fs.readFileSync('sw.js','utf8');
const number=Number(worker.match(/way-run-(\d+)/)[1]);
const oldFiles=new Map(['sw.js','index.html','release.js','guide.css','app-actions.js','ident.js'].map(f=>[f,execFileSync('git',['show','33b8d6e:'+f])]));
let stage=0,downloads=[],bytes=0;
const release=fs.readFileSync('release.js','utf8');
const next=release.replace('V'+number,'V'+(number+1));
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),name=url.pathname.slice(1)||'index.html';
 if(name.includes('..')||!fs.existsSync(name)){res.writeHead(404);res.end();return}
 let data=stage===0&&oldFiles.has(name)?oldFiles.get(name):fs.readFileSync(name);
 if(stage>=2){
   if(name==='sw.js')data=worker.replace('way-run-'+number,'way-run-'+(number+1)).replace(hash(release),hash(next));
   if(name==='release.js')data=stage===2?'broken':next;
 }
 res.setHeader('content-type',({js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',mp3:'audio/mpeg'})[name.split('.').pop()]||'application/octet-stream');
 if(url.searchParams.has('rift')){downloads.push(name);bytes+=data.length}
 res.end(data);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>sessionStorage.riftIdent='1');
 const url='http://127.0.0.1:'+server.address().port+'/';
 const home=async v=>{
   await p.waitForFunction(v=>document.querySelector('#buildLabel')?.textContent.endsWith('V'+v)&&!document.querySelector('#bootUpdate').open,v);
   assert.ok(await p.evaluate(()=>!!navigator.serviceWorker.controller));
 };
 const extra='tracks/attraction2/music.mp3';
 await p.goto(url);await home(95);
 await p.evaluate(async f=>{localStorage.testRecord='567'; await (await fetch(f)).arrayBuffer()},extra);
 await p.waitForFunction(async f=>!!await caches.match(f),extra);
 stage=1;await p.reload();await home(number);
 console.log('Migration',downloads,bytes);
 assert.deepEqual(downloads.sort(),['app-actions.js','guide.css','ident.js','index.html','release.js']);
 await p.waitForSelector('#headphones[open]');
 if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE});
 await p.tap('#headphones');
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
