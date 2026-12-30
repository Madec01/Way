const {chromium}=require('playwright'),fs=require('fs');
const [version,mode='cap']=process.argv.slice(2), base=version==='web'?'https://madec01.github.io/Way/':'http://localhost:'+(version==='76'?4376:4378)+'/';
async function run(profile){
const w=profile==='wide'?568:320,h=888-w;
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']});
try{
const p=await b.newPage({viewport:{width:w,height:h},serviceWorkers:'block'});p.on('pageerror',console.error);p.on('console',m=>{if(/ERROR|sanctuaire/.test(m.text()))console.log(m.text())});
if(mode==='clay')await p.route('**/sanctuary.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('const clay=false','const clay=true')})})
if(!['bench','clay'].includes(mode))await p.route('**/normal.rift.json',r=>r.fulfill({path:__dirname+(mode==='quad'?'/quad.json':'/normal.json'),contentType:'application/json'}))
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
const {prepareGame,render,ready,paceFrame}=await import('./tunnel.js');await ready;await (await import("./sanctuary.js")).loadSanctuary();await (await import('./sentinels.js')).loadSentinels();
const {target}=await import('./orbs.js');const level=await (await fetch('tracks/finalbattle/normal.rift.json')).json();window.level=level;prepareGame();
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
render(t,visible,[],false,level.beats,level.fx,level.spectrum,'finalbattle',{power:0,extra:0});
if(!cap){rows.push([t,tick-last,performance.now()-tick,tri,calls,bg.width,bg.height,performance.memory?.usedJSHeapSize,peak]);last=tick;return}
pen.drawImage(bg,0,0,c.width,c.height);pen.drawImage(fg,0,0,c.width,c.height);
return c.toDataURL('image/jpeg',.94).split(',')[1]};
const gl=bg.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
return [performance.now()-start,navigator.userAgent,ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),level.audio,level.notes.length,level.soloNotes.length];
},profile);
console.log(profile,meta.slice(0,3));
if(mode==='resources'){
 const r=await p.evaluate(async()=>{
  const results=[];
  const gl=document.querySelector('#voyage').getContext('webgl2');
  await (await import('./city.js')).loadCity();
  const levels={finalbattle:level};
  for(const name of ['boss1','attraction2'])levels[name]=await (await fetch('tracks/'+name+'/normal.rift.json')).json();
  const notes=JSON.stringify(level.notes);
  for(let i=0;i<4;i++)for(const track of ['boss1','finalbattle','attraction2']){
    const t=i%2?233:75;
    const {beats,fx,spectrum}=levels[track];
    draw(t,levels[track].notes,[],false,beats,fx,spectrum,track,{power:0,extra:0});
    results.push({track,t,...counts,error:gl.getError(),heap:performance.memory?.usedJSHeapSize});
  }
  if(JSON.stringify(level.notes)!==notes)throw Error('gestures changed');
  return results;
 });
 fs.writeFileSync(__dirname+'/resources.json',JSON.stringify(r,null,2));
 for(let k=3;k<r.length;k++)for(const field of Object.keys(r[k]))if(!['t','heap'].includes(field)&&r[k][field]!==r[k-3][field]||r[k].error)throw Error(JSON.stringify(r[k]));
 return
}
if(mode==='bench'){
let rows=await p.evaluate(async()=>{
const ctx=new AudioContext(),src=ctx.createBufferSource();src.buffer=await ctx.decodeAudioData(await (await fetch('tracks/finalbattle/music.mp3')).arrayBuffer());src.connect(ctx.destination);await ctx.resume();
let t0=ctx.currentTime;src.start(t0);return await new Promise(resolve=>{function tick(){let t=ctx.currentTime-t0;paint(t,false);if(t>=src.buffer.duration)resolve(rows);else requestAnimationFrame(tick)}tick()})});
fs.writeFileSync(__dirname+'/'+version+profile+'.json',JSON.stringify({meta,rows}));console.log(profile,rows.length);return}
let times=[2,16,75,92,115.5,124,150,166,190,204,217,224.7,230,238,245,247.5,60,64,105,159.844,184,223.808];
if(mode==='lightcheck')times=[75,75,75,75,234,234,234,234];
if(mode==='quad')times=[194.248,194.65,195,195.33,227.554,228.18,228.9,229.21];
if(mode==='faces')times=[13.5,23,29,69,71,77,79,115,117,122,125,133,218,222.5,223.81,233,237,240];
if(mode==='clay')times=[2,74,92,117,161,205];
if(mode==='film')times=[63.658,104.904,134.66,183.658,194.248].flatMap(t=>Array.from({length:32},(_,i)=>t-2+i/8)).concat(Array.from({length:271},(_,i)=>214+i/8));
for(let i=0;i<times.length;i++)fs.writeFileSync(__dirname+'/'+version+mode+profile+i+'.jpg',Buffer.from(await p.evaluate(([t,l])=>{if(l){paint(t-.13,false);document.querySelector('#sacredLight').value=l};return paint(t)},[times[i],mode==='lightcheck'?[20,40,85,100][i%4]:0]),'base64'))
}finally{await b.close()}}
Promise.all((mode==='bench'?['wide','light','adaptive']:['film','resources'].includes(mode)?['wide']:['wide','portrait']).map(run)).catch(e=>{console.error(e);process.exit(1)})
