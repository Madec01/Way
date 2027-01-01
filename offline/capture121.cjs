// Run from a local HTTP server. The game loop is stepped offline on the master timeline.
const {chromium}=require('playwright'),fs=require('fs');
const [dir,fps='12',from='0',to='247.76',track='finalbattle']=process.argv.slice(2);
(async()=>{
fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({headless:false,executablePath:'/usr/bin/chromium',args:['--disable-accelerated-2d-canvas','--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});
try {
const p=await b.newPage({serviceWorkers:'block',viewport:process.env.PORTRAIT?{width:390,height:844}:{width:480,height:270},hasTouch:true,isMobile:true});
p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-300))});
await p.addInitScript(()=>{localStorage.riftGraphics='lite';sessionStorage.riftIdent='1';localStorage.riftPiano='off'});
await p.route('**/rift.js',async route=>{
 const r=await route.fetch();
 await route.fulfill({response:r,body:(await r.text()).replace('const songTime = timestamp =>',`import {perfectInputs,drive} from './offline/evolution-driver.js';
 let simulated=0, events, index=0;
 const touches=new Map();
 const songTime = timestamp => simulated ??`).replace('frameId = requestAnimationFrame(frame);\n  const t = state',`
 if(!events){
   events=perfectInputs(session.notes,innerWidth,innerHeight);
   window.sampleFrame=t=>{
     while(index<events.length && events[index].t<=t){
       const e=events[index++];simulated=e.t;
       drive(session,e,innerWidth,innerHeight);
       if(e.type==='up')touches.delete(e.id);else touches.set(e.id,e);
     }
     simulated=t;
     frame();
     const out=document.createElement('canvas'),c=out.getContext('2d');
     out.width=innerWidth;out.height=innerHeight;
     for(const id of ['voyage','calderaScene','factoryScene','field'])if(!$(id).hidden && $(id).width)c.drawImage($(id),0,0,out.width,out.height);
     c.fillStyle='#fffc';c.strokeStyle='#100729';
     for(const e of touches.values()){
       c.beginPath();
       if(${!!process.env.THUMBS}){
         c.moveTo(e.x,e.y);c.lineTo(e.x+e.side*130,e.y+230);c.lineCap='round';
         c.lineWidth=86;c.strokeStyle='#171329';c.stroke();
       }else{
         c.arc(e.x,e.y,9,0,Math.PI*2);c.fill();c.stroke();
       }
     }
     c.font='bold 12px sans-serif';c.fillText('EVOLUTION   /   AUTO     '+$('score').textContent,12,20);
     c.textAlign='right';c.fillText($('hint').textContent,innerWidth-12,20);
     return out.toDataURL('image/jpeg',.95).split(',')[1];
   };
   window.readSession=()=>[session.points,session.maxPoints,session.notes.filter(n=>n.evo).map(n=>[n.evo,n.time,n.value])];
   return;
 }\n const t = state`)});
});
await p.goto('http://localhost:4798/#'+track,{timeout:90000});
await p.waitForSelector('#start:enabled',{timeout:60000});
if(process.env.EXPERT){
 await p.evaluate(()=>document.querySelector('#modes [data-mode=expert]').click());
 await p.waitForSelector('#start:enabled',{timeout:60000});
}
await p.evaluate(()=>{if(headphones.open)headphones.close();evolutionChoice.click();document.getElementById('start').click()});
await p.waitForFunction(()=>window.readSession!=null,null,{timeout:60000});
console.log(await p.evaluate(()=>readSession()));
const times=+fps?Array.from({length:Math.ceil((to-from)*fps)},(_,i)=>+from+i/fps):from.split(',').map(Number);
for(const [i,t] of times.entries()){
 const jpg=await p.evaluate(t=>sampleFrame(t),t);
 fs.writeFileSync(dir+'/'+(+fps?String(i).padStart(5,'0'):t)+'.jpg',Buffer.from(jpg,'base64'));
 if(i%100===0)console.log(Date.now(),i,t)
}
console.log(await p.evaluate(()=>readSession()));
if(+fps && +to>=247){
 const info=await p.evaluate(()=>{
   sampleFrame(249);
   const full=document.getElementById('details').textContent;
   const keys=Object.keys(localStorage).filter(k=>k.includes('rift.evolution'));
   document.getElementById('exit').click();
   const best=document.getElementById('best').textContent;
   originalChoice.click();
   return {full,keys,best,original:document.getElementById('best').textContent};
 });
 console.log(info);
 if(!info.keys.some(k=>k.startsWith('ghost37.'))||!info.best.includes('Evolution')||!info.original.includes('Original')||info.original.includes('Evolution'))throw Error('Record leak');
}
}finally{await b.close()}
})()
