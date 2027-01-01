const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const env={W:393,H:852,lineY:600,land:false,total:()=>16,center:i=>i?295:98,
 tau:2*Math.PI,sin:Math.sin,cos:Math.cos,clamp:v=>Math.max(0,Math.min(1,v)),
 ease:v=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,v)))};
vm.runInNewContext(read('formes.js')+'\n'+read('atelier.js').match(/function twoD\(i,b\)\{[\s\S]*?\n\}/)[0],env);
let count=0;
for(const kind of ['infinity','ribbon'])for(const i of [0,1]){
 const check=(name,expected,fn,offset=0)=>{
  const trace=Array.from({length:101},(_,k)=>({...fn(k/100),b:k/25+offset}));
  env.id=()=>kind;
  assert.equal(env.matchGesture(trace,i,0),expected,kind+' '+i+' '+name);
  count++;
 };
 const model=(t,type=kind)=>{env.id=()=>type;return env.twoD(i,t*4)};
 for(const delay of [-.32,0,.4])check('réduit et décalé '+delay,true,t=>{
   const p=model(t**1.13);
   return {x:p.x*.62+34+Math.sin(31*t),y:p.y*.72+65+Math.cos(22*t)}
 },delay);
 check('immobile',false,t=>({x:40,y:20}));
 check('diagonale',false,t=>({x:t*85,y:t*120}));
 check('balayage',false,t=>({x:105*Math.sin(t*6.28),y:90}));
 check('cercle',false,t=>model(t,'orbit'));
 check('confusion S et huit',false,t=>model(t,kind==='ribbon'?'infinity':'ribbon'));
}
console.log(count+' essais de reconnaissance réussis.');
