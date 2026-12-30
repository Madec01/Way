const run=require('./common.cjs'),fs=require('fs'),assert=require('assert/strict');
const [dir,file]=process.argv.slice(2);
run(async(ctx,origin,swap,errors)=>{
 const p=await ctx.newPage();await p.setViewportSize({width:568,height:320});
 p.on('dialog',d=>d.accept());
 await p.addInitScript(()=>{
   window.draws=[];
   const gl=WebGL2RenderingContext.prototype,draw=gl.drawElementsInstanced;
   gl.drawElementsInstanced=function(mode,count,type,offset,n){
     if(this.canvas.id==='voyage')draws.push(count);
     return draw.apply(this,arguments)
   }
 });
 await p.goto(origin+'#boss1');await p.waitForSelector('#start:enabled');
 await p.tap('#start');await p.waitForFunction(()=>parseFloat(document.querySelector('#fill').style.width)>0);await p.tap('#pause');await p.waitForSelector('#exit');await p.tap('#exit');await p.waitForSelector('#start:enabled');
 await p.locator('#atelierTab').click();await p.locator('#openStudio').click();await p.waitForSelector('#studio[open]');
 await p.waitForFunction(()=>+document.getElementById('scrub').max>=147);
 const scan=t=>p.evaluate(async t=>{
   window.draws=[];
   const slider=document.getElementById('scrub');
   slider.value=t;slider.dispatchEvent(new Event('input'));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   return {title:document.querySelector('#name').value,draws:[...new Set(window.draws)]};
 },t);
 const official=await scan(125);
 await p.locator('#audioInput').setInputFiles({name:'Atelier.mp3',mimeType:'audio/mpeg',buffer:fs.readFileSync(dir+'/tracks/boss1/music.mp3')});
 await p.waitForFunction(()=>document.querySelector('#name').value==='Atelier');
 const local=await scan(125);
 const bank=n=>Object.values(JSON.parse(fs.readFileSync(dir+'/tracks/boss1/'+n+'.json'))).map(m=>m.length);
 fs.writeFileSync(file,JSON.stringify({official,local,errors},null,2));
 assert(official.draws.length&&official.draws.every(x=>bank('city').includes(x)));
 assert(local.draws.length&&local.draws.every(x=>bank('bays').includes(x)));
 assert.deepEqual(errors,[]);
},dir)
