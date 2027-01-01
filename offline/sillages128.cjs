// Run against the local game. Synthetic contacts only, no inputs or debug hooks shipped.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const out=process.argv[2]||'/tmp/rift128',url='http://localhost:8000/';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 console.log('Chromium',browser.version());
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.addInitScript(()=>{sessionStorage.riftIdent='1';localStorage.riftPiano='off';localStorage.riftGraphics='lite';localStorage['rift.evolution.v1.myboy.normal.duo.pair.0.full']='500'});
 await p.route('**/practice-room.js',async route=>{
 const res=await route.fetch(),src=await res.text();
 await route.fulfill({response:res,body:src.replace('game.tick(master-',`
   if(guided)window.drive?.(game,run,master,w,h);
   game.tick(master-`).replace('const caption=',`
   window.metrics?.push(performance.now());
   window.game=game;
   const caption=`)});
 });
 await p.goto(url+'#finalbattle');
 await p.waitForSelector('#start:enabled',{timeout:90000});
 await p.evaluate(()=>{if(headphones.open)headphones.close()});
 await p.tap('#config');await p.tap('#train');
 await p.evaluate(async()=>{
   const {guide}=await import('./figures128.js'),{targetX}=await import('./rails128.js'),{ideal}=await import('./relay128.js');
   window.metrics=[];
   window.drive=(g,run,t,w,h)=>{
     const b=run.beat(t),k=g.kind;
     if(b<-.05||b>=run.total)return;
     for(let i=0;i<2;i++){
       let x,y=h*.71;
       if(g.relay){
        const hand=g.relay.hands[i],on=i===Number(Math.cos(b*Math.PI/2)<0)||Math.abs(b-1-Math.round((b-1)/2)*2)<.12;
        if(!on){if(hand)g.input('up',i,0,0,t);continue}
        x=ideal(i,b,w,h);
       }else if(['infinity','ribbon'].includes(k)){
         const u=Math.max(0,b%4/4);
         ({x,y}=guide(k,i,u,w,h));
         if(k==='infinity'){x+=13;y-=11;if(b>=4){x=w*(i?.69:.19)+u*70;y=h*.65}}
       }else x=targetX(k,i,b,w,h);
       g.input((g.relay||g).hands[i]?'move':'down',i,x,y,t);
     }
   }
 });
 for(const key of ['mirror','relay','ribbon','infinity']){
   await p.selectOption('#exerciseList',key);await p.tap('#retry');
   await p.evaluate(()=>metrics.length=0);
   for(const [j,delay] of [1150,1150,850,1020,1500].entries()){
     await p.waitForTimeout(delay);await p.screenshot({path:out+'/'+key+j+'.jpg'});
   }
   const result=await p.evaluate(()=>{
     const d=metrics.slice(1).map((t,j)=>t-metrics[j]).sort((a,b)=>a-b);
     return {fps:(metrics.length-1)*1000/(metrics.at(-1)-metrics[0]),p95:d[Math.floor(.95*d.length)],feedback:document.querySelector('#phraseFeedback').innerText};
   });
   console.log(key,JSON.stringify(result));
 }
 await p.tap('#trainingPause');await p.tap('#trainingPause');
 await p.selectOption('#exerciseList','mirror');await p.tap('#pace128');
 for(const [width,height] of [[320,568],[360,800],[800,360],[568,320]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(1400);
   await p.screenshot({path:out+'/screen'+width+'.jpg'});
 }
 await p.setViewportSize({width:390,height:844});
 await p.evaluate(()=>{window.drive=null});
 const keys=await p.locator('#exerciseList option').evaluateAll(nodes=>nodes.map(n=>n.value));
 for(const k of keys){
   await p.selectOption('#exerciseList',k);
   await p.waitForTimeout(170);
   assert.ok(await p.evaluate(()=>!!window.game));
   await p.screenshot({path:out+'/demo-'+k+'.jpg'});
 }
 console.log('Exercices ouverts en demi-vitesse',keys.length);
 await p.tap('#training header button');
 await p.tap('#start');await p.waitForSelector('#pause:visible');
 await p.waitForTimeout(4200);
 await p.touchscreen.tap(111,530);
 await p.screenshot({path:out+'/classique.jpg'});
 await p.tap('#pause');await p.tap('#resume');await p.waitForTimeout(1100);
 await p.tap('#pause');await p.tap('#exit');await p.waitForSelector('#start:enabled');
 assert.equal(await p.evaluate(()=>localStorage['rift.evolution.v1.myboy.normal.duo.pair.0.full']),'500');
 assert.deepEqual(errors,[]);
 console.log('Classique • retour, pause, reprise et record témoin OK');
 }finally{await browser.close()}
})();
