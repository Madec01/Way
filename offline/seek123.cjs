const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:false,args:['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});
 try{
  const p=await b.newPage({serviceWorkers:'block',viewport:{width:640,height:360},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(160000);
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>{sessionStorage.riftIdent='1';localStorage.riftGraphics='lite';localStorage.riftPiano='off';localStorage.riftCamera26='stable'});
  for(const [url,control,canvas] of [['#myboy','scrub','monitor'],['myboy.html?lite','seek','film']]){
    await p.goto(process.argv[2]+url);
    if(url[0]==='#'){
      await p.waitForSelector('#start:enabled');
      await p.evaluate(()=>{if(headphones.open)headphones.close();document.getElementById('openStudio').click()});
      await p.waitForSelector('#studio[open]');
      await p.waitForFunction(()=>Number(document.querySelector('#scrub').max)>190);
    }else await p.waitForSelector('#play:enabled');
    await p.waitForTimeout(1400);
    const data=await p.evaluate(([id,canvas])=>{
      const bar=document.getElementById(id),c=document.getElementById(canvas);
      return [75.85,108.21,162.14,183.75,75.85].map(t=>{
        bar.value=t;
        bar.dispatchEvent(new Event('input'));
        bar.dispatchEvent(new Event('change'));
        return c.toDataURL('image/jpeg',.91);
      });
    },[control,canvas]);
    console.log(url,data.map(x=>x.length));
    for(let i=0;i<5;i++)fs.writeFileSync(process.argv[3]+'/'+canvas+i+'.jpg',Buffer.from(data[i].split(',')[1],'base64'));
    assert.equal(new Set(data.slice(0,4)).size,4);
    // Compare decoded pixels, allowing JPEG/SIMD rounding at the same pose.
    const delta=await p.evaluate(async pair=>{
      const [a,b]=await Promise.all(pair.map(async src=>{
        const i=new Image();i.src=src;await i.decode();
        const c=document.createElement('canvas');c.width=i.width;c.height=i.height;
        const ctx=c.getContext('2d');ctx.drawImage(i,0,0);return ctx.getImageData(0,0,c.width,c.height).data;
      }));
      return Math.sqrt(a.reduce((sum,n,k)=>sum+(n-b[k])**2,0)/a.length)/255;
    },[data[0],data[4]]);
    console.log(url,'normalized RMSE',delta);
    assert.ok(delta<.006);
    assert.ok(data.every(x=>x.length>1800));
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()
