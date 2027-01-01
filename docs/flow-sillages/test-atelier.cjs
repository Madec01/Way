const {chromium}=require('playwright');(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
try{const p=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});p.on('pageerror',msg=>{console.error(msg);process.exitCode=1});await p.goto(require('node:url').pathToFileURL(process.argv[2]||require('node:path').join(__dirname,'index.html')).href);await p.evaluate(()=>ready);await p.waitForTimeout(100);
const res=await p.evaluate(()=>{
 const log=[],oy=720;
 for(let h of [false,true])for(let n=0;n<3;n++)for(const robot of [false,true]){
 half=h;rate=n;
 for(let i=0;i<items.length;i++){
    gesturePick(i);
    const hold=isRail()||isPath();
    if(robot)reset(true);
    else if(hold&&!relay())for(let k=0;k<2;k++)grab(k,k+1,center(k),oy);
    setState('run');
    for(let j=0;j<=total()*50;j++){
     beat=j/50;clock=beat*period();
     if(!robot){
      if(relay()){
        for(let k=0;k<2;k++){
           let contact=k===relaySide(beat)||Math.abs(beat-(Math.round((beat-1)/2)*2+1))<.09;
           let x=ideal(k,beat);
           if(contact){if(!touch[k])grab(k,k+1,x,oy);move(k,x,oy)}else if(touch[k])letGo(k)
        }
      }else if(hold)for(let k=0;k<2;k++){
       let q=isRail()?{x:targetX(k,beat),y:lineY}:twoD(k,beat);
       move(k,q.x,oy+(q.y-lineY)/1.34)
      }
      for(const n of script){
       if(n.b===beat){grab(n.i,2+n.i,center(n.i),oy);if(n.k==='cut')move(n.i,center(n.i)+55*n.d,oy-(n.d?0:55))}
       if(n.end===beat)letGo(n.i);
      }
     }
     grade(.02);if(j===65&&!h&&n===1&&!robot){draw();ui()}
    }
    if(pct()!==100)log.push([id(),pct(),robot,half,rate]);end()
 }
 }
 console.log('failures',log.length);
 gesturePick(11);setState('run');
 for(let i=0;i<=320;i++){beat=i/20;grade(.05)}
 log.push(['idle',pct()]);reset();return log
});
const assert=require('node:assert/strict');
assert.deepEqual(res,[['idle',0]]);
console.log('312 parcours simulés réussis. Aucun point sans appui au Relais.');
for(let [width,height] of [[320,568],[360,800],[800,360],[568,320]]){
await p.setViewportSize({width,height});await p.waitForTimeout(150);assert.deepEqual(await p.evaluate(()=>[W,H,document.body.scrollWidth,document.body.scrollHeight]),[width,height,width,height]);console.log(width,height,'OK')}
}finally{await browser.close()}})()
