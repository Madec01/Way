// Chromium / Playwright. No seek, replacement clock, injected notes or encoded frames.
// bench119.cjs http://localhost:4798/ /tmp/report [lite,standard]
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const [base,out,profiles='lite,standard']=process.argv.slice(2);
const marks=[32.71,42.7,65.08,75.85,97.47,108.21,119.04,129.82,140.43,145.45,162.14,172.97,189.13,198.03];
const round=x=>Math.round(x*100)/100;
function stats(rows){
 const times=rows.map(r=>r.dt).sort((a,b)=>a-b);
 const q=p=>round(times[Math.ceil(times.length*p)-1]);
 const max=k=>Math.max(...rows.map(r=>r[k]));
 const mean=k=>round(rows.reduce((sum,r)=>sum+r[k],0)/rows.length);
 return {frames:rows.length,withNotes:rows.filter(r=>r.orbs>0).length,
  median:q(.5),p95:q(.95),p99:q(.99),worst:q(1),worstAt:rows.find(r=>r.dt===max('dt'))?.t,
  callsMean:mean('calls'),callsMax:max('calls'),trianglesMean:mean('triangles'),
  trianglesMax:max('triangles'),heapMB:max('heap'),fps:round(1000/mean('dt'))};
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:!process.env.DISPLAY,args:['--enable-precise-memory-info',...process.env.DISPLAY?['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']]});
 try{for(const profile of profiles.split(',')){
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:480,height:270},isMobile:true,hasTouch:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(/Shader Error|INVALID_|RIFT •|GL_INVALID|GL_FRAMEBUFFER/.test(m.text()))errors.push(m.text())});
 await p.addInitScript(choice=>{
   sessionStorage.riftIdent='1';localStorage.riftPiano='off';localStorage.riftCamera26='stable';localStorage.riftGlow100=85;localStorage.riftGraphics=choice;
   const bench=window.bench119={calls:0,triangles:0,rows:[]};
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
     const proto=WebGL2RenderingContext.prototype,fn=proto[name];
     proto[name]=function(...args){
       if(this.canvas.id==='calderaScene'){
         bench.calls++;
         if(args[0]===4)bench.triangles+=args[name.includes('Elements')?1:2]/3*(name.endsWith('Instanced')?args.at(-1):1);
       }
       return Reflect.apply(fn,this,args);
     };
   }
   bench.record=(t,orbs)=>{
     const now=performance.now();
     if(bench.at!==undefined)bench.rows.push({t,dt:now-bench.at,orbs,calls:bench.calls,triangles:bench.triangles,heap:performance.memory?.usedJSHeapSize/1048576||0});
     else bench.first=now;
     bench.at=now;
     bench.calls=bench.triangles=0;
   };
 },profile);
 await p.route('**/rift.js',async route=>{
   const r=await route.fetch(),src=await r.text();
   const marker='  render(lastDraw, session.notes, bursts, false, world.beats, world.fx, world.spectrum, world.track, stage ?? power, trails);';
   assert.ok(src.includes(marker));
   await route.fulfill({response:r,body:src.replace(marker,marker+'\nwindow.bench119.record(t,session.notes.reduce((k,n)=>k+(!n.done&&n.time-t<=(n.approach??1.65)?1:0),0));')});
 });
 const start=Date.now();
 await p.goto(base+'#myboy');
 await p.waitForSelector('#start:enabled',{timeout:150000});
 await p.evaluate(()=>{if(headphones.open)headphones.close()});
 await p.waitForTimeout(600);
 await p.tap('#start');
 await p.waitForFunction(()=>bench119.rows.length>1,null,{timeout:150000});
 console.log(profile,'start',Date.now()-start,errors);
 await p.waitForFunction(()=>bench119.rows.at(-1)?.t>=202.3||bench119.rows.at(-1)?.t>197&&performance.now()-bench119.at>4000,null,{timeout:260000,polling:1000});
 const data=await p.evaluate(()=>{
   const {rows,first}=bench119,film=document.getElementById('calderaScene'),gl=film.getContext('webgl2');
   return {build:document.getElementById('buildLabel').textContent,rows,firstFrameMs:first,
    viewport:[innerWidth,innerHeight],buffer:[film.width,film.height],glError:gl.getError(),renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
    fetches:performance.getEntriesByType('resource').filter(e=>e.name.includes('myboy')).map(e=>[new URL(e.name).pathname,e.duration,e.transferSize,e.startTime])};
 });
 const rows=data.rows.filter(r=>r.t>=0&&r.t<=202.56);
 delete data.rows;
 const report={profile,version:b.version(),...data,errors,total:stats(rows),ranges:marks.map(at=>({at,...stats(rows.filter(r=>Math.abs(r.t-at)<2))})),slowest:[...rows].sort((a,b)=>b.dt-a.dt).slice(0,8)};
 fs.writeFileSync(out+'-'+profile+'.json',JSON.stringify(report,null,2));
 fs.writeFileSync(out+'-'+profile+'-rows.json',JSON.stringify(rows));
 console.log(report.build,report.total,errors);
 await p.close();
 assert.equal(data.glError,0);assert.deepEqual(errors,[]);assert.ok(report.total.callsMax>0&&report.total.withNotes>0);
 }}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
