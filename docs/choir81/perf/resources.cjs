const run=require('./common.cjs'),fs=require('fs'),assert=require('assert/strict');
const [dir,file]=process.argv.slice(2);
run(async(ctx,origin,swap,errors)=>{
 const p=await ctx.newPage(); p.setDefaultTimeout(155000);
 await p.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype;
   window.counts={};
   for(const name of ['Buffer','VertexArray','Program','Texture','Framebuffer','Renderbuffer']){
    counts[name]=0;
    for(const verb of ['create','delete']){
     const k=verb+name,fn=proto[k];
     proto[k]=function(...args){const result=fn.apply(this,args);if(verb==='create'?result:args[0])counts[name]+=verb==='create'?1:-1;return result};
    }
   }
   window.draws=[];
   const draw=proto.drawElementsInstanced;
   proto.drawElementsInstanced=function(mode,count,type,offset,n){
     if(this.canvas.id==='voyage')window.draws.push([count,n]);
     return draw.apply(this,arguments)
   };
 });
 await p.goto(origin+'#finalbattle');await p.waitForFunction(()=>window.probe?.level?.track==='finalbattle');
 const results=await p.evaluate(async()=>{
    const {render,prepareGame}=await import('./tunnel.js');
    const {loadSanctuary}=await import('./sanctuary.js');
    const {loadMetropolis}=await import('./metropolis.js');
    const {loadSentinels}=await import('./sentinels.js');
    await Promise.all([loadSanctuary(),loadMetropolis(),loadSentinels()]);
    const {instrumentalArrangement}=await import('./boss1.js');
    let levels={finalbattle:probe.level};
    for (const id of ['boss1','attraction2']){
      const [world,book]=await Promise.all(['voyage.rift','voices'].map(key=>fetch('tracks/'+id+'/'+key+'.json').then(r=>r.json())));
      levels[id]=instrumentalArrangement(world,book,'normal');
    }
    const before=JSON.stringify(levels);
    const gl=document.querySelector('#voyage').getContext('webgl2');
    const responses=[];prepareGame();
    const hex=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
    for(let i=0;i<3;i++)for(const id of ['finalbattle','attraction2','boss1']){
      const l=levels[id],t=id==='finalbattle'?233:88;
      draws.length=0; const begin=performance.now();
      render(t,l.notes,[],false,l.beats,l.fx,l.spectrum,id,{solarChoir:true,power:0,extra:0,symphony:id==='boss1'});
      const ms=performance.now()-begin;
      responses.push({i,id,t,ms,live:{...counts},calls:draws.length,limit:Math.max(...draws.map(d=>d[1]),0),errors:gl.getError(),heap:performance.memory?.usedJSHeapSize});
    }
    const el=document.getElementById('sacredLight'),camera=document.getElementById('autoMotion'),lights=[];
    const l=levels.finalbattle;
    let pre=[];
    for(const t of [9,40,60,78,94,105,124,134.66,150,180,183.657,194.28,205,214,224.5,232,241,247.759]){
      const special=(t===232);
      for(const [mode,v] of special?[['soft',85],['soft',Number(el.min)],['soft',40],['soft',Number(el.max)],['off',85],['stable',85],['immersive',85],['soft',85]]:[['soft',85]]){
        el.value=v;camera.value=mode;
        draws.length=0;
        render(t,l.notes,[],false,l.beats,l.fx,l.spectrum,'finalbattle',{viewportWidth:innerWidth,viewportHeight:innerHeight,solarChoir:true,power:0,extra:0});
        const data=new Uint8Array(gl.canvas.width*gl.canvas.height*4);
        gl.readPixels(0,0,gl.canvas.width,gl.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
        const err=gl.getError();
        const item={t,mode,v,w:gl.canvas.width,h:gl.canvas.height,tri:draws.reduce((n,[x,y])=>n+x*y/3,0),calls:draws.length,limit:Math.max(...draws.map(d=>d[1]),0),hash:await hex(data),err};
        (special?lights:pre).push(item);
      }
    }
    return {responses,pre,lights,immutable:before===JSON.stringify(levels),timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2')};
 });
 fs.writeFileSync(file,JSON.stringify({...results,errors},null,2));
 assert.deepEqual(errors,[]);assert.ok(results.immutable);
 for(const [i,r] of results.responses.entries()){
  assert.ok(!r.errors && r.limit<=14);
  if(i>=3)assert.deepEqual(r.live,results.responses[i-3].live);
 }
 for(const item of [...results.lights,...results.pre])assert.ok(!item.err&&item.limit<=14);
 assert.equal(results.lights[0].hash,results.lights.at(-1).hash);
 assert.ok(new Set(results.lights.filter(a=>a.mode==="soft").map(a=>a.hash)).size>=4);
 console.log('ok',file);
},dir,true)
