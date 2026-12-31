const run=require('../../cosmos83/perf/common.cjs'),assert=require('node:assert/strict');
run(async(ctx,url,_,errors)=>{
 for(const reduced of [false,true]){
  const p=await ctx.newPage();
  await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
  await p.setViewportSize({width:320,height:568});
  await p.goto(url+'#attraction2');
  await p.waitForFunction(()=>window.probe?.level?.track==='attraction2');
  const log=await p.evaluate(async reduced=>{
    const log=[],r=probe,l=r.level;
    const gl=document.getElementById('voyage').getContext('webgl2');
    let calls=0;
    const f=gl.drawElementsInstanced;
    gl.drawElementsInstanced=function(...args){calls++;return f.apply(this,args)};
    const pix=new Uint8Array(4*320*568);
    for(const [quality,camera] of [['lite','off'],['lite','stable'],['auto','soft']]){
      document.querySelector('#quality').value=quality;
      document.querySelector('#autoMotion').value=camera;
      const before=r.state;
      if(before!=='play')await r.start();
      for(const [t,light] of [[56.076,85],[148.884,85],[58.77,20],[58.77,100]]){
        calls=0;
        document.querySelector('#cosmicLight').value=light;
        r.render(t,[],[],false,l.beats,l.fx,l.spectrum,l.track,{cosmos:true,power:0,extra:0,viewportWidth:320});
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pix);
        log.push([reduced,quality,camera,light,t,calls,gl.getError(),pix.reduce((a,b)=>a+b,0)]);
      }
    }
    return log;
  },reduced);
  console.log(JSON.stringify(log));
  assert.ok(log.every(x=>x[5]>0&&x[6]===0));
  assert.equal(log[0][7],log[1][7]);
  for(let i=4;i<12;i+=4){assert.notEqual(log[i][7],log[i+1][7]);assert.ok(log[i+2][7]<log[i+3][7]);}
  await p.close();
 }
 assert.deepEqual(errors,[]);
},'.',true);
