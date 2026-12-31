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
 window.sample105=t=>{
 session.tick(t);
 if('${mode}'==='roll')for(const n of session.notes)if(n.kind==='flow'&&n.time<=t&&t<n.end){n.down=n.time;n.done=false;}
 render(t,session.notes,[],false,current.beats,current.fx,current.spectrum,current.track,{power:0,extra:0},trails);
 const out=document.createElement('canvas'),c=out.getContext('2d');
 out.width=innerWidth;out.height=innerHeight;
 for(const id of ['calderaScene','field']) c.drawImage($(id),0,0,out.width,out.height);
 return out.toDataURL('image/jpeg',.95).split(',')[1];
 };
 return;`)});
});
if(mode.startsWith('no')||mode.startsWith('pose')||mode.startsWith('camera')||mode==='views')await p.route('**/myboy-world.js',async route=>{
 const r=await route.fetch();
 await route.fulfill({response:r,body:(await r.text()).replace('makeWorld(film, lite);',`makeWorld(film,lite,new URLSearchParams('${mode}'));`).replace('camera.rotateZ(turn);',mode==='views'?`camera.position.set(...(t<110?[15,9,5]:t<115?[0,-6,8]:[.4,15,-20]));camera.lookAt(0,5,-4);camera.fov=75;camera.updateProjectionMatrix();`:'camera.rotateZ(turn);')});
});
await p.goto('http://localhost:'+port+'/#myboy');
await p.waitForSelector('#start:enabled',{timeout:90000});await p.evaluate(()=>{if(headphones.open)headphones.close()});await p.waitForTimeout(600);await p.tap('#start');await p.waitForFunction(()=>window.sample105!=null,null,{timeout:60000});
const times=fps?Array.from({length:Math.ceil((to-from)*fps)},(_,i)=>+from+i/fps):from.split(',').map(Number);
for(const [i,t] of times.entries()){
 const jpg=await p.evaluate(t=>sample105(t),t);
 fs.writeFileSync(dir+'/'+(fps?String(i).padStart(5,'0'):t)+'.jpg',Buffer.from(jpg,'base64'));
 if(i%50===0)console.log(Date.now(),i,t)
}
}finally{await b.close()}
})()
