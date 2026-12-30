const {chromium}=require('playwright'),fs=require('fs');
const [version,mode='cap']=process.argv.slice(2), base=version==='web'?'https://madec01.github.io/Way/':'http://localhost:'+(version==='77'?4377:4379)+'/';
async function run(profile){
const w=profile==='wide'?568:320,h=888-w;
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']});
try{
const p=await b.newPage({viewport:{width:w,height:h},serviceWorkers:'block'});p.on('pageerror',console.error);p.on('console',m=>{if(/ERROR|sanctuaire/.test(m.text()))console.log(m.text())});
if(mode==='clay')await p.route('**/metropolis.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('const clay=false','const clay=true')})})
if(mode==='clay')await p.route('**/rig.js',async r=>{
 const response=await r.fetch();
 const hide=`const data=new Uint8Array(bytes);
    for(const mesh of Object.values(models)){
      const joints=models[mesh.source]?.rigs??mesh.rigs;
      const parts=new Uint16Array(bytes,mesh.start+12*mesh.count,mesh.length);
      for(let i=0;i<parts.length;i+=3){
        const id=data[mesh.start+parts[i]*12+10];
        if(['coil','malletA','malletB','slide','key1','key2','key3','bloom'].includes(joints[id].channel))parts[i+1]=parts[i+2]=parts[i];
      }
    }`;
 await r.fulfill({response,body:(await response.text()).replace('const vbo=', 'bytes=bytes.slice(0);'+hide+'const vbo=')});
});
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
if(mode==='resources'){
 const r=await p.evaluate(async()=>{
  const results=[];
  const gl=document.querySelector('#voyage').getContext('webgl2');
  await (await import('./city.js')).loadCity();
  const levels={boss1:level};
  for(const name of ['finalbattle','attraction2'])levels[name]=await (await fetch('tracks/'+name+'/normal.rift.json')).json();
  const notes=JSON.stringify(level.notes);
  for(let i=0;i<4;i++)for(const track of ['boss1','finalbattle','attraction2']){
    const t=i%2?127:75;
    const {beats,fx,spectrum}=levels[track];
    draw(t,levels[track].notes,[],false,beats,fx,spectrum,track,{symphony:track==='boss1',power:0,extra:0});
    results.push({track,t,...counts,error:gl.getError(),heap:performance.memory?.usedJSHeapSize});
  }
  if(JSON.stringify(level.notes)!==notes)throw Error('gestures changed');
  return results;
 });
 fs.writeFileSync(__dirname+'/resources.json',JSON.stringify(r,null,2));
 for(let k=3;k<r.length;k++)for(const field of Object.keys(r[k]))if(!['t','heap'].includes(field)&&r[k][field]!==r[k-3][field]||r[k].error)throw Error(JSON.stringify(r[k]));
 return
}
await p.evaluate(mode=>{window.kind=mode;if(['stable','under'].includes(mode))document.querySelector('#autoMotion').innerHTML='<option value="stable">stable</option>'},mode);
let times=[6,24.6,70.1,105,126,13.2,19.7,22.49,28,41,49,56,63,69.3,72,80,89,95.4,109.3,116.7,121.5,122.15,124,128,130,131.45,132.5,135,139,145,147.2,47.36,108.28,126.91];
if(['clay','bare','stable'].includes(mode)) times=[6,24,70,105,126,137,144,122.15,130,131.6,133];
if(mode==='quad')times=[13.42,45.55,60.1,106.4,122.48,22.9,134.5,72.05];
if(mode==='film')times=[[16.8,124],[67,65],[114.7,263]].flatMap(([t,n])=>Array.from({length:n},(_,i)=>t+i/8));
if(mode==='under')times=Array.from({length:68},(_,i)=>126+i/8);
for(let i=0;i<times.length;i++)fs.writeFileSync(__dirname+'/'+version+mode+profile+i+'.jpg',Buffer.from(await p.evaluate(([t,l])=>{if(l){paint(t-.13,false);document.querySelector('#sacredLight').value=l};return paint(t)},[times[i],mode==='lightcheck'?[20,40,85,100][i%4]:0]),'base64'))
}finally{await b.close()}}
Promise.all((mode==='bench'?['wide','light','adaptive']:['film','resources','under'].includes(mode)?['wide']:['wide','portrait']).map(run)).catch(e=>{console.error(e);process.exit(1)})
