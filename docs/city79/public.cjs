const fs=require('fs'),{chromium}=require('playwright'),assert=require('assert/strict');
(async()=>{
const url=process.argv[2]||'https://madec01.github.io/Way/',out=process.argv[2]?'local':'public';
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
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
 if(out==='local')await p.route('**/city.bin',async r=>{await new Promise(ok=>setTimeout(ok,4200));await r.continue()});
 await p.goto(url+'#boss1');
 await p.waitForSelector('#start:enabled');
 const version=await p.evaluate(async()=>(await import('./release.js')).release);
 assert.equal(version,'V79');console.log(version,p.url());
 await p.evaluate(async()=>{
   const board=document.querySelector('#field'),{outputTime}=await import('./sync.js');
   window.hits=[];
   const times=[5.455,7.303,12.177,13.303,14.255,15.155,16.771,18.361];
   const proto=AudioBufferSourceNode.prototype,play=proto.start;
   proto.start=function(...args){
     const result=play.apply(this,args);
     if(Math.abs(this.buffer?.duration-147.454)<.1){
       const origin=args[0]-(args[1]||0);
       proto.start=play;
       const timer=setInterval(()=>{
         const now=outputTime(this.context)-origin;
         while(times[0]<now+.025){
           const target=times.shift();
           if(now-target>.55)continue;
           const x=target>15?71:target===13.303?355:497;
           for(const name of ['pointerdown','pointerup'])board.dispatchEvent(new PointerEvent(name,{pointerType:'touch',pointerId:72,clientX:x,clientY:target===13.303?196:226,button:0,bubbles:true}));
           window.hits.push([target,now,document.querySelector('#score').textContent]);
         }
         if(!times.length)clearInterval(timer);
       },12);
     }
     return result;
   }
 });
 await p.tap('#start');await p.waitForSelector('#pause');
 await p.waitForFunction(()=>parseFloat(document.getElementById('fill').style.width)>10.55);
 await p.screenshot({path:__dirname+'/'+out+'play.jpg'});
 console.log('hits',await p.evaluate(()=>[window.hits,document.querySelector('#score').textContent]));console.log('play',await p.evaluate(()=>[document.getElementById('fill').style.width,...meshCounts]));
 console.log('pause');await p.tap('#pause');await p.waitForSelector('#resume');await p.tap('#resume');await p.waitForTimeout(1400);console.log('pause');await p.tap('#pause');await p.waitForSelector('#exit');await p.tap('#exit');await p.waitForSelector('#start:enabled');
 console.log('home');await p.locator('#atelierTab').click();await p.locator('#openStudio').click();await p.waitForSelector('#studio[open]');
 await p.waitForFunction(()=>+document.getElementById('scrub').max>=147);
 for(const t of [19,22.49,24.6,70,105,121.6,122.15,126,130,131.6,135,145]){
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
 console.log('assets',await p.evaluate(()=>performance.getEntriesByType('resource').filter(a=>/city|music.mp3/.test(a.name)).map(a=>[a.name,a.decodedBodySize])));
 console.log(errors);assert.deepEqual(errors,[]);
 if(out==='local' && !fs.existsSync('../way/docs/city79/79barewide0.jpg'))return;await p.goto(url+'docs/city79/');await p.locator('#p').click();await p.locator('#scene').selectOption({index:2});
 await p.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
 await p.screenshot({path:__dirname+'/'+out+'gallery.jpg'});
}finally{await b.close()}
})()
