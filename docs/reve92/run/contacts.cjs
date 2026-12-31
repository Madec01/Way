// Identification buffer. Same camera, depth test and draw order as the game.
// No post-processing or notes. Counts measure the visible hand + contact device.
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl','--disable-software-rasterizer']});
 try{
 const p=await b.newPage({serviceWorkers:'block'});
 await p.route('**/cosmos.js',async route=>{
  const response=await route.fetch();
  const body=(await response.text())
  .replace('gl.clearColor(.048,.014,.028,1)','gl.clearColor(0,0,0,1)')
  .replace('function paint(t,width,height,m,w,h){','function paint(t,width,height,m,w,h){window.identities=[];')
  .replace('actor.place(',`gl.uniform4f(u.metal,identities.push([kind,side,x,y,z,size]),0,eye.pose.upper,eye.yaw);
   actor.place(`)
  .replace('color=vec4(c,1.);','color=vec4(carving==3.?metal.x/32.:0.,0.,0.,1.);');
  await route.fulfill({response,body});
 });
 await p.goto('http://127.0.0.1:4792/README.md');
 const summary=await p.evaluate(async()=>{
  const cosmos=await import('./cosmos.js'),{actions,accents}=await import('./theatre90.js');
  const times=[...new Set([3.8,4.39,10,...actions.filter(e=>e.at<119||e.at>122).map(e=>e.at),24.14379,34.1,56.076,56.82,82,94,96.9585,103.864,105,120,129.016,131,147.968,148.32,165.1192])].sort((a,b)=>a-b);
  const c=document.createElement('canvas'),gl=c.getContext('webgl2',{antialias:false});
  function program(vertex,frag){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,frag]]){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s);
    }
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return new Proxy({p},{get(o,k){return o[k]??gl.getUniformLocation(p,k)}});
  }
  await cosmos.loadCosmos();
  const stage=cosmos.cosmosMesh(gl,program,'#version 300 es\nvoid main(){gl_Position=vec4(0.);}', '#version 300 es\nprecision highp float;out vec4 a;void main(){a=vec4(1.);}',()=>null);
  const out=[];
  for(const [w,h] of [[568,320],[320,568]]){
   c.width=w;c.height=h;gl.viewport(0,0,w,h);
   const pix=new Uint8Array(w*h*4);
   for(const at of times)for(const t of [at-.27,at]){
    stage.render(t,w,h,{energy:{steady:true},compact:w===320},w,h);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pix);
    if(gl.getError())throw Error('GL');
    const contacts=identities.map(([kind,side,x,y,z,size])=>({kind,side,z,size,pixels:0,minX:w,minY:h,maxX:0,maxY:0}));
    for(let i=0;i<w*h;i++){
      const m=contacts[Math.round(pix[i*4]/8)-1];if(!m)continue;
      m.pixels++;const x=i%w,y=h-1-Math.floor(i/w);
      m.minX=Math.min(m.minX,x);m.minY=Math.min(m.minY,y);m.maxX=Math.max(m.maxX,x);m.maxY=Math.max(m.maxY,y);
    }
    out.push({w,t,at,contacts});
   }
  }
  return out;
 });
 fs.writeFileSync('docs/reve92/contacts.json',JSON.stringify(summary));
 console.log(summary.length,summary.filter(x=>x.t===x.at&&!x.contacts.some(c=>c.pixels)).map(x=>[x.w,x.t]));
 }finally{await b.close()}
})()
