import {pont} from './pont91.js';
import {scenery,railwayDistance} from './metropolis.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as file} from 'node:fs';
import {performanceAt,station,plots,orchestraMesh,loadMetropolis} from './metropolis.js';
import {poseRig} from './rig.js';
import {strokes} from './city-score.js';

const read=f=>file('tracks/boss1/'+f);
const data=f=>JSON.parse(read(f+'.json'));
const score=data('orchestra'),motion=data('city-motion'),models=data('city'),bytes=read('city.bin');
const pose=(t,stable=false,live)=>performanceAt(score,motion,t,stable,live);
test('Orphéon • sections, offsets, index bounds and local joint trees',()=>{
  let end=0;
  for(const [name,m] of Object.entries(models)){
    assert.equal(m.start,end);
    assert.ok(m.count<65536&&m.length>0&&m.length%3===0);
    const rigs=models[m.source??name].rigs;
    assert.ok(rigs.length>0&&rigs.length<=48);
    for(const [i,j] of rigs.entries()){
      assert.ok(j.parent>=-1&&j.parent<i);
      assert.ok([1,25].includes(j.frames.length));
      for(const row of j.frames)assert.ok(row.length===12&&row.every(Number.isFinite));
    }
    for(let i=0;i<m.count;i++){
      const p=m.start+i*12;
      assert.ok(bytes[p+10]<rigs.length&&bytes[p+9]<10);
    }
    end=m.start+m.count*12;
    for(let i=0;i<m.length;i++)assert.ok(bytes.readUInt16LE(end+2*i)<m.count);
    end+=m.length*2;
    if(m.source)assert.ok(m.length<=models[m.source].length,name);
  }
  assert.equal(bytes.length,end);
  for(const p of plots)assert.ok(models[p.kind]);
  for(const p of ['director','iris','rotunda','atrium','escapement','viaductArch','viaductHarp','viaductExit','viaductEntry','shell','flower','terrace','bugle'])
    assert.equal(models[p+'Low'].source,p);
});
test('Orphéon • a single crossing at the conductor, axial bearing and deck clearance',()=>{
  const conductors=plots.filter(p=>p.kind==='director');
  assert.equal(conductors.length,1);
  const D=conductors[0];
  for(const name of ['director','directorLow']){
    const m=models[name],rig=models.director.rigs;
    for(const stable of [true,false]){
      for(const t of [122.15,128,131.6,134,144]){
        const s=pose(t,stable);
        const a=poseRig(rig,s);
        let near=Infinity,far=-Infinity,min=Infinity;
        for(let i=m.start;i<m.start+m.count*12;i+=12){
          const k=bytes[i+10]*12;
          const val=j=>a[k+j+3]+(a[k+j]*bytes.readInt16LE(i)+a[k+j+1]*bytes.readInt16LE(i+2)+a[k+j+2]*bytes.readInt16LE(i+4))/1000;
          if(Math.abs(val(0))>1.3)continue;
          const z=(D.z-s.distance-val(8))*s.depthScale;
          min=Math.min(min,val(4));near=Math.min(near,z);far=Math.max(far,z);
        }
        assert.ok(min>2.5&&isFinite(min));
        if(t===131.6)assert.ok(near<0&&far>0);
        else if(t<131.6)assert.ok(near>0);
        else assert.ok(far<0);
        console.log(name,stable,t,near,far,min);
      }
    }
  }
});
test('Orphéon • articulated gestures, ictus, relay, individual channels and resting phases',()=>{
  const {rigs}=models.director;
  for(const key of ['head','chest','prepare','conduct','call','spread','fan','coda','gaze']){
    const samples=[0,.35,.8,1].map(x=>poseRig(rigs,{[key]:x}));
    assert.ok(samples.some(s=>s.some((v,i)=>Math.abs(v-samples[0][i])>.002)),key);
  }
  for(const t of [...strokes,125.86])assert.equal(pose(t).conduct,.8);
  assert.equal(pose(122.15).fan,1);
  assert.ok(pose(129.53).call>.8);
  assert.equal(pose(147.4535).coda,1);
  assert.equal(score.drums.length,218);
  assert.equal(score.valves.length,147);
  for(const [i,[tick]] of score.drums.entries()){
    const k=i%2?'malletB':'malletA',t=tick/100;
    assert.equal(pose(t)[k],.875);
    assert.ok(pose(t-.03)[k]<.875&&pose(t+.011)[k]>.875);
    assert.equal(pose(t,false,[0])[k],0);
  }
  for(const t of [22.47,47,70,113,125.86,129.53]){
    const s=pose(t,false,[0,0,0,0,0,0]);
    for(const k of ['coil','impact','malletA','malletB','synth','spin','voice','keyboard','brass','strings','bass'])assert.equal(Math.abs(s[k]),0,k);
  }
});
test('Orphéon • two spatial signatures and deterministic seeks at all thresholds',()=>{
  for(const steady of [false,true]){
    const stamps=[0,16.9109,22.49,51,68,74,88.89,92.5832,120.2969,122.15,125.86,129.53,131.6,139.2,147.45];
    const expected=stamps.map(t=>pose(t,steady));
    for(const t of stamps)assert.ok(station(t-.001)<=station(t)&&station(t)<=station(t+.001));
    assert.equal(pose(22.49,steady).radial,0);
    assert.equal(pose(22.49,steady).openSky,0);
    assert.equal(pose(122.15,steady).openSky,1);
    assert.ok(pose(121.5,steady).openSky<.02);
    for(const fps of [30,60,120]){
      for(let f=0;f<=147*fps;f+=7){
        const s=pose(f/fps,steady);
        assert.ok(poseRig(models.director.rigs,s).every(Number.isFinite));
      }
      for(let i=stamps.length-1;i>=0;i--){
        pose(114,!steady);
        assert.deepEqual(pose(stamps[i],steady),expected[i]);
      }
    }
  }
});
test('Orphéon • live draw batches, LOD, direction of travel and disposal',async()=>{
  const keep=global.fetch;
  try{global.fetch=async f=>new Response(file(f));await loadMetropolis()}finally{global.fetch=keep}
  let n=0,seen=0,max=0;
  const bridge=data('pont91'),chief=pont.find(p=>p.kind==='director');
  const gl=new Proxy({
    createBuffer(){n++;return{}},deleteBuffer(){n--},createVertexArray(){n++;return{}},deleteVertexArray(){n--},
    drawElementsInstanced(_,count,type,offset,size){
      max=Math.max(max,size);assert.ok(size>0&&size<=14);
      if([bridge.director.length,bridge.directorLow.length].includes(count))seen+=size;
    }
  },{get:(o,k)=>o[k]??(()=>{})});
  const old=scenery.length;
  for(let i=0;i<32;i++)scenery.push({...plots.find(p=>p.kind==='blocks'),x:3,z:256});
  const city=orchestraMesh(gl);scenery.length=old;
  for(const steady of [true,false])for(const t of [22.49,66,88.89,91,109.1981,122.15,131.6,134,146,122.15])for(const low of [false,true]){
    seen=0;city.render({},city.at(t,steady),t,low);
    const dz=chief.z-railwayDistance(station(t));
    assert.equal(seen,Number(dz>=-chief.span&&dz<=230+chief.span));
  }
  assert.equal(max,14);city.dispose();assert.equal(n,0);
});
test('Orphéon • continuous bridge, clearance and moving trains across both mesh sets',()=>{
  assert.equal(new Set(plots.map(p=>[p.kind,p.x,p.y,p.z].join('/'))).size,plots.length);
  const bridge=plots.filter(p=>p.pass===3&&p.z>=150&&p.z<264);
  assert.deepEqual(bridge.map(p=>p.kind),['viaductEntry','viaductHarp','viaductArch','viaductExit']);
  for(const [i,p] of bridge.entries()){
    assert.equal(p.z-14.25,station(51)+i*28.5);
    assert.ok(p.span>14.25);
  }
  assert.equal(bridge.at(-1).z+14.25,station(88.89));
  for(const suffix of ['','Low']){
    for(const p of bridge){
      const m=models[p.kind+suffix];
      const joints=models[p.kind].rigs;
      for(let f=0;f<=24;f++){
        const mat=poseRig(joints,{malletA:f/24,malletB:1-f/24,trainPhase:f/24,shuttlePhase:1-f/24,harpPhase:f%2});
        let near=Infinity,far=-Infinity;
        for(let i=m.start;i<m.start+m.count*12;i+=12){
          const j=bytes[i+10]*12+8;
          const z=mat[j+3]+(mat[j]*bytes.readInt16LE(i)+mat[j+1]*bytes.readInt16LE(i+2)+mat[j+2]*bytes.readInt16LE(i+4))/1000;
          near=Math.min(near,z);far=Math.max(far,z);
        }
        assert.ok(Math.abs(near+14.25)<.002&&Math.abs(far-14.25)<.002,p.kind+suffix);
      }
    }
  }
});
