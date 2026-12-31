// node offline/contacts110.mjs [--bake]   (from repository root)
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createRobot,dances,planted} from '../robot110.js'
import {conduction} from '../cue110.js'
const read=name=>JSON.parse(fs.readFileSync('tracks/roboticdancebattle/'+name+'.json'))
const score=conduction(read('sync'),read('voyage.rift').beats)
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
const robots=await Promise.all([0,1,2].map(n=>createRobot(n)))
const mapped={12:'footR',33:'footL',24:'handR',45:'handL'}
const checks=[]
for(const [actor,start,end,clip,a,b] of dances){
 const r=robots[actor]
 for(const [index,intervals] of Object.entries(planted[clip])){
  const name=mapped[index],node=r.joints[name],pad=name.startsWith('foot')?.09:.0675
  const master=f=>start+(f-a)/(b-a)*(end-start)
  for(const [from,to] of intervals){
   // During crossfades neither clip has sole ownership of a contact.
   const first=Math.ceil(Math.max(start+.24,master(from))*120)
   const last=Math.floor(Math.min(end-.24,master(to))*120)
   if(last-first<2)continue
   let anchor,drift=0,clearance=0
   for(let j=first;j<=last;j++){
    const t=j/120
    r.pose(t,score(t))
    const contact=node.position.clone()
    contact.y-=pad
    contact.multiplyScalar(r.group.children[0].scale.x)
    anchor??=contact
    drift=Math.max(drift,contact.distanceTo(anchor))
    clearance=Math.max(clearance,Math.abs(contact.y))
   }
   assert(drift<.019&&clearance<.001)
   checks.push({clip,name,first,last,drift,clearance})
  }
 }
}
assert(checks.length>=20)
console.table(checks)
const sample=(r,t)=>{
 r.pose(t,score(t))
 return Object.fromEntries(Object.entries(r.joints).map(([name,node])=>[name,[
  ...node.position.toArray(),...node.quaternion.toArray(),...(node.userData.off?[0,0,0]:node.scale.toArray())
 ]]))
}
for(const r of robots){
 const times=[15.17,44.968,54.5,67.98,72.8,73.57,74.73,111.93,156.49,171.32]
 const saved=times.map(t=>sample(r,t))
 for(let i=times.length-1;i>=0;i--)assert.deepStrictEqual(sample(r,times[i]),saved[i])
}
assert(robots[1].joints.eyeR.userData.off)
assert.deepEqual(sample(robots[1],68),sample(robots[1],73.569))
assert.equal(JSON.stringify(sample(robots[2],147)),JSON.stringify(sample(robots[2],164)))
if(process.argv.includes('--bake')){
 for(const [i,r] of robots.entries()){
  const out=fs.openSync('/tmp/act'+i+'.jsonl','w')
  for(let n=[0,65,140][i]*24;n<=188.8*24;n++){
   fs.writeSync(out,JSON.stringify([1+5*n,sample(r,n/24)],(_,v)=>typeof v==='number'?Math.round(v*1e5)/1e5:v)+'\n')
  }
  fs.closeSync(out)
 }
}

// Both wrist centres must flank the ring in the shared carrier frame
// throughout the transfer, also if the timeline is sampled backwards.
for (const hz of [30,60,120]) {
 for(let i=0;i<=Math.floor(.19*hz);i++){
  const t=185.55-i/hz
  for(const [index,sign,yaw] of [[0,1,.36],[1,-1,-.39]]){
   const actor=robots[index]
   actor.pose(t,score(t))
   actor.group.rotation.y=yaw
   const grip=actor.hand(sign).applyQuaternion(actor.group.quaternion)
   assert(Math.abs(grip.x-sign*.81)<1e-6&&Math.abs(grip.y-1.24)<1e-6&&Math.abs(grip.z-.32)<1e-6)
  }
 }
}
