const run=require('../../cosmos83/perf/common.cjs'),fs=require('fs'),assert=require('node:assert/strict');
run(async(ctx,origin,_,errors)=>{
 const p=await ctx.newPage();p.setDefaultTimeout(155000);
 await p.setViewportSize({width:568,height:320});
 await p.addInitScript(()=>{
   localStorage.riftCamera26='stable';
   window.inventory={};
   const proto=WebGL2RenderingContext.prototype;
   for(const name of ['Buffer','VertexArray','Program','Texture','Framebuffer','Renderbuffer']){
     inventory[name]=0;
     for(const verb of ['create','delete']){
       const k=verb+name,fn=proto[k];
       proto[k]=function(...args){const result=fn.apply(this,args);if(this.canvas.id==='voyage'&&(verb==='create'?result:args[0]))inventory[name]+=verb==='create'?1:-1;return result};
     }
   }
 });
 await p.goto(origin+'#attraction2');
 await p.waitForFunction(()=>window.probe?.level?.track==='attraction2');
 await p.evaluate(()=>document.querySelector('#openStudio').click());
 await p.waitForSelector('#studio[open]');
 const log=await p.evaluate(async()=>{
   const r=probe;
   await (await import('./cosmos.js')).loadCosmos();
   await (await import('./metropolis.js')).loadMetropolis();
   const log=[];
   const el=document.querySelector('#scrub');
   const dest=document.querySelector('#monitor');
   const hash=async()=>{
     const data=dest.getContext('2d').getImageData(0,0,dest.width,dest.height).data;
     return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
   };
   for(const t of [58.602,147.968,103.864,56.076,58.602]){
    el.value=t;el.dispatchEvent(new Event('input'));
    log.push({t,hash:await hash(),...inventory});
   }
   for(let i=0;i<3;i++)for(const [track,t] of [['boss1',122.15],['finalbattle',210],['zen',45],['attraction2',52]]){
      const base=r.level;
      r.previewTunnel({...base,track},[],t);
      await new Promise(resolve=>requestAnimationFrame(resolve));
      r.previewTunnel({...base,track},[],t+.05);
      log.push({track,t,hash:await hash(),...inventory});
   }
   return log;
 });
 console.log(JSON.stringify({log,errors}));
 assert.equal(log[0].hash,log[4].hash);
 assert.ok(log[0].Buffer>0);
 const resources=row=>[row.Buffer,row.Program,row.Texture,row.VertexArray,row.Renderbuffer,row.Framebuffer];
 assert.deepEqual(log.slice(-4).map(resources),log.slice(-8,-4).map(resources));
 assert.deepEqual(errors,[]);
},'.',true);
