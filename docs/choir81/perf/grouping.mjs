// Cost of grouping, not a graphics benchmark. Run with node --expose-gc.
import fs from 'node:fs';
import {resolve} from 'node:path';
import {Session} from 'node:inspector/promises';
const root=resolve(process.argv[2]);
const read=name=>JSON.parse(fs.readFileSync(root+'/tracks/finalbattle/'+name+'.json'));
const {fx}=read('voyage.rift');
const choir=read('choir'),music=read('sacred');
const {flight,worlds}=await import(root+'/worlds.js');
const {tableau}=await import(root+'/sanctuary.js');
const {sequence}=await import(root+'/precinct.js');
const {solarRender,stalls}=await import(root+'/solar.js');
const out=[];
for(const steady of [true,false]){
 const zero=performance.now();
 const seats=stalls(fx,steady);
 const first=performance.now()-zero;
 const base=performance.now();
 sequence(fx,steady,true);
 const architecture=performance.now()-base;
 const times=Array.from({length:1924},(_,i)=>183.658+i/30);
 const poses=times.map(t=>tableau(music,choir,t,fx,steady));
 const z=times.map(t=>steady?5.4*t:flight(t,[],fx,worlds.finalbattle).distance);
 for(const low of [false,true]){
  let count=0,calls=0,instances=0,largest=0;
  const rig={place(){count++;instances++},draw(){largest=Math.max(largest,count);count=0;calls++}};
  const run=i=>solarRender(rig,null,poses[i],times[i],z[i],low,16/9);
  for(let n=0;n<times.length;n++)run(n);
  count=0;calls=0;instances=0;largest=0;
  const span=[];
  global.gc();
  for(let n=0;n<times.length;n++){
    const t0=performance.now();
    run(n);
    span.push(performance.now()-t0);
  }
  span.sort((a,b)=>a-b);
  if(largest>14)throw Error('batch overflow');
  const heap=new Session();
  heap.connect();
  await heap.post('HeapProfiler.startSampling',{samplingInterval:2048,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
  for(let n=0;n<times.length;n++)run(n);
  const {profile}=await heap.post('HeapProfiler.stopSampling');
  heap.disconnect();
  const sampled=profile.samples.reduce((a,b)=>a+b.size,0)/times.length;
  out.push({steady,low,seats:seats.length,firstSortMs:first,architectureSortMs:architecture,frames:times.length,groupMs50:span[962],groupMs95:span[1827],sampledBytesPerFrame:sampled,callsPerFrame:calls/times.length/2,instancesPerFrame:instances/times.length/2,maxBatch:largest});
 }
}
console.log(JSON.stringify({version:process.version,out},null,2));
