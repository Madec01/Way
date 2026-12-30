const {chromium}=require('playwright'),fs=require('fs');
const ver=process.argv[2];
async function play(profile){
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage']});
 try{
 const w=profile==='wide'?568:320;
 const p=await b.newPage({viewport:{width:w,height:888-w},serviceWorkers:'block',hasTouch:true});
 p.on('pageerror',console.error);p.on('console',m=>{if(/ERROR|sanctuaire|PROGRESS/.test(m.text()))console.log(m.text())});
 await p.addInitScript(()=>{
 localStorage.riftMode='normal';localStorage.riftCamera26='soft';
 let calls=0,tri=0,peak=0,prev=0;
 const proto=WebGL2RenderingContext.prototype;
 for(const name of ['drawElementsInstanced','drawArrays','drawArraysInstanced','compileShader','linkProgram']){
 const f=proto[name];proto[name]=function(...a){
 if(name.startsWith('draw')){calls++;tri+=name==='drawElementsInstanced'?a[1]*a[4]/3:a[2]*(a[3]||1)/3;return f.apply(this,a)}
 const now=performance.now();const ret=f.apply(this,a);peak=Math.max(peak,performance.now()-now);return ret}}
 window.rows=[];window.enter=()=>{calls=tri=0;return performance.now()};
 window.leave=(t,stamp,n)=>{let canvas=document.querySelector('#voyage');rows.push([t,stamp-prev,performance.now()-stamp,tri,calls,canvas.width,canvas.height,performance.memory?.usedJSHeapSize,peak,n,window.compact,window.played]);prev=stamp;
 if(rows.length%100===0)console.log('PROGRESS',t);
 if(t>=247.76)window.riftFinished78=true};
 });
 await p.route('**/rift.js',async r=>{const response=await r.fetch();
 let s=(await response.text()).replace("    session.tick(t - Number",`
    if(!window.events){
     const actions=[], vb={w:innerWidth,h:innerHeight};
     for(const [i,n] of session.notes.entries()){
      const tt=n.time,{x,y,r}=target(vb.w,vb.h,n,tt);
      actions.push([tt,'press',n.side,tt,i,x,y,r,vb]);
      if(n.kind==='cut'){
       const a=directionAngle(n.direction);
       actions.push([tt+.02,'move',i,tt+.02,x+42*Math.cos(a),y+42*Math.sin(a)]);
      }
      if(n.kind==='flow'){
       for(let u=tt+.06;u<n.end;u+=.06){
        const v=target(vb.w,vb.h,n,u);
        actions.push([u,'move',i,u,v.x,v.y]);
       }
      }
      const end=Math.max(tt+.035,n.end);
      actions.push([end,'release',i,end]);
     }
     window.events=actions.sort((a,b)=>a[0]-b[0]);window.played=0;
    }
    while(window.events[window.played]?.[0]<=t){
      const [at,op,...args]=window.events[window.played++];
      session.tick(at);session[op](...args)
    }
    window.lastScore=[session.points,session.best,session.notes.length];
    session.tick(t - Number`).replace('  render(lastDraw, session.notes','  const stamp=window.enter();render(lastDraw, session.notes').replace('stage ?? power, trails);','stage ?? power, trails);window.leave(t,stamp,session.notes.length);');
 if(profile!=='adaptive')s=s.replace('  paceFrame(t);',profile==='light'?'  if(!window.rows.length)for(let i=0;i<5;i++)paceFrame(i*.22);':'');
 await r.fulfill({response,body:s})});
 await p.route('**/tunnel.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('m.compact = panoramaOnly','window.compact=m.compact = panoramaOnly')})});
 await p.goto('http://localhost:44'+ver+'/#finalbattle',{timeout:150000});await p.waitForSelector('#start:enabled',{timeout:120000});
 const meta=await p.evaluate(()=>{let gl=document.querySelector('#voyage').getContext('webgl2');return [performance.now(),navigator.userAgent,gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),document.querySelector('#autoMotion').value,document.querySelector('#sacredLight').value]});
 await p.tap('#start',{timeout:100000});console.log('start',ver,profile,meta);
 await p.waitForFunction(()=>window.riftFinished78||window.rows.at(-1)?.[0]>247.75,null,{timeout:590000,polling:2000}).catch(e=>console.log(e));
 let result=await p.evaluate(()=>({rows,score:window.lastScore,assets:performance.getEntriesByType('resource').filter(a=>/sanctuary|music.mp3/.test(a.name)).map(a=>[a.name,a.duration,a.decodedBodySize])}));
 fs.writeFileSync(__dirname+'/play'+ver+profile+'.json',JSON.stringify({meta,...result}));console.log('end',profile,result.rows.length,result.rows.at(-1));
 }finally{await b.close()}
}
Promise.all(['wide','light','adaptive'].map(play)).catch(e=>{console.error(e);process.exit(1)});
