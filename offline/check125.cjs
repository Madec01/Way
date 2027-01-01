const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const errors=[];
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.addInitScript(()=>{
    sessionStorage.riftIdent='1';localStorage.riftGraphics='lite';localStorage.riftPiano='off';
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(node,...args){
      if(node instanceof AudioDestinationNode){
        const meter=this.context.createAnalyser();
        connect.call(this,meter);
        (window.meters??=[]).push(meter);
      }
      return connect.call(this,node,...args);
    };
  });
  await p.goto((process.argv[2]||'http://localhost:4812/')+'#finalbattle');
  await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{if(headphones.open)headphones.close()});
  await p.tap('#config');await p.tap('#train');
  const peak=()=>p.evaluate(async()=>{
    let max=0;
    for(let i=0;i<60;i++){
      for(const m of meters){
        const a=new Float32Array(m.fftSize);m.getFloatTimeDomainData(a);
        for(const v of a)max=Math.max(max,Math.abs(v));
      }
      await new Promise(resolve=>setTimeout(resolve,16));
    }
    return max;
  });
  for(const key of ['song','click','mute']){
    await p.selectOption('#practiceAudio',key);await p.waitForTimeout(600);
    const amplitude=await peak();console.log(key,amplitude);
    assert.ok(key==='mute'?amplitude<.001:amplitude>.005);
  }
  await p.selectOption('#exerciseList','orange');
  await p.tap('#mirror');
  const session=await p.context().newCDPSession(p);
  const event=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const pts=y=>[{x:85,y,id:1},{x:305,y,id:2}];
  await p.tap('#retry');
  await p.waitForTimeout(2670);
  await event('touchStart',pts(580));
  for(let i=0;i<10;i++){
    await event('touchMove',pts(580-i*10));await p.waitForTimeout(75);
  }
  await p.waitForTimeout(1600);
  await event('touchEnd',[]);
  const result=await p.textContent('#training output');console.log('mirror',result);assert.match(result,/2 \/ 8/);
  await p.tap('#trainingPause');await p.tap('#trainingPause');
  await p.setViewportSize({width:844,height:390});
  await p.tap('#training header button');await p.waitForSelector('#start:visible');
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
