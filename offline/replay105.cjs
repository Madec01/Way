const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({headless:false,executablePath:'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});
 try{
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:480,height:270}});
 p.on('pageerror',console.error);
 let rows=[];
 for(const lite of [true,false]){
 for(const port of lite?[4805,4798]:[4798,4805]){
 await p.goto('http://localhost:'+port+'/myboy.html?check'+(lite?'&lite':''));
 await p.waitForFunction(()=>window.check);
 const result=await p.evaluate(async()=>{
  const {web,draw}=check,gl=web.getContext();
  const data=new Uint8Array(gl.drawingBufferHeight*gl.drawingBufferWidth*4);
  async function frame(t){
   const start=performance.now();
   draw(t);
   gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,data);
   const elapsed=performance.now()-start;
   const hash=await crypto.subtle.digest('SHA-256',data);
   return [t,elapsed,web.info.render.triangles,web.info.render.calls,Array.from(new Uint8Array(hash)).map(n=>n.toString(16).padStart(2,'0')).join('')];
  }
  await frame(162.14);
  const out=[];
  for(const t of [0,32.71,75.85,108.21,139.22,162.14,165.5,198.8,0,165.5,139.22,108.21,75.85,32.71])out.push(await frame(t));
  return out;
 });
 rows.push({lite,port,result});
 console.log(lite,port,result.every(r=>result.find(x=>r[0]===x[0])[4]===r[4]));
 fs.writeFileSync('docs/myboy/v105/replay.json',JSON.stringify(rows))
 }
 }
 }finally{await b.close()}
})()
