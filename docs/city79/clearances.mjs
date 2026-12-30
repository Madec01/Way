// Run from the repository. Uses only Node's standard library and poseRig.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const { poseRig }=await import('file://'+process.cwd()+'/rig.js');
const root='tracks/boss1/city',geo=readFileSync(root+'.bin'),models=JSON.parse(readFileSync(root+'.json'));
for(const key of ['terrace','shell','flower','bugle']){
 for (const name of [key,key+'Low']) {
  const rigs=models[key].rigs,m=models[name];
  const channels=[...new Set(rigs.map(r=>r.channel))];
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  const pts=Array.from({ length:m.count },(_,i)=>{
    const j=m.start+12*i;
    return [12*geo[j+10],geo.readInt16LE(j)*.001,geo.readInt16LE(j+2)*.001,geo.readInt16LE(j+4)*.001];
  });
  const samples=2**channels.length+25;
  for(let k=0;k<samples;k++) {
    const mix=Object.fromEntries(channels.map((c,i)=>[c,k<25?k/24:((k-25)>>i)&1]));
    const pose=poseRig(rigs,mix);
    for(const [j,x,y,z] of pts) {
      for(let d=0;d<3;d++){
        const p=j+4*d;
        const c=pose[p]*x+pose[p+1]*y+pose[p+2]*z+pose[p+3];
        lo[d]=Math.min(lo[d],c);hi[d]=Math.max(hi[d],c);
      }
    }
  }
  console.log(JSON.stringify({name,channels,samples,lo,hi}));
  assert(lo[0]>=-4.321 && lo[1]>=-13.001 && lo[2]>=-3.001);
  assert(hi[0]<=4.321 && hi[1]<=21.8 && hi[2]<=3.72);
 }
}
