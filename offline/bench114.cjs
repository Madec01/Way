// MESA with Xvfb, or headless SwiftShader. Measures synchronized rendering, not Android.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:!process.env.DISPLAY,args:process.env.DISPLAY?['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']});
 try{
  for(const name of ['myboy','factory-check']){
   for(const profile of ['lite','standard','ultra','auto']){
    const p=await b.newPage({serviceWorkers:'block',viewport:{width:480,height:270}});
    const errors=[];
    p.on('pageerror',err=>errors.push(String(err)));
    p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())});
    await p.addInitScript(choice=>{localStorage.riftGraphics=choice},profile);
    await p.goto((process.argv[2]||'http://localhost:4798/')+name+'.html?check'+(['lite','standard'].includes(profile)?'&lite':''));
    await p.waitForFunction(()=>window.check||window.world,null,{timeout:90000});
    const result=await p.evaluate(start=>{
     const {web}=window.check||window.world,draw=window.check?.draw||window.draw;
     const gl=web.getContext(),pixel=new Uint8Array(4),times=[];
     web.setSize(480,270,false);
     for(let i=-5;i<12;i++){
      const before=performance.now();
      draw(start+i/60);
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      if(i>=0)times.push(performance.now()-before);
     }
     times.sort((a,b)=>a-b);
     const {calls,triangles}=web.info.render;
     return {median:Math.round((times[5]+times[6])*5)/10,calls,triangles,error:gl.getError()};
    },name==='myboy'?198:171.32);
    console.log(name,profile,result);
    if(errors.length||result.error)throw Error(errors.join('\n')||result.error);
    await p.close();
   }
  }
 }finally{await b.close()}
})()
