const run=require('./common.cjs'),fs=require('fs'),assert=require('assert/strict');
const [dir,file]=process.argv.slice(2);
run(async(ctx,origin,swap,errors)=>{
 const p=await ctx.newPage();p.setDefaultTimeout(95000);const results=[];
 await p.addInitScript(()=>{
   window.draws=[];
   const gl=WebGL2RenderingContext.prototype;
   const draw=gl.drawElementsInstanced;
   gl.drawElementsInstanced=function(mode,count,type,offset,n){
     if(this.canvas.id==='voyage')window.draws.push(count);
     return draw.apply(this,arguments)
   };
 });
 await p.goto(origin+'#finalbattle');await p.waitForFunction(()=>window.probe?.level?.track==='finalbattle');
 const save=r=>{console.log(r);results.push(r);fs.writeFileSync(file,JSON.stringify({results,errors},null,1))};
 const click=id=>p.evaluate(id=>document.getElementById(id).click(),id);
 const run=async(track,mode='classic',quality='auto',cam='soft')=>{
   const begin=await p.evaluate(async({track,quality,cam,mode})=>{
     if(probe.level.track!==track)await probe.choose(track);
     for(const [id,val] of [['quality',quality],['autoMotion',cam]]){
       const el=document.getElementById(id);el.value=val;el.dispatchEvent(new Event('change'));
     }
     window.draws.length=0;
     document.getElementById('fill').style.width='0%';
     document.getElementById(mode==='zen'?'zen':'start').click();
   },{track,quality,cam,mode});
   await p.waitForFunction(()=>probe.state==='play'&&parseFloat(document.querySelector('#fill').style.width)>0);
   const item=await p.evaluate(()=>{
     const gl=document.querySelector('#voyage').getContext('webgl2');
     const c=document.querySelector('#field');
     return {id:probe.level.track,zen:document.body.classList.contains('zen'),health:gl?.getError(),glDraws:[...new Set(window.draws)],field:[c.width,c.height],progress:document.querySelector('#fill').style.width}
   });
   assert.equal(item.id,track);assert.equal(item.zen,mode==='zen');assert.equal(item.health,0);
   save({...item,quality,cam});
   await click('pause');await p.waitForSelector('#exit');await click('exit');await p.waitForSelector('#start:enabled');
 };
 await run('finalbattle');await run('boss1');await run('attraction2');await run('boss1','classic','auto','stable');
 await click('openStudio');await p.waitForSelector('#studio[open]');await p.waitForTimeout(1000);
 save({atelier:await p.locator('#studioLevel').evaluate(e=>e.options.length),track:await p.evaluate(()=>probe.level.track)});
 await p.waitForFunction(()=>+document.getElementById('scrub').max>=147);
 const seeks=[];
 for(const t of [16.4,70,125,70,122.15,125]){
 const f=await p.evaluate(async t=>{
  const slider=document.getElementById('scrub');
  slider.value=t;slider.dispatchEvent(new Event('input'));
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const monitor=document.getElementById('monitor');
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(monitor.toDataURL()));
  return {t:+slider.value,w:monitor.width,h:monitor.height,sha:Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')};
 },t);seeks.push(f);
 }
 save({seeks});
 await click('back');
 await run('boss1','classic','auto','off');await run('boss1','zen','lite','soft');
 await p.emulateMedia({reducedMotion:'reduce'});await p.reload();await p.waitForFunction(()=>window.probe?.level?.track==='boss1');
 await run('boss1','classic','auto','soft');
 for(const [id,kind] of [['free','live'],['pilot','chrono']]){
   await click(id);await p.waitForSelector('#stageGo');await click('stageGo');
   await p.waitForSelector('#stagePause');await p.waitForTimeout(800);
   if(kind==='chrono')await p.keyboard.press('Space');
   save({mode:kind,title:await p.locator('#stageBrand').textContent(),playing:await p.locator('#stagePause').isVisible()});
   await click('stagePause');await p.waitForSelector('#stageExit');await click('stageExit');
 }
 assert.deepEqual(errors,[]);
},dir,true)
