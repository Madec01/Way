// Instrument Classic in memory. Keep Session and render, substitute master seconds on demand.
const {chromium}=require('playwright'),fs=require('fs');
const [port,dir,size,mode,from,to,fps]=process.argv.slice(2);
const [width,height]=size.split('x').map(Number);
(async()=>{
fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({headless:false,executablePath:'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});
try {
const p=await b.newPage({serviceWorkers:'block',viewport:{width,height},hasTouch:true,isMobile:true});
p.on('pageerror',console.error);
await p.addInitScript(mode=>{localStorage.riftCamera26=mode==='roll'?'immersive':mode==='fixed'?'off':'stable';localStorage.riftGlow100=mode==='fixed'?20:mode==='roll'?100:85;localStorage.riftGraphics='lite';sessionStorage.riftIdent='1';localStorage.riftPiano='off';if(mode==='short')localStorage.riftLength='short'},mode);
await p.route('**/rift.js',async route=>{
 const r=await route.fetch();
 await route.fulfill({response:r,body:(await r.text()).replace('function frame() {',`function frame(){
 const width=innerWidth,height=innerHeight,hz=60,run=session;
 run.feedback=(note,time,value)=>bursts.push({note,time,hit:value>0});
 const size = { width, height },
    actions = [];
  for (const n of run.notes) {
    const press = n.time - (n.kind === 'cut' ? 0.025 : 0);
    const { x, y, r } = target(width, height, n, n.time);
    actions.push([press, () => run.press(n.side, press, n.side, x, y, r, size)]);
    if (n.kind === 'flow') {
      for (let t = n.time; t < n.end; t += 1 / hz) {
        const p = target(width, height, n, t);

        actions.push([t, () => run.move(n.side, t, p.x, p.y, 16)]);
      }
    }
    actions.push([
      n.end,
      () => {
        const p = target(width, height, n, n.end);
        if (n.kind === 'flow') run.move(n.side, n.end, p.x, p.y, 16);
        if (n.direction) {
          const angle = directionAngle(n.direction);
          run.move(n.side, n.end, x + 40 * Math.cos(angle), y + 40 * Math.sin(angle), 16);
        }
        run.release(n.side, n.end);
      },
    ]);
  }
  actions.sort((a, b) => a[0] - b[0]);
 let j=0;
 window.sample110=t=>{
 while(j<actions.length&&actions[j][0]<=t) actions[j++][1]();
 bursts=bursts.filter(b=>t-b.time<.45);
 window.summary=[j,run.notes.length,run.best];
 session.tick(t);
 if('${mode}'==='roll')for(const n of session.notes)if(n.kind==='flow'&&n.time<=t&&t<n.end){n.down=n.time;n.done=false;}
 render(t,session.notes,bursts,false,current.beats,current.fx,current.spectrum,current.track,{power:0,extra:0},trails);
 if('${mode}'==='bench')return;
 const out=document.createElement('canvas'),c=out.getContext('2d');
 out.width=innerWidth;out.height=innerHeight;
 for(const id of ['factoryScene','field']) c.drawImage($(id),0,0,out.width,out.height);
 return out.toDataURL('image/jpeg',.95).split(',')[1];
 };
 return;`)});
});
await p.goto('http://localhost:'+port+'/#roboticdancebattle');
await p.waitForSelector('#start:enabled',{timeout:90000});await p.evaluate(()=>{if(headphones.open)headphones.close()});await p.waitForTimeout(600);await p.tap('#start');await p.waitForFunction(()=>window.sample110!=null,null,{timeout:60000});
if(mode==='bench'){
 const report=await p.evaluate(async()=>{
  const gl=factoryScene.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
  const results=[];
  for(const start of [45,74,130,158,179]){
   const ts=[];
   for(let i=0;i<42;i++){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const time=performance.now();
    ts.push(time);
    sample110(start+(time-ts[0])/1000);
   }
   const frames=ts.slice(6).map((t,i)=>t-ts[i+5]).sort((a,b)=>a-b);
   results.push({start,fps:36000/(ts[41]-ts[5]),median:frames[18],p95:frames[34]});
  }
  return {gpu,results};
 });
 console.log(JSON.stringify(report));return;
}
const times=fps?Array.from({length:Math.ceil((to-from)*fps)},(_,i)=>+from+i/fps):from.split(',').map(Number);
for(const [i,t] of times.entries()){
 const jpg=await p.evaluate(t=>sample110(t),t);
 fs.writeFileSync(dir+'/'+(fps?String(i+Math.round(+from*fps)).padStart(5,'0'):t)+'.jpg',Buffer.from(jpg,'base64'));
 if(i%50===0)console.log(Date.now(),i,t)
}
console.log(await p.evaluate(()=>window.summary))
}finally{await b.close()}
})()
