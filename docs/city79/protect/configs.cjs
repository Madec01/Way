const run=require('./common.cjs'),fs=require('fs'),assert=require('assert/strict');
const [dir,file]=process.argv.slice(2);
run(async(ctx,origin,swap,errors)=>{
 const p=await ctx.newPage(),out=[];
 p.setDefaultTimeout(95000);
 await p.goto(origin+'#boss1');await p.waitForFunction(()=>window.probe?.level?.track==='boss1');
 for(const mode of ['accessible','normal','expert','rift','voyage']){
 for(const [hand,solo] of [['0',false],['0',true],['quad',false],['quad',true],['-1',true],['1',true]]){
 const width=out.length%2?320:568;
 await p.setViewportSize({width,height:888-width});
 const start=await p.evaluate(async({mode,hand,solo})=>{
 const r=probe;r.select.value=mode;await r.choose('boss1');r.hand.value=hand;r.hand.onchange();r.solo.checked=solo;
 document.querySelector('#fill').style.width='0%';
 await r.start();
 return [performance.now(),r.record(),r.session.notes.length];
 },{mode,hand,solo});
 await p.waitForFunction(()=>probe.state==='play'&&parseFloat(document.querySelector('#fill').style.width)>0.42);
 const stats=await p.evaluate(()=>[performance.now(),parseFloat(document.querySelector('#fill').style.width),document.querySelector('#voyage').getContext('webgl2').getError()]);
 assert.equal(stats[2],0);
 out.push({mode,hand,solo,width,key:start[1],notes:start[2],wallMs:stats[0]-start[0],audioSeconds:stats[1]*1.474535,gl:stats[2]});
 fs.writeFileSync(file,JSON.stringify({out,errors},null,1));
 await p.evaluate(()=>document.querySelector('#pause').click());await p.waitForSelector('#exit');await p.evaluate(()=>document.querySelector('#exit').click());await p.waitForSelector('#start:enabled');
 }}
 assert.deepEqual(errors,[]);
},dir,true)
