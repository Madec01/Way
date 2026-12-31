// Playwright-only ID pass. No debug surface in shipped game code.
const {chromium}=require('playwright'),fs=require('fs');
const out='docs/myboy/v105/';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:false,executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
   args:['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});
 try{
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-800))});
 await p.addInitScript(()=>{localStorage.riftCamera26='stable';localStorage.riftGraphics='lite';localStorage.riftMode='normal';sessionStorage.riftIdent='1';localStorage.riftPiano='off'});
 for(const file of ['rift.js','myboy-world.js','tunnel.js'])await p.route('**/'+file,async route=>{
  const r=await route.fetch();
  await route.fulfill({response:r,body:(await r.text()).replace('const scale = Math.min(1.45','const scale = window.idPass?1:Math.min(1.45')
    .replace('web.render(scene, camera);', 'if(window.idPass&&(film.width!==innerWidth||film.height!==innerHeight))web.setSize(innerWidth,innerHeight,false); web.render(scene,camera); window.pass={web,scene,camera,divas};')
    .replace("  render(lastDraw, session.notes,", `
    window.at105=t=>render(t,session.notes,[],false,world.beats,world.fx,world.spectrum,world.track,{power:0,extra:0});
    if(window.idPass)return;
    render(lastDraw, session.notes,`)
    .replace('    c.fillStyle=shade;c.fillRect(0,0,W,H);','    if(!window.idPass){c.fillStyle=shade;c.fillRect(0,0,W,H);}')
  });
 });
 await p.goto(process.argv[2]||'http://localhost:4798/#myboy');await p.waitForSelector('#start:enabled',{timeout:90000});
 await p.evaluate(()=>{if(headphones.open)headphones.close()});await p.waitForTimeout(500);
 await p.tap('#start');await p.waitForFunction(()=>window.pass&&window.at105);
 await p.evaluate(()=>{
  window.idPass=true;
  const {web,scene,camera,divas}=pass;
  const gl=web.getContext();
  let solo=0;
  divas.actors.forEach((g,i)=>{
    const mat=g.children[0].material;
    const compile=mat.onBeforeCompile;
    mat.customProgramCacheKey=()=> 'ids'+i;
    mat.onBeforeCompile=shader=>{
     compile(shader);
     shader.fragmentShader='uniform float bare;\n'+shader.fragmentShader;
     shader.uniforms.bare={get value(){return solo}};
     const pos=shader.fragmentShader.lastIndexOf('}');
     shader.fragmentShader=shader.fragmentShader.slice(0,pos)+`
       bool maskFace=lockUV.z<-.5&&faceCoord.z>.38;
       if (bare>.5&&!maskFace) discard;
       bool eye=abs(abs(faceCoord.x)-eyeX)<.34&&abs(faceCoord.y-8.48)<.17;
       bool lip=abs(faceCoord.x)<.47&&abs(faceCoord.y-${[7.674,7.617,7.651][i]})<.19;
       float code=maskFace?(eye?1.:lip?2.:0.):lockUV.z>.5?3.:4.;
       gl_FragColor=vec4((${30+i*32}.+code)/255.,2./255.,117./255.,1.);
      }`;
    };
    mat.needsUpdate=true;
  });
  window.capture=t=>{
    solo=0;
    at105(t);
    const {width:w,height:h}=gl.canvas;
    const W=field.width,H=field.height;
    const hud=field.getContext('2d').getImageData(0,0,W,H).data;
    const pixels=new Uint8Array(w*h*4);
    function ids(){
      const counts=Array.from({length:3},()=>Array.from({length:5},()=>[0,0]));
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      for(let j=0;j<w*h;j++){
        const k=4*j;
        if(pixels[k+1]!==2||pixels[k+2]!==117)continue;
        const id=pixels[k]-30, a=id>>5, b=id%32;
        if(a<0||a>2||b>=5)continue;
        const x=Math.floor((j%w+.5)*W/w),y=H-1-Math.floor((Math.floor(j/w)+.5)*H/h);
        counts[a][b][0]++;
        if(hud[(y*W+x)*4+3]>=128)counts[a][b][1]++;
      }
      return counts;
    }
    const visible=ids();
    const hidden=scene.children.filter(g=>g.visible&&!g.isLight);
    hidden.forEach(g=>g.visible=false);
    solo=1;
    const rows=[];
    for(const g of hidden){
      const i=divas.actors.indexOf(g); if(i<0)continue;
      g.visible=true;web.render(scene,camera);const base=ids()[i];
      const result=(rows[i]={});
      for(const [name,parts] of Object.entries({face:[0,1,2],eyes:[1],mouth:[2],hair:[3],body:[4]})){
        const add=(arr,k)=>parts.reduce((s,n)=>s+arr[n][k],0);
        result[name]=[name==='hair'||name==='body'?null:add(base,0),add(visible[i],0),add(visible[i],1)];
      }
      g.visible=false;
    }
    hidden.forEach(g=>g.visible=true);
    return {t,w,h,rows};
  };
 });
 const report={unit:'WebGL pixels, stable lite Normal without actions',keys:['isolated face in frame','visible after depth','covered by field alpha >= 0.5 of visible'],data:{}};
 for(const [width,height] of [[844,390],[390,844],[320,568]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(180);
   const rows=report.data[width+'x'+height]=[];
   for(const hit of [108210,32710,75850,162140])for(const offset of [-150,0,150]){
    const data=await p.evaluate(t=>capture(t),(hit+offset)/1000);
    if(data.w!==width||data.h!==height||data.rows.length!==(hit===32710?1:3)
        || data.rows.some(r=>!r.face[0]||!r.body[1]||r.face[2]>r.face[1])){
      throw Error('Invalid ID pass '+JSON.stringify(data));
    }
    if(hit===108210&&data.rows.some(r=>r.face[1]===r.face[2]))throw Error('Missing face in lake shot');
    rows.push(data);console.log(width,data.t,data.rows.map(r=>r.face.join('/')).join(' '));

   }
 }
 fs.writeFileSync(out+'masks.json',JSON.stringify(report,null,2)+'\n');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
