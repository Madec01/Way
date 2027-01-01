const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:!process.env.DISPLAY,args:process.env.DISPLAY?['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 p.setDefaultTimeout(90000);
 const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 await p.addInitScript(()=>{
  sessionStorage.riftIdent='1';localStorage.riftGraphics='lite';localStorage.riftPiano='off';
  const play=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer.duration>140){
    window.step=0;
    Object.defineProperty(this.context,'currentTime',{configurable:true,get:()=>args[0]+step});
    this.context.getOutputTimestamp=()=>({contextTime:this.context.currentTime,performanceTime:performance.now()});
   }
   return play.apply(this,args);
  };
 });
 await p.goto(process.argv[2]+'#finalbattle');
 await p.waitForSelector('#start:enabled');
 await p.evaluate(async()=>{
  if(headphones.open)headphones.close();
  const {Session,target}=await import('./orbs.js');
  const tick=Session.prototype.tick;
  Session.prototype.tick=function(...args){window.run=this;return tick.apply(this,args)};
  window.touch=(n,t,type)=>{
    window.step=t;
    const {x,y}=target(innerWidth,innerHeight,n,t);
    field.dispatchEvent(new PointerEvent('pointer'+type,{clientX:x,clientY:y,pointerId:n.side+2,pointerType:'touch',bubbles:true}));
  };
 });
 await p.tap('#start');await p.waitForFunction(()=>window.run?.notes.length);
 const axes=await p.evaluate(()=>{
  const flows=run.notes.filter(n=>n.kind==='flow');
  window.plan=flows.filter(n=>!n.figure&&n.straight);
  return [song.value,flows.length,plan.map(n=>n.flowAxis)];
 });
 console.log(axes);
 assert.equal(axes[0],'finalbattle');assert.ok(axes[1]>0&&axes[1]===axes[2].length);
 for(const phase of [-.75,0,.54,1]){
  const result=await p.evaluate(async f=>{
    const n=plan[0],at=f<0?n.time+f:n.time+(n.end-n.time)*f;
    if(f<0)window.step=at;
    else if(f===0)touch(n,at,'down');
    else{
      // Jump farther than the audio clock's smoothing threshold on the synthetic timeline.
      for(let t=step+.15;t<at-.13;t+=.15)touch(n,t,'move');
      touch(n,at,'move');if(f===1)touch(n,at,'up');
    }
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return [at,n.value,n.reason,String(n.id),n.last,n.coverage];
  },phase);
  console.log(phase,result);
  if(phase===1)assert.ok(result[1]>.95);
  if(process.argv[3])await p.screenshot({path:process.argv[3]+'/'+phase+'.jpg'});
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
