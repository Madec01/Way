// MESA with Xvfb, or headless SwiftShader. Measures synchronized rendering, not Android.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:!process.env.DISPLAY,args:process.env.DISPLAY?['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']});
 try{
 for(const lite of [true,false]){
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:640,height:360}});
 p.on('pageerror',console.error);
 await p.goto((process.argv[2]||'http://localhost:4798/')+'myboy.html?check'+(lite?'&lite':''));
 await p.waitForFunction(()=>window.check,null,{timeout:60000});
 const cdp=await p.context().newCDPSession(p);
 console.log('Lite',lite,await p.evaluate(()=>{
 const gl=check.web.getContext();
 return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),performance.now(),performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.glb')).map(r=>[r.duration,r.decodedBodySize])];
 }));
 for(const t of [32.71,75.85,108.21,162.14]){
 const row=await p.evaluate(t=>{
 const {draw,web}=check,gl=web.getContext(),pixel=new Uint8Array(4),times=[];
 for(let i=-5;i<30;i++){
 const before=performance.now();
 draw(t+i/30);
 gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 if(i>=0)times.push(performance.now()-before);
 }
 times.sort((a,b)=>a-b);
 return {t,median:times[15],p95:times[28],triangles:web.info.render.triangles,calls:web.info.render.calls,...web.info.memory};
 },t);
 await cdp.send('HeapProfiler.collectGarbage');
 const {usedSize,backingStorageSize}=await cdp.send('Runtime.getHeapUsage');
 console.log(JSON.stringify({...row,usedSize,backingStorageSize}));
 }
 await p.close();
 }
 }finally{await b.close()}
})()
