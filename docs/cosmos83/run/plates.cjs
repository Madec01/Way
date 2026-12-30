const {chromium}=require('playwright'),fs=require('fs');
const [version,mode='cap']=process.argv.slice(2), base=version==='web'?'https://madec01.github.io/Way/':'http://localhost:'+(version==='82'?4682:4683)+'/';
async function run(profile){
const w=mode==='wall'?1600:profile==='wide'?568:320,h=mode==='wall'?900:888-w;
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl','--disable-software-rasterizer','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']});
try{
const p=await b.newPage({viewport:{width:w,height:h},serviceWorkers:'block'});p.on('pageerror',console.error);p.on('console',m=>{if(/ERROR|sanctuaire/.test(m.text()))console.log(m.text())});
if(mode==='diag'||mode==='pilot')for(const [url,file] of Object.entries({'cosmos.js':'pilot.js','cosmos-motion.js':'pilot-motion.js','iris83.bin':'iris83.bin','iris83.json':'iris83.json'}))await p.route('**/'+url,r=>{
if(file.startsWith('iris'))return r.fulfill({path:file});
let body=fs.readFileSync(file,'utf8');if(mode==='diag')body=body.replace('const z=11','Object.assign(s,window.mute);const z=11').replace('color=vec4(c*(.6','color=vec4(vec3(.085)+wire*.4+step(mass,.067)*.23,1.);return;color=vec4(c*(.6').replace('if(surface>=8)','if(false)');
return r.fulfill({body,contentType:'text/javascript'})});
if(mode==='clay')await p.route('**/cosmos.js',async r=>{
const response=await r.fetch();
const body=(await response.text()).replace('color=vec4(c*(.6','color=vec4(.19,.18,.23,1.);return;color=vec4(c*(.6').replace('vec3 fog=', 'c=vec3(.39+.28*dot(l,n)+.18*rim);vec3 fog=');
await r.fulfill({response,body})});
await p.goto(base+'README.md');const meta=await p.evaluate(async ([profile,mode])=>{
document.body.innerHTML='<canvas id="voyage"></canvas><canvas id="field"></canvas><select id="guidance"><option value="numbers"></option></select><select id="quality"></select><select id="autoMotion"><option value="soft">Doux</option></select><input id="sacredLight" value="85">';
if(location.port==='4682'){const c=CanvasRenderingContext2D.prototype,fn=c.createRadialGradient;c.createRadialGradient=function(...a){if(!a.every(Number.isFinite)){console.warn('invalid V82',a);a[0]=a[3]=0}return fn.apply(this,a)}}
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
const {prepareGame,render,ready,paceFrame}=await import('./tunnel.js');await ready;if(location.port!=='4682')await(await import('./cosmos.js')).loadCosmos();
const {target,Session}=await import('./orbs.js');
const read=async n=>(await fetch('tracks/attraction2/'+n+'.json')).json();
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
render(t,['wall','clay'].includes(mode)?[]:visible,[],false,level.beats,level.fx,level.spectrum,'attraction2',{power:0,extra:0,cosmos:true,viewportWidth:innerWidth,viewportHeight:innerHeight});
if(!cap){rows.push([t,tick-last,performance.now()-tick,tri,calls,bg.width,bg.height,performance.memory?.usedJSHeapSize,peak]);last=tick;return}
pen.drawImage(bg,0,0,c.width,c.height);if(!['wall','clay'].includes(mode))pen.drawImage(fg,0,0,c.width,c.height);
return c.toDataURL('image/jpeg',.94).split(',')[1]};
const gl=bg.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
return [performance.now()-start,navigator.userAgent,ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),level.audio,level.notes.length,level.soloNotes.length];
},[profile,mode]);
console.log(profile,meta.slice(0,3));
const times=[0,5,14.0324,25.97949,29.20349,37.23844,42.723,48.032,55.8,56.076,56.2,58.82946,64,69,76,89,93,97,103.38175,103.864,104.1,108.4555,114,124.5615,136,144.06,147.968,148.4,149.802,151.64,153.478,156,159,162,164.5,165.2,166.2535];
let list=mode==='last'?Array.from({length:88},(_,i)=>159+i/12):mode==='recheck'?[162,164.5,165.2,166.2535]:mode==='wall'?[166.25351]:mode==='clay'?[16,37,56.1,74,108,124,147.9,150,165.2]:mode==='dense'?[25.97949,29.20349,58.82946,108.4555,147.968]:mode==='edge'?[56.076,103.864,147.968].flatMap(t=>[-.12,-.001,0,.001,.12].map(d=>t+d)):mode==='diag'?[104.776,105.55,98.78147,97.86262,100.45].flatMap(t=>[t,t]):mode==='pilot'?Array.from({length:199},(_,i)=>96.9585+i/16):mode==='cap'?times:mode==='movie'?Array.from({length:Math.ceil(166.253515*12)},(_,i)=>i/12):mode==='light'?[232,232,232,232,205,205,205,205]:process.argv[4].split(',').map(Number);
for(let i=0;i<list.length;i++){
 const data=await p.evaluate(([t,l,i])=>{window.mute=i%2?[{kick:0},{bass:0},{sector1:0},{gazeX:.5,gazeY:.5},{gyro:.5}][i>>1]:{};if(l)document.querySelector('#sacredLight').value=l;return paint(t)},[list[i],mode==='light'?[20,40,85,100][i%4]:0,i]);
 fs.writeFileSync(__dirname+'/'+version+mode+profile+i+'.jpg',Buffer.from(data,'base64'));
 if(i%10===0)console.log(profile,i,list[i]);
}
}finally{await b.close()}}
(async()=>{for(const profile of ['last','pilot','movie','diag','wall','clay','edge'].includes(mode)?['wide']:['wide','portrait'])await run(profile)})().catch(e=>{console.error(e);process.exit(1)})
