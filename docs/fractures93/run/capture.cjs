const {chromium}=require('playwright'),fs=require('fs');
const [version,track,mode='before',profile='wide',fps=6]=process.argv.slice(2);
const base='http://localhost:47'+version+'/';
const prefix=__dirname+'/'+version+track+mode+profile;
const windows=track==='boss1'?[14,35,63,93,115]:[40,96,143];
async function run(profile){
const w=mode==='wall'?1600:profile==='phone'?390:profile==='wide'?568:320,h=mode==='wall'?900:profile==='phone'?844:888-w;
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl','--disable-software-rasterizer','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']});
try{
const p=await b.newPage({viewport:{width:w,height:h},serviceWorkers:'block'});p.on('pageerror',console.error);p.on('console',m=>{if(/ERROR|Orphéon|sanctuaire/.test(m.text()))console.log(m.text())});
if(['mark','clay','frozen','fixed'].includes(mode))await p.route(/\/(metropolis|voyage)\.js$/,async r=>{
 const response=await r.fetch();let body=await response.text();
 if(mode==='mark')body=body.replace('export const skylineVertex=cityVertex.',"export const skylineVertex=cityVertex.replace('patina=part.z/255.;','patina=part.y==2.?3.:part.z/255.;').").replace('color=vec4(c,opacity);','color=vec4(carving==12. && patina>2. ? vec3(0.,1.,.58) : c*.52,opacity);');
 if(mode==='clay')body=body.replace('const clay=false','const clay=true')
 .replace('const bloom = !ocean','const bloom = false && !ocean')
 .replace('if (u === ground ||','if(u===sky){gl.clearColor(.085,.085,.085,1);gl.clear(gl.COLOR_BUFFER_BIT);continue;} if (u === ground ||');
 if(mode==='frozen')body=body.replace('function render(u,s,t,compact){','function render(u,s,t,compact){ t=t<100?70.78:125.8; s={...performanceAt(score,motion,t),distance:s.distance};');
 if(mode==='fixed')body=body.replace('state.distance=railwayDistance(state.distance);','state.distance=railwayDistance(station(t<100?69.77:124.68));')
 .replace(/gl.uniform2f\(u.camera,.*;/,'gl.uniform2f(u.camera,0,0);').replace(/gl.uniform1f\(u.time,.*;/,'gl.uniform1f(u.time,0);');
 await r.fulfill({response,body});
});
if(mode==='reduce')await p.emulateMedia({reducedMotion:'reduce'});
await p.goto(base+'README.md');const meta=await p.evaluate(async ([profile,mode,track])=>{
document.body.innerHTML='<canvas id="voyage"></canvas><canvas id="field"></canvas><select id="guidance"><option value="numbers"></option></select><select id="quality"></select><select id="autoMotion"><option value="soft">Doux</option></select><input id="sacredLight" value="85">';
if(location.port==='4682'){const c=CanvasRenderingContext2D.prototype,fn=c.createRadialGradient;c.createRadialGradient=function(...a){if(!a.every(Number.isFinite)){console.warn('invalid V82',a);a[0]=a[3]=0}return fn.apply(this,a)}}
const q=document.querySelector('#quality'),cam=document.querySelector('#autoMotion');
q.innerHTML='<option value="auto">auto</option><option value="lite">lite</option>';
cam.innerHTML=['soft','stable','immersive','off'].map(v=>'<option>'+v+'</option>').join('');
if(mode==='roll')cam.value='immersive';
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
const {prepareGame,render,ready,paceFrame}=await import('./tunnel.js');await ready;if(location.port!=='4682'){if(track==='attraction2')await(await import('./cosmos.js')).loadCosmos();await(await import('./metropolis.js')).loadMetropolis();await(await import('./city.js')).loadCity();}
const {target,Session}=await import('./orbs.js');
const read=async n=>(await fetch('tracks/'+track+'/'+n+'.json')).json();
const level=(await import('./boss1.js')).instrumentalArrangement(await read('voyage.rift'),await read('voices'),mode==='dense'?'rift':'normal');
level.notes=new Session(level.notes,()=>{},mode==='dense'?'rift':'normal',false,null,'quad').notes;window.level=level;prepareGame();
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
render(t,['wall','clay','fixed','frozen'].includes(mode)?[]:visible,[],false,level.beats,level.fx,level.spectrum,track,{symphony:track==='boss1',power:0,extra:0,cosmos:track==='attraction2',viewportWidth:innerWidth,viewportHeight:innerHeight});
if(!cap){rows.push([t,tick-last,performance.now()-tick,tri,calls,bg.width,bg.height,performance.memory?.usedJSHeapSize,peak]);last=tick;return}
pen.drawImage(bg,0,0,c.width,c.height);if(!['wall','clay','fixed','frozen'].includes(mode))pen.drawImage(fg,0,0,c.width,c.height);
if(mode!=='clay'){
 pen.fillStyle='#fff';pen.font='italic bold 13px sans-serif';pen.fillText('WAY  /  RIFT',10,20);
 pen.fillRect(100,14,(innerWidth-144)*t/level.audio.duration,2);
 pen.fillRect(innerWidth-22,10,3,11);pen.fillRect(innerWidth-16,10,3,11);
}
return c.toDataURL('image/jpeg',.94).split(',')[1]};
const gl=bg.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
return [performance.now()-start,navigator.userAgent,ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),level.audio,level.notes.length,level.soloNotes.length];
},[profile,mode,track]);
console.log(profile,meta.slice(0,3));

if(mode==='profiles'||mode==='reduce'){
 const log=await p.evaluate(async()=>{
  const results=[];
  const gl=document.querySelector('#voyage').getContext('webgl2');
  const orig=gl.drawElementsInstanced;
  let frames=[];
  gl.drawElementsInstanced=function(...args){
    frames.push([this.isEnabled(this.DEPTH_TEST),this.getParameter(this.DEPTH_BITS),this.getParameter(this.DEPTH_WRITEMASK),this.checkFramebufferStatus(this.FRAMEBUFFER)===this.FRAMEBUFFER_COMPLETE,!!this.getParameter(this.FRAMEBUFFER_BINDING)]);
    return orig.apply(this,args);
  }
  for(const name of ['soft','stable','immersive','off','lite','compact']){
    document.querySelector('#quality').value=name==='lite'?'lite':'auto';
    document.querySelector('#autoMotion').value=['lite','compact'].includes(name)?'soft':name;
    if(name==='compact'){const {paceFrame}=await import('./tunnel.js');for(let i=0;i<5;i++)paceFrame(i*.22)}
    for(const t of [70.94,125.86]){
      frames=[];
      window.paint(t);
      results.push({name,t,count:frames.length,draws:[...new Set(frames.map(x=>JSON.stringify(x)))],error:gl.getError()});
    }
  }
  return results;
 });
 console.log(JSON.stringify(log));return;
}
const list=process.argv[7]?process.argv[7].split(',').map(Number):mode==='ab'?Array.from({length:40*fps},(_,i)=>(i<12*fps?18:i<23*fps?54:95)+i/fps):mode==='clay'?Array.from({length:20*fps},(_,i)=>60+i/fps):['pair','frozen'].includes(mode)?Array.from({length:28*fps},(_,i)=>(i<11*fps?66:107)+i/fps):['clay','fixed'].includes(mode)?Array.from({length:12*fps},(_,i)=>(i<6*fps?68:118)+i/fps):mode==='movie'?Array.from({length:Math.ceil(meta[3].duration*fps)},(_,i)=>i/fps):windows.flatMap(a=>Array.from({length:21*fps},(_,i)=>a+i/fps));
for(let i=0;i<list.length;i++){
 if(process.env.PICKUP && track==="boss1" && !(list[i]>88.89&&list[i]<116))continue;
 if(process.env.PICKUP && track!=="boss1" && ![[67,78],[102,110],[151,157]].some(([a,b])=>list[i]>a&&list[i]<b))continue;
 const path=prefix+i+'.jpg';
 if(!process.env.PICKUP&&fs.existsSync(path))continue;
 const data=await p.evaluate(t=>paint(t),list[i]);
 fs.writeFileSync(path,Buffer.from(data,'base64'));
 if(i%20===0)console.log(i,list[i]);
}
}finally{await b.close()}}
run(profile).catch(e=>{console.error(e);process.exit(1)});
