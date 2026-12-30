const {chromium}=require('playwright'),fs=require('fs');
const [version,mode='cap']=process.argv.slice(2), base=version==='web'?'https://madec01.github.io/Way/':'http://localhost:'+(version==='77'?4377:4379)+'/';
async function run(profile){
const w=profile==='wide'?568:320,h=888-w;
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']});
try{
const p=await b.newPage({viewport:{width:w,height:h},serviceWorkers:'block'});p.on('pageerror',console.error);p.on('console',m=>{if(/ERROR|sanctuaire/.test(m.text()))console.log(m.text())});
if(mode==='clay')await p.route('**/metropolis.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('const clay=false','const clay=true')})})
if(!['bench'].includes(mode))await p.route('**/normal.rift.json',r=>r.fulfill({path:__dirname+(mode==='quad'?'/quad.json':'/normal.json'),contentType:'application/json'}))
await p.goto(base+'README.md');const meta=await p.evaluate(async profile=>{
document.body.innerHTML='<canvas id="voyage"></canvas><canvas id="field"></canvas><select id="guidance"><option value="numbers"></option></select><select id="quality"></select><select id="autoMotion"><option value="soft">Doux</option></select><input id="sacredLight" value="85">';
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
const {prepareGame,render,ready,paceFrame}=await import('./tunnel.js');await ready;if(location.port==="4379")await (await import("./metropolis.js")).loadMetropolis();await (await import('./city.js')).loadCity();await (await import("./sanctuary.js")).loadSanctuary();await (await import('./sentinels.js')).loadSentinels();
const {target}=await import('./orbs.js');const level=await (await fetch('tracks/boss1/normal.rift.json')).json();window.level=level;prepareGame();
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
render(t,visible,[],false,level.beats,level.fx,level.spectrum,'boss1',{symphony:true,power:0,extra:0});
if(!cap){rows.push([t,tick-last,performance.now()-tick,tri,calls,bg.width,bg.height,performance.memory?.usedJSHeapSize,peak]);last=tick;return}
pen.drawImage(bg,0,0,c.width,c.height);if(!['bare','clay'].includes(window.kind))pen.drawImage(fg,0,0,c.width,c.height);
return c.toDataURL('image/jpeg',.94).split(',')[1]};
const gl=bg.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
return [performance.now()-start,navigator.userAgent,ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),level.audio,level.notes.length,level.soloNotes.length];
},profile);
console.log(profile,meta.slice(0,3));

const details=await p.evaluate(()=>{
 const gl=document.querySelector('#voyage').getContext('webgl2');
 const px=new Uint8Array(4),dispatch=gl.drawElementsInstanced;
 let rows=[];
 function sample(t,full){
 gl.drawElementsInstanced=full?dispatch:function(){};
 const t0=performance.now();
 paint(t,false);
 const t1=performance.now();
 gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
 return [t,full,t1-t0,performance.now()-t0,window.rows.at(-1)[3],window.rows.at(-1)[4],gl.getError()];
 }
 sample(0,true);
 for(const t of [6,22.49,70.1,105,122.15,131.6,141]){
   rows.push(sample(t-.04,false),sample(t-.02,true),sample(t+.02,true),sample(t+.04,false))
 }
 return rows;
});
console.log(JSON.stringify(details));
fs.writeFileSync(__dirname+'/cost'+version+'.json',JSON.stringify(details,null,1))
}finally{await b.close()}}
run('wide')
