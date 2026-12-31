const fs=require('fs'),{chromium}=require('playwright'),assert=require('assert/strict');
(async()=>{
const track=process.env.TRACK||'attraction2',boss=track==='boss1';const url=process.argv[2]||'https://madec01.github.io/Way/',out=(url.startsWith('http:')?'local':'public')+track+(process.argv[3]||'');
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl','--disable-software-rasterizer','--autoplay-policy=no-user-gesture-required']});
try{
 const p=await b.newPage({viewport:{width:568,height:320},hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url())});
 p.on('console',m=>{if(/ERROR:|sanctuaire|décor de secours/.test(m.text()))errors.push(m.text())});
 p.setDefaultTimeout(95000);
 await p.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype,draw=proto.drawElementsInstanced;
   window.meshCounts=new Set();
   proto.drawElementsInstanced=function(m,count,t,o,n){meshCounts.add(count);return draw.apply(this,arguments)}
 });
 if(out==='local')await p.route('**/globe89.bin',async r=>{await new Promise(ok=>setTimeout(ok,4200));await r.continue()});
 await p.goto(url+'#'+(boss&&process.argv[3]?'voyage':track+(process.argv[3]||'')));
 await p.waitForSelector('#start:enabled');
 const version=await p.evaluate(async()=>(await import('./release.js')).release);
 assert.equal(version,'V93');console.log(version,p.url());
 console.log('difficulty',await p.inputValue('#difficulty'));assert.equal(await p.inputValue('#difficulty'), process.argv[3]?'voyage':'normal');
 await p.tap('#start');await p.waitForSelector('#pause');
 await p.waitForFunction(()=>parseFloat(document.getElementById('fill').style.width)>1.35);
 await p.screenshot({path:__dirname+'/'+out+'play.jpg'});
 console.log('play',await p.evaluate(()=>[document.getElementById('fill').style.width,...meshCounts]));
 console.log('pause');await p.tap('#pause');await p.waitForSelector('#resume');await p.tap('#resume');await p.waitForTimeout(1400);console.log('pause');await p.tap('#pause');await p.waitForSelector('#exit');await p.tap('#exit');await p.waitForSelector('#start:enabled');
 console.log('home');await p.locator('#atelierTab').click();await p.locator('#openStudio').click();await p.waitForSelector('#studio[open]');
 await p.waitForFunction(()=>+document.getElementById('scrub').max>=147);
 for(const t of boss?[22.49,40,55.55,70,95,118,122.15,126,133]:[4.39,40.89,56.076,58.77,103.864,105.5,147.968,148.884,166]){
   const [snap,counts]=await p.evaluate(async t=>{
      meshCounts.clear();
      const slider=document.getElementById('scrub');
      slider.value=t;slider.dispatchEvent(new Event('input'));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      return [document.querySelector('#monitor').toDataURL('image/jpeg',.92).split(',')[1],[...meshCounts]]
   },t);
   fs.writeFileSync(__dirname+'/'+out+t+'.jpg',Buffer.from(snap,'base64'));
   console.log(t,counts);
 }
 console.log('assets',await p.evaluate(()=>performance.getEntriesByType('resource').filter(a=>/93|foyer92|ruban92|soleil92|roue92|drape90|hands90|loges90|socket90|reefs83|tides|partners89|globe89|iris89|maestro89|orch89|music.mp3/.test(a.name)).map(a=>[a.name,a.decodedBodySize])));
 console.log(errors);assert.deepEqual(errors,[]);
}finally{await b.close()}
})()
