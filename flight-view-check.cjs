const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
 try{
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto((process.argv[2]||'http://127.0.0.1:4211/')+'#pilot');
  p.setDefaultTimeout(60000);
  await p.waitForSelector('#stageGo');
  await p.evaluate(async()=>{
    const { Pilot }=await import('./pilot.js');
    const { pilotTarget }=await import('./pilot-chart.js');
    const frame=Pilot.prototype.frame;
    Pilot.prototype.frame=function(c,w,h,t,v){
      if(window.cue!==undefined){
        const e=this.chart.events.find(q=>q.end>=window.cue);
        const pt=pilotTarget(e,window.cue);
        this.vx=pt.x; this.vy=pt.y;
        window.saw=window.cue;
      }
      return frame.call(this,c,w,h,t,v)
    }
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer.duration>140){
        window.cue=0;
        Object.defineProperty(this.context,'currentTime',{configurable:true,get:()=>args[0]+window.cue});
        this.context.getOutputTimestamp=()=>({contextTime:this.context.currentTime,performanceTime:performance.now()})
      }
      return start.apply(this,args)
    }
  });
  await p.tap('#stageGo');
  await p.waitForSelector('#stage canvas+canvas');
  for(const [t,name] of [[1.63,'bridge'],[3.77,'lock'],[10.05,'tower'],[22.09,'drop'],[23.18,'drones'],[29,'flight'],[44.8,'boss'],[58.9,'exit']]){
    await p.evaluate(t=>{window.cue=t},t);
    await p.waitForFunction(t=>window.saw===t,t);
    if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/'+name+'.jpg',quality:94});
    if(t===29)await p.setViewportSize({width:390,height:844});
  }
  await p.tap('#stagePause');await p.tap('#stageResume');await p.tap('#stagePause');await p.tap('#stageExit');
  assert.equal(await p.locator('#stage canvas').count(),1);
  assert.deepEqual(errors,[]);
  console.log('WebGL2, pause, resize and cleanup OK');
 } finally {await browser.close()}
})()
