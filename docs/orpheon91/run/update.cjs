// Local end-to-end migration using the real game and a simulated next build.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let build=90,fail=false;
const server=http.createServer((req,res)=>{
  const name=(build===90?'../ref90/':'')+(new URL(req.url,'http://localhost').pathname.slice(1)||'index.html');
  if(req.url.includes('..')||!fs.existsSync(name)||fail&&name==='tracks/boss1/pont91.bin'){res.writeHead(404);res.end();return}
  res.setHeader('content-type',({js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',mp3:'audio/mpeg'})[path.extname(name).slice(1)]||'application/octet-stream');
  if(name==='sw.js'||name==='release.js')res.end(fs.readFileSync(name,'utf8').replace(/way-run-[0-9]+/,'way-run-'+build).replace(/'V[0-9]+'/,"'V"+build+"'"));
  else setTimeout(()=>fs.createReadStream(name).pipe(res),35);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
 const errors=[],steps=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.text().startsWith('stage ')){steps.push(m.text());console.log(m.text())}});
 await p.addInitScript(()=>{
   sessionStorage.riftIdent='1';
   let previous='';
   new MutationObserver(()=>{
     const value=document.querySelector('#bootStatus')?.textContent;
     if(value&&value!==previous){previous=value;console.log('stage '+value)}
   }).observe(document,{subtree:true,childList:true});
 });
 const url='http://127.0.0.1:'+server.address().port+'/';
 const home=async v=>{
   await p.waitForFunction(v=>document.querySelector('#buildLabel')?.textContent.includes(v)&&!document.querySelector('#bootUpdate').open,v);
   assert.equal(await p.evaluate(()=>navigator.serviceWorker.controller!==null),true);
   console.log(v,await p.evaluate(()=>caches.keys()));
 };
 await p.goto(url);
 await home('V90');
 await p.evaluate(()=>localStorage.testRecord='567');
 build=91;
 await p.reload();
 await p.waitForSelector('#bootUpdate progress[value]');
 if(process.env.CAPTURE)await p.screenshot({path:'/tmp/loading87.png'});
 await home('V91');
 assert.ok(steps.some(x=>x.includes('Téléchargement')));
 assert.ok(steps.some(x=>x.includes('Installation')));
 build=92;fail=true;
 await p.reload();
 await p.waitForFunction(()=>document.querySelector('#bootStatus').textContent.includes('indisponible'));
 await home('V91');
 await p.context().setOffline(true);
 await p.reload();await home('V91');
 assert.equal(await p.evaluate(()=>localStorage.testRecord),'567');
 assert.deepEqual(errors,[]);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
