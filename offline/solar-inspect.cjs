// Run from the repository root with node, Playwright and Chromium.
// Isolates actual GPU geometry (including both Low meshes) on one background.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.argv[2]||'/tmp';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage();
 await page.route('http://solar.local/**',async route=>{
   const name=path.resolve('.'+new URL(route.request().url()).pathname);
   if(name===process.cwd())return route.fulfill({contentType:'text/html',body:'<canvas width="300" height="340"></canvas>'});
   if(!name.startsWith(process.cwd()+'/'))return route.abort();
   await route.fulfill({path:name,contentType:name.endsWith('.js')?'text/javascript':'application/octet-stream'});
 });
 await page.goto('http://solar.local/');
 const report=await page.evaluate(async()=>{
  const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2');
  const {sacredVertex,sacredFragment}=await import('./sanctuary.js');
  const {rigMesh,poseRig}=await import('./rig.js');
  const common='#version 300 es\n'+(await(await fetch('voyage.js')).text()).split('const uniforms = `')[1].split('`')[0];
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,sacredVertex],[gl.FRAGMENT_SHADER,sacredFragment]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,common+src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u={};
  for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
   const k=gl.getActiveUniform(program,i).name.replace('[0]','');
   u[k]=gl.getUniformLocation(program,k);
  }
  gl.uniform2f(u.size,300,340);gl.uniform2f(u.camera,0,-1.92);gl.uniform3f(u.mainColor,.2,.3,.5);gl.uniform3f(u.accent,.75,.32,.13);
  gl.uniform4f(u.sacred,-1,0,1,.85);gl.uniform4f(u.metal,.89,.41,.13,1.2);
  gl.uniform4f(u.voices,.31,.52,.38,.16);gl.uniform1f(u.time,205);
  gl.enable(gl.DEPTH_TEST);gl.clearColor(.066,.036,.105,1);
  const bytes=await(await fetch('tracks/finalbattle/solar.bin')).arrayBuffer();
  const models=await(await fetch('tracks/finalbattle/solar.json')).json();
  const rig=rigMesh(gl,models,bytes);
  const images=[],keys={};
  for(const name of ['bust','guard','bustLow','guardLow']){
   const rigs=models[models[name].source||name].rigs;
   const jaw=rigs.findIndex(o=>o.name.startsWith('Mandible'));
   const skull=rigs.findIndex(o=>o.name.startsWith('Accent'));
   if(rigs[jaw].parent!==skull)throw Error('articulation');
   const m=models[name],vertices=new Uint8Array(bytes,m.start,m.count*12);
   let count=0;
   for(let i=10;i<vertices.length;i+=12)if(vertices[i]===jaw)count++;
   if(!count)throw Error('menton absent '+name);
   keys[name]={jawVertices:count,poses:[],samples:[]};
   // Compare joint values received by WebGL with the three intermediate
   // Blender frames 13, 25 and 37. The same test applies to both LODs.
   for(const phase of [.25,.5,.75]){
     const pose=Object.fromEntries(rigs.map(o=>[o.channel,phase]));
     const expected=poseRig(rigs,pose);
     rig.place(.06,.68,2.77,1,.54);
     rig.draw(u,name,pose,15);
     const received=[];
     for(let row=0;row<rigs.length*3;row++){
       const loc=gl.getUniformLocation(program,'joints['+row+']');
       received.push(...gl.getUniform(program,loc));
     }
     if(!received.every((x,i)=>Math.abs(x-expected[i])<1e-6))throw Error('Matrices GPU '+name);
     keys[name].samples.push({frame:1+48*phase,received});
   }
   for(const [kick,sing] of [[.18,0],[1,0],[.18,1],[1,1]]){
    const pose={turn:0,eyes:.87,brass:.45,kick,sing,lag:.18,bass:.09};
    const matrix=poseRig(rigs,pose);
    const local=rigs[jaw].frames[24*sing];
    const head=[...matrix.slice(skull*12,skull*12+12)];
    keys[name].poses.push({kick,sing,local,head,mandible:[...matrix.slice(jaw*12,jaw*12+12)]});
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    rig.place(.06,.68,2.77,1,.54);
    rig.draw(u,name,pose,15);
    images.push(canvas.toDataURL('image/png').split(',')[1]);
   }
  }
  rig.dispose();
  if(gl.getError()!==0)throw Error('WebGL');
  return {images,keys};
 });
 for(const {poses:p} of Object.values(report.keys)){
   assert.deepEqual(p[0].local,p[1].local);
   assert.deepEqual(p[2].local,p[3].local);
   assert.notDeepEqual(p[0].local,p[2].local);
   assert.deepEqual(p[0].head,p[2].head);
   assert.deepEqual(p[1].head,p[3].head);
   assert.notDeepEqual(p[0].head,p[1].head);
 }
 for(const [i,png] of report.images.entries())fs.writeFileSync(out+'/pose'+i+'.png',Buffer.from(png,'base64'));
 fs.writeFileSync(out+'/solar-jaws.json',JSON.stringify(report.keys,null,1));
 }finally{await browser.close()}
})()
