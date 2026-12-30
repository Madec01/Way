const {chromium}=require('playwright'),fs=require('fs');
const [version,mode='cap']=process.argv.slice(2), base=version==='web'?'https://madec01.github.io/Way/':'http://localhost:'+(version==='80'?4480:4481)+'/';
async function run(profile){
const w=profile==='wide'?568:320,h=888-w;
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl','--disable-software-rasterizer','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']});
try{
const p=await b.newPage({viewport:{width:w,height:h},serviceWorkers:'block'});p.on('pageerror',console.error);p.on('console',m=>{if(/ERROR|sanctuaire/.test(m.text()))console.log(m.text())});
await p.goto(base+'README.md');const meta=await p.evaluate(async profile=>{
document.body.innerHTML='<canvas id="voyage"></canvas><canvas id="field"></canvas><select id="guidance"><option value="numbers"></option></select><select id="quality"></select><select id="autoMotion"><option value="stable">Doux</option></select><input id="sacredLight" value="85">';
const start=performance.now(),proto=WebGL2RenderingContext.prototype;let tri=0,calls=0,peak=0;
window.counts={};
for(const name of ['Buffer','VertexArray','Program','Texture','Framebuffer','Renderbuffer']){
 counts[name]=0;
 for(const verb of ['create','delete']){
  const k=verb+name,fn=proto[k];
  proto[k]=function(...args){const result=fn.apply(this,args);if(verb==='create'?result:args[0])counts[name]+=verb==='create'?1:-1;return result};
 }
}
for(const name of ['drawElementsInstanced','drawArrays','drawArraysInstanced','compileShader','linkProgram']){
const f=proto[name];proto[name]=function(...a){if(name.startsWith('draw')){calls++;tri+=name==='drawElementsInstanced'?a[1]*a[4]/3:a[2]*(a[3]||1)/3;return f.apply(this,a)}
let t=performance.now();const r=f.apply(this,a);peak=Math.max(peak,performance.now()-t);return r}}
const {prepareGame,render,ready,paceFrame}=await import('./tunnel.js');await ready;await (await import("./sanctuary.js")).loadSanctuary();await (await import('./sentinels.js')).loadSentinels();
const {target,Session}=await import('./orbs.js');
const read=async n=>(await fetch('tracks/finalbattle/'+n+'.json')).json();
const level=(await import('./boss1.js')).instrumentalArrangement(await read('voyage.rift'),await read('voices'),'normal');
level.notes=new Session(level.notes,()=>{},'normal',false,null,'quad').notes;window.level=level;prepareGame();
if(profile==='light')for(let i=0;i<5;i++)paceFrame(i*.22);
const c=document.createElement('canvas');c.width=innerWidth;c.height=innerHeight;const pen=c.getContext('2d');
const bg=document.querySelector('#voyage'),fg=document.querySelector('#field');let last=0;
window.draw=render;window.rows=[];window.paint=(t,cap=true)=>{
const tick=performance.now();tri=calls=0;
if(profile==='adaptive')paceFrame(t);
const visible=level.notes.filter(n=>(n.end||n.time)>=t && n.time<t+1.65).map(n=>{
 if(n.time>t||!(n.end>n.time))return n;
 const hit=target(innerWidth,innerHeight,n,t);
 return {...n,id:1,down:n.time,contact:hit,px:hit.x,py:hit.y,releaseWindow:.1};
});
render(t,visible,[],false,level.beats,level.fx,level.spectrum,'finalbattle',{power:0,extra:0,solarChoir:true,viewportWidth:innerWidth,viewportHeight:innerHeight});
if(!cap){rows.push([t,tick-last,performance.now()-tick,tri,calls,bg.width,bg.height,performance.memory?.usedJSHeapSize,peak]);last=tick;return}
pen.drawImage(bg,0,0,c.width,c.height);pen.drawImage(fg,0,0,c.width,c.height);
return c.toDataURL('image/jpeg',.94).split(',')[1]};
const gl=bg.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
return [performance.now()-start,navigator.userAgent,ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),level.audio,level.notes.length,level.soloNotes.length];
},profile);
console.log(profile,meta.slice(0,3));
const times=[13,75,117,166,183.657,183.658,183.84,184.2,189.84,192,194.248,194.28,194.42,197,200.3,202,205,210,214,220.48,223.807,223.808,223.84,224.5,227.6,229.4,232,235.9,236.9,241,245.5,247.759,247.76];
let list=mode==='cap'?times:mode==='movie'?Array.from({length:Math.ceil(64.102*16)},(_,i)=>183.658+i/16):mode==='light'?[232,232,232,232,205,205,205,205]:process.argv[4].split(',').map(Number);
for(let i=0;i<list.length;i++){
 const data=await p.evaluate(([t,l])=>{if(l)document.querySelector('#sacredLight').value=l;return paint(t)},[list[i],mode==='light'?[20,40,85,100][i%4]:0]);
 fs.writeFileSync(__dirname+'/'+version+mode+profile+i+'.jpg',Buffer.from(data,'base64'));
 if(i%10===0)console.log(profile,i,list[i]);
}
}finally{await b.close()}}
(async()=>{for(const profile of mode==='movie'?['wide']:['wide','portrait'])await run(profile)})().catch(e=>{console.error(e);process.exit(1)})
