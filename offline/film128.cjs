// Validation only. Run after starting python3 -m http.server 8000.
// CDP drives real browser touch dispatch. The recording overlays contact
// locations from pointer events and the game's own feedback over its canvas.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const out=process.argv[2]||'/tmp/rift128';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-gpu']});
 try{
 const w=390,h=844;
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.addInitScript(()=>{sessionStorage.riftIdent='1';localStorage.riftGraphics='lite';localStorage.riftPiano='off'});
 await p.route('**/practice-room.js',async route=>{
 const res=await route.fetch(),src=await res.text();
 await route.fulfill({response:res,body:src.replace('function notify(i,ok,reason){','function notify(i,ok,reason){window.grades.push([i,ok,reason]);')
   .replace('previous=offset;', 'previous=offset;window.songBeat=()=>run.beat(now());')
   .replace('frame=requestAnimationFrame(draw);return;', 'window.capture?.();frame=requestAnimationFrame(draw);return;')});
 });
 await p.goto('http://localhost:8000/#finalbattle');await p.waitForSelector('#start:enabled',{timeout:90000});
 await p.evaluate(()=>{if(headphones.open)headphones.close()});
 await p.tap('#config');await p.tap('#train');
 const client=await p.context().newCDPSession(p);
 const dispatch=(type,points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 await p.evaluate(async()=>{
  const {ideal}=await import('./relay128.js'),{targetX}=await import('./rails128.js'),{guide}=await import('./figures128.js');
  const src=document.querySelector('#training canvas'),w=390,h=844;
  const pad=document.createElement('canvas'),c=pad.getContext('2d');pad.width=w;pad.height=h;
  const media=pad.captureStream(30),rec=new MediaRecorder(media,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3400000}),chunks=[];
  rec.ondataavailable=e=>chunks.push(e.data);
  window.save=()=>new Promise(resolve=>{rec.onstop=()=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob(chunks))};rec.stop()});
  const fingers=new Map();
  for(const name of ['pointermove','pointerdown','pointerup','pointercancel'])src.addEventListener(name,e=>{
    if(name==='pointermove'||name==='pointerdown')fingers.set(e.pointerId,[e.clientX,e.clientY]);else fingers.delete(e.pointerId);
  });
  window.grades=[];
  window.capture=()=>{
    if(!window.name128)return;
    const b=songBeat();
    if(rec.state==='inactive')rec.start();
    c.drawImage(src,0,0,w,h);
    c.textAlign='center';c.fillStyle='#bdacfe';c.font='bold 14px sans-serif';c.fillText('RIFT    /    SIMULATION À DEUX POUCES',w/2,36);
    c.fillStyle='white';c.font='bold 23px sans-serif';
    c.fillText(name128==='infinity'?(b<4?'Huit décalé':'Balayage de contrôle'):document.querySelector('#training strong').textContent,w/2,80);
    c.font='15px sans-serif';c.fillText(document.querySelector('#training output').textContent,w/2,122);
    document.querySelectorAll('#phraseFeedback span').forEach((e,i)=>{
      c.fillStyle=e.className==='hit'?'#86ffed':'#ffb485';c.fillText(e.textContent,w*(i?.75:.25),170);
    });
    for(const [x,y] of fingers.values()){
      c.beginPath();c.arc(x,y,16,0,Math.PI*2);c.fillStyle='#ffffff45';c.fill();c.strokeStyle='white';c.lineWidth=1.8;c.stroke();
    }
  };
  window.positions=()=>{
    const b=songBeat(),k=name128,pts=[];
    for(let i=0;i<2;i++){
      let x,y=h*(.71+.018*Math.sin(b));
      if(k==='relay'){
        if(i!==Number(Math.cos(b*Math.PI/2)<0)&&Math.abs(b-1-Math.round((b-1)/2)*2)>.15)continue;
        x=ideal(i,b,w,h);
      }else if(k==='infinity'){
        const u=Math.max(0,Math.min(1,b%4/3.58));
        ({x,y}=guide(k,i,u,w,h));x+=14;y-=15;
        if(b>=4){x=w*(i?.69:.19)+u*70;y=h*.65}
      }else x=targetX(k,i,b,w,h);
      pts.push({id:i+1,x,y});
    }
    return {b,pts};
  };
 });
 const report={};
 for(const [key,end] of [['mirror',6.25],['relay',5.04],['infinity',9.6]]){
   await p.selectOption('#exerciseList',key);
   await p.tap('#retry');
   await p.evaluate(k=>{window.grades=[];window.name128=k},key);
   let last=[];
   for(;;){
     const {b,pts}=await p.evaluate(()=>positions());
     if(b>=end)break;
     if(b<-.12){await p.waitForTimeout(20);continue}
     if(last.length>pts.length)await dispatch('touchEnd',last.filter(q=>!pts.some(a=>a.id===q.id)));
     else if(last.length<pts.length)await dispatch('touchStart',pts);
     else {dispatch('touchMove',pts).catch(e=>errors.push(e.message));await p.waitForTimeout(11)}
     last=pts;
   }
   await dispatch('touchEnd',[]);
   report[key]=await p.evaluate(()=>{window.name128='';return grades});
   console.log(key,report[key]);
 }
 const data=await p.evaluate(()=>save());
 fs.writeFileSync(out+'/contacts.webm',Buffer.from(data,'base64'));
 fs.writeFileSync(out+'/contacts.json',JSON.stringify(report,null,2));
 assert.deepEqual(errors,[]);
 assert.deepEqual(report.mirror.map(x=>x[1]),[true,true]);
 assert.deepEqual(report.relay.map(x=>x[1]),[true,true]);
 assert.deepEqual(report.infinity.map(x=>x[1]),[true,true,false,false]);
 }finally{await browser.close()}
})();
