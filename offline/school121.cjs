// Expose lesson time in this browser only. Manual mode receives DOM pointer events.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const [base,dir,video]=process.argv.slice(2);
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:false,args:['--disable-accelerated-2d-canvas','--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});
try {
const p=await browser.newPage({serviceWorkers:'block',viewport:{width:720,height:480},hasTouch:true,isMobile:true});
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
await p.addInitScript(()=>{sessionStorage.riftIdent='1';localStorage.riftPiano='off';localStorage.riftGraphics='lite'});
await p.route('**/evo-school.js',async route=>{
 const r=await route.fetch();
 await route.fulfill({response:r,body:(await r.text()).replace('function animate(now){draw(now);',`
 window.preview=(t)=>{
  draw(origin+t*1000);
  const out=document.createElement('canvas'),g=out.getContext('2d');
  out.width=720;out.height=480;
  const bg=g.createRadialGradient(360,300,0,360,240,410);
  bg.addColorStop(0,'#2a225b');bg.addColorStop(1,'#080b18');g.fillStyle=bg;g.fillRect(0,0,720,480);
  g.textAlign='center';g.fillStyle='#92e8ff';g.font='bold 14px sans-serif';g.fillText('RIFT   /   EVOLUTION      •      DÉMONSTRATION AUTO',360,29);
  g.font='bold 27px sans-serif';g.fillStyle='white';g.fillText(pick.selectedOptions[0].text,360,66);
  g.font='20px sans-serif';g.fillText($('cue').textContent,360,100);
  g.drawImage(canvas,(720-w)/2,80);
  g.font='bold 16px sans-serif';g.fillStyle=status.style.color||'#c4e7ff';g.fillText(status.textContent,360,453);
  return out.toDataURL('image/jpeg',.95).split(',')[1];
 };
 window.trial=async()=>{
    const {perfectInputs}=await import('./offline/evolution-driver.js');
    const box=canvas.getBoundingClientRect();
    for(const e of perfectInputs(session.notes,w,h)){
      const pointer=new PointerEvent('pointer'+e.type,{pointerId:e.id,clientX:e.x+box.left,clientY:e.y+box.top,pointerType:'touch'});
      Object.defineProperty(pointer,'timeStamp',{value:origin+1000*e.t});
      canvas.dispatchEvent(pointer);
    }
    session.tick(6);
    return [pick.value,session.points,session.maxPoints,status.textContent,w,h];
 };
 function animate(now){`)});
});
await p.goto(base+'#finalbattle',{timeout:120000});
await p.waitForSelector('#start:enabled',{timeout:90000});await p.evaluate(()=>{if(headphones.open)headphones.close()});
await p.tap('#config');
assert.equal(await p.getAttribute('#originalChoice','aria-pressed'),'true');
await p.tap('#evolutionChoice');await p.screenshot({path:dir+'/menu.png'});
await p.tap('#tryEvolution');
await p.evaluate(()=>{preview(1.46)});
await p.screenshot({path:dir+'/lesson.png'});
const ids=await p.locator('#gestureName option').evaluateAll(list=>list.map(x=>x.value));
assert.equal(ids.length,12);
let frame=0;const report=[];
for(const [width,height] of [[720,480],[320,680]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(300);
 for(const id of ids){
  await p.selectOption('#gestureName',id,{force:true});
  await p.evaluate(()=>{slowDemo.click();normalDemo.click()});
  if(video && width===720){
    const instant=['cross','impact'].includes(id);
    const shots=await p.evaluate(count=>Array.from({length:count},(_,i)=>preview(i/20)),instant?50:98);
    for(let i=0;i<shots.length;i++){
      const buf=Buffer.from(shots[i],'base64');
      fs.writeFileSync('/tmp/lesson121/'+String(frame++).padStart(4,'0')+'.jpg',buf);
      if(i===(instant?32:id==='pulse'||id==='bounce'||id==='free'?31:49))fs.writeFileSync('/tmp/lesson121/card'+ids.indexOf(id).toString().padStart(2,'0')+'.jpg',buf);
    }
  }
  await p.evaluate(()=>attempt.click());const test=await p.evaluate(()=>trial());console.log(test);report.push(test);
 }
}
await p.evaluate(()=>{document.querySelector('[aria-label=Quitter]').click();originalChoice.click();document.querySelector('#trackSheet [data-close]').click()});
assert.match(await p.textContent('#config'),/Original/);
assert.equal(await p.evaluate(()=>Object.keys(localStorage).some(x=>x.includes('rift.evolution'))),false);
fs.writeFileSync(dir+'/school.json',JSON.stringify(report));
assert.deepEqual(errors,[]);assert.ok(report.every(r=>r[1]===r[2]&&r[1]>0));
}finally{await browser.close()}
})()
