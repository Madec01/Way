// Playwright, test-only synchronous frame sampling. Distinct from the RAF benchmark.
// node offline/verify123-variants.cjs http://localhost:4798/ /tmp/matrix.json
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const [base,out]=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:!process.env.DISPLAY,args:process.env.DISPLAY?['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']});
 const report={version:b.version(),errors:[],runs:[]};
 try{
  for(const [w,h,profile,reduced] of [[390,844,'lite',false],[640,360,'standard',false],[480,270,'ultra',false],[360,740,'auto',true]]){
   const p=await b.newPage({serviceWorkers:'block',viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
   p.setDefaultTimeout(180000);
   p.on('pageerror',err=>report.errors.push(String(err)));
   p.on('console',m=>{if(/Caldeira 3D indisponible|Shader Error|INVALID_|RIFT •|GL_INVALID|GL_FRAMEBUFFER/.test(m.text()))report.errors.push(m.text())});
   await p.addInitScript(choice=>{sessionStorage.riftIdent='1';localStorage.riftPiano='off';localStorage.riftGraphics=choice},profile);
   await p.route('**/rift.js',async route=>{
     const r=await route.fetch(),src=await r.text();
     await route.fulfill({response:r,body:src.replace('function frame() {',`function frame(){
       window.testRender123=async function(mode,solo,hand,short,cameraSetting,glow,evo) {
         const cache=window.cache119??={};
         const chart=cache[mode]??=await generated(mode);
         const sim=new (evo?EvolutionSession:Session)(solo?chart.soloNotes:chart.notes,undefined,chart.difficulty,solo,null,hand);
         cardinalFlows(sim.notes,.87);
         if(evo)sim.notes=evolve(sim.notes,{track:'myboy',difficulty:chart.variant||chart.difficulty,solo,hand,span:.87,start:0,end:chart.end});
         if(short)sim.notes=sim.notes.filter(n=>n.time>=finales.myboy.first);
         sim.checkRelays();if(evo)sim.prepare();
         localStorage.riftGlow100=String(glow);
         setCamera(cameraSetting);
         const attacks=sim.notes.filter(a=>a.kind==='tap'&&!a.evo);
         const busiest=attacks.reduce((winner,n)=>{
           const active=sim.notes.filter(a=>a.time-n.time<1.6 && a.end>n.time-.11).length;
           return active>winner.active?{active,n}:winner;
         },{active:0});
         const n=busiest.n;
         for(const a of sim.notes)if(a.end<n.time-.11)a.done=true;
         render(n.time,sim.notes,[],false,chart.beats,chart.fx,chart.spectrum,'myboy',{power:0,extra:0},trails);
         const point=target(innerWidth,innerHeight,n,n.time);
         const value=sim.press(n.side,n.time,1,point.x,point.y,point.r,{width:innerWidth,height:innerHeight})?.value;
         const film=document.getElementById('calderaScene');
         const gl=film.getContext('webgl2');
         return {mode,solo,hand,short,cameraSetting,glow,evo,active:busiest.active,time:n.time,count:sim.notes.length,value,glError:gl.getError(),visible:!film.hidden};
       };
       return;
     `)});
   });
   await p.goto(base+'#myboy');
   await p.waitForSelector('#start:enabled');
   await p.evaluate(()=>{if(headphones.open)headphones.close()});
   await p.tap('#start');await p.waitForFunction(()=>window.testRender123!=null);
   const item={w,h,profile,reduced,results:[]};report.runs.push(item);
   let i=0;
   for(const mode of ['accessible','normal','expert','rift','voyage']){
    for(const [hand,solo] of [[0,false],['quad',false],[0,true],['quad',true],[1,true],[-1,true]]){
     for(const evo of [false,true])for(const short of [false,true]){
       const camera=['immersive','off','stable','soft'][i%4];
       const glow=[20,85,100][i++%3];
       const r=await p.evaluate(args=>window.testRender123(...args),[mode,solo,hand,short,camera,glow,evo]);
       item.results.push(r);
       assert.equal(r.value,1);assert.equal(r.glError,0);assert.equal(r.visible,true);
     }
    }
   }
   await p.close();console.log(profile,item.results.length,'configurations');
   assert.deepEqual(report.errors,[]);
  }
 }finally{await b.close();fs.writeFileSync(out,JSON.stringify(report,null,2))}
})().catch(err=>{console.error(err);process.exitCode=1});
