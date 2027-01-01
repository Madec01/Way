// Instrument Classic in memory. Keep Session and render, substitute master seconds on demand.
const {chromium}=require('playwright'),fs=require('fs');
const [port,dir,size,mode,from,to,fps]=process.argv.slice(2);
const [width,height]=size.split('x').map(Number);
(async()=>{
fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({headless:false,executablePath:'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});
try {
const p=await b.newPage({serviceWorkers:'block',viewport:{width,height},hasTouch:true,isMobile:true});
let error; p.on('console',m=>{if(/Shader Error|Caldeira 3D indisponible/.test(m.text()))error=m.text();if(m.type()==='error'||m.text().includes('RIFT •'))console.log(m.text().slice(-800))});p.on('pageerror',console.error);
await p.addInitScript(mode=>{localStorage.riftCamera26=mode==='roll'?'immersive':mode==='fixed'?'off':'stable';localStorage.riftGlow100=mode==='fixed'?20:mode==='roll'?100:85;localStorage.riftGraphics='standard';sessionStorage.riftIdent='1';localStorage.riftPiano='off';if(mode==='short')localStorage.riftLength='short'},mode);
await p.route('**/rift.js',async route=>{
 const r=await route.fetch();
 await route.fulfill({response:r,body:(await r.text()).replace('function frame() {',`function frame(){
 window.sample119=t=>{
 session.tick(t);

 render(t,session.notes,[],false,current.beats,current.fx,current.spectrum,current.track,{power:0,extra:0},trails);
 const out=document.createElement('canvas'),c=out.getContext('2d');
 out.width=innerWidth;out.height=innerHeight;
 for(const id of ('${mode}'==='art'?['calderaScene']:['calderaScene','field'])) c.drawImage($(id),0,0,out.width,out.height);
 return out.toDataURL('image/jpeg',.95).split(',')[1];
 };
 return;`)});
});
if(mode==='noFire')await p.route('**/myboy-world.js',async route=>{
 const r=await route.fetch();
 await route.fulfill({response:r,body:(await r.text()).replace('makeWorld(film, lite);',`makeWorld(film,lite,new URLSearchParams('${mode}'));`)});
});
await p.goto('http://localhost:'+port+'/#myboy');
await p.waitForSelector('#start:enabled',{timeout:180000});await p.evaluate(()=>{if(headphones.open)headphones.close()});await p.waitForTimeout(600);if(process.env.EVO)await p.evaluate(()=>evolutionChoice.click());await p.tap('#start');await p.waitForFunction(()=>window.sample119!=null,null,{timeout:180000});
const times=fps?Array.from({length:Math.ceil((to-from)*fps)},(_,i)=>+from+i/fps):from.split(',').map(Number);
for(const [i,t] of times.entries()){
 if(fps && process.env.RESUME_ART && fs.existsSync(dir+'/'+String(i).padStart(5,'0')+'.jpg'))continue;
 const jpg=await p.evaluate(t=>sample119(t),t);
 if(error)throw Error(error);
 fs.writeFileSync(dir+'/'+(fps?String(i).padStart(5,'0'):t)+'.jpg',Buffer.from(jpg,'base64'));
 if(i%25===0)console.log(Date.now(),i,t)
}
}finally{await b.close()}
})()
