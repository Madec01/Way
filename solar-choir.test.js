import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poseRig,tableau} from './sanctuary.js';
import {rests,sequence} from './precinct.js';
import {cantorPose,eachSinger,stalls,stroke,solarRender} from './solar.js';
import {Euphoria} from './performance.js';
import {flight,worlds} from './worlds.js';

const asset=f=>readFileSync('tracks/finalbattle/'+f);
const data=f=>JSON.parse(asset(f+'.json'));
const music=data('sacred'),choir=data('choir'),models=data('solar');
const level=data('voyage.rift'),{fx}=level;
const at=(t,steady=false,live)=>tableau(music,choir,t,fx,steady,live);
const travel=(t,steady)=>steady?5.4*t:flight(t,[],fx,worlds.finalbattle).distance;
const sing=(t,group)=>cantorPose(at(t),t,group,0);
const bytes=asset('solar.bin');

test('Cour • independent pivots, geometry and Low fidelity',()=>{
  let end=0;
  for(const [name,m] of Object.entries(models)){
    assert.equal(m.start,end);
    assert.ok(m.count<65536&&m.length%3===0);
    const used=new Set();
    const rigs=models[m.source??name].rigs;
    assert.ok(rigs.length>0&&rigs.length<=48);
    for(const [i,r] of rigs.entries()){
      assert.ok(r.parent<i&&r.parent>=-1);
      assert.ok([1,25].includes(r.frames.length));
      for(const row of r.frames)assert.ok(row.length===12&&row.every(Number.isFinite));
    }
    for(let i=0;i<m.count;i++){
      const p=m.start+i*12;
      assert.ok(bytes[p+9]<=8&&bytes[p+10]<rigs.length);
      used.add(bytes[p+10]);
    }
    end=m.start+m.count*12;
    for(let i=0;i<m.length;i++)assert.ok(bytes.readUInt16LE(end+i*2)<m.count);
    end+=2*m.length;
    if(m.source)assert.ok(m.length<.6*models[m.source].length);
    if(!['bust','guard','wing','chorus'].includes(m.source??name))continue;
    const jaw=rigs.findIndex(r=>r.channel==='sing'),head=rigs[jaw].parent;
    assert.ok(used.has(jaw)&&used.has(head),name);
    assert.equal(rigs[head].channel,'kick');
    const pose=(kick,sing)=>poseRig(rigs,{kick,sing,lag:.18,eyes:.5});
    const slice=(a,i)=>a.slice(i*12,i*12+12);
    const [rest,hit,song,both]=[pose(.18,0),pose(1,0),pose(.18,1),pose(1,1)];
    assert.deepEqual(slice(rest,head),slice(song,head));
    assert.deepEqual(slice(hit,head),slice(both,head));
    assert.notDeepEqual(slice(hit,head),slice(rest,head));
    assert.notDeepEqual(slice(rest,jaw),slice(song,jaw));
    assert.notDeepEqual(slice(hit,jaw),slice(both,jaw));
    assert.notDeepEqual(slice(song,jaw),slice(both,jaw));
  }
  assert.equal(bytes.length,end);
});

test('Cour • 114 synchronized impacts and two independent vocal envelopes',()=>{
  const keys=choir.kicks.filter(([tick])=>tick>=18366);
  assert.equal(keys.length,114);
  assert.equal(keys.at(-1)[0],23690);
  for(const [stamp] of keys){
    const t=stamp/100;
    for(const rank of [0,1,2]){
      const phase=t=>stroke(choir.kicks,t,rank);
      assert.ok(phase(t)>phase(t-.008)&&phase(t)>phase(t+.008),stamp);
      assert.ok(phase(t-.076)<.18);
      assert.equal(stroke(choir.kicks,t,rank,0),.18);
    }
  }
  for(const t of [194.248,223.808]){
    const f=d=>sing(t+d,'chorus').kick;
    assert.ok(f(0)>f(-.03)&&f(.032)>f(0)&&f(.032)>f(.069));
  }
  for(let i=0;i<=6052;i+=5){
    const t=194.248+i*.001;
    for(const group of ['lead','chorus'])assert.equal(sing(t,group).sing,0);
  }
  for(const group of ['lead','chorus']){
    for(const t of [202,210,214,220.48,241])assert.ok(sing(t,group).sing>.1);
    for(const t of [227.6,229.4,247.76])assert.equal(sing(t,group).sing,0);
    assert.equal(cantorPose(at(241,false,[1,1,1,1,1,0]),241,group,1).sing,0);
    for(let t=237.25;t<=247.76;t+=.02)assert.equal(sing(t,group).kick,.18);
  }
  for(const t of [183.658,232,235.9]){
    assert.equal(sing(t,'lead').sing,0);
    assert.ok(sing(t,'chorus').sing>.54);
  }
  assert.ok(sing(245.5,'chorus').sing>.6);
  assert.ok(sing(245.5,'lead').sing<.06);
});

test('Cour • solar-only visibility, drop gates and six ibis flights',()=>{
  assert.deepEqual(rests,[[0,8],[42,50],[94,97],[137,175]]);
  for(const t of [0,41,97,145,176,183.657])eachSinger(at(t),t,travel(t),1,()=>assert.fail('premature assembly'));
  for(const [i,t] of [115,122,149,165,197,232].entries())assert.equal(at(t).order,i);
  for(const t of [63.658,104.904,183.658,194.248,223.808])assert.equal(at(t).gate,1);
  assert.equal(at(134.66).passage,null);
  assert.equal(at(183.658).fracture,0);
  assert.equal(at(220.48).closing,1);
  assert.equal(at(225.7).reveal,1);
  for(const [key,t] of [['shoulders',229.4],['arms',235.9],['wings',241],['coda',247.76]])assert.equal(at(t)[key],1);
  for(const steady of [false,true]){
    const list=stalls(fx,steady);
    for(const name of ['relic','relief','bearer','sibyl','pendulum','colossus','bust','guard','wing','chorus'])
      assert.ok(list.some(m=>m.name===name));
    for(const side of [-1,1])for(const src of ['lead','chorus'])
      assert.ok(list.some(m=>m.mirror===side&&m.source===src));
  }
});

test('Cour • real extra travel and projected singer coverage to the final sample',()=>{
  const score=data('voices').charts.rift.notes;
  const power=new Euphoria(level);
  for(const n of score)power.score(n.time,1);
  const windows=[183.658,189.84,193.82,194.248,194.28,200.3,201.36,201.56,202,210,211,214,220.48,
    223.18,223.808,223.84,225.7,227.6,229.4,229.48,235.9,236.9,241,245.5,246.4,247.52,247.76];
  const stamps=[...Array.from({length:642},(_,k)=>183.658+k*.1),
    ...windows.flatMap(t=>[t-.001,t,t+.001])].filter(t=>t>=183.658&&t<=247.76);
  for(const steady of [false,true]){
    const distance=travel(247.76,steady)+(steady?0:1744);
    for(const row of [0,1,2,3])for(const side of [-1,1]){
      const group=stalls(fx,steady).filter(m=>m.row===row&&m.mirror===side);
      assert.ok(group.at(-1).z>distance+108);
      assert.ok(group.every((m,i)=>!i||m.z-group[i-1].z<11.4));
    }
    assert.ok(sequence(fx,steady,true).some(a=>a.name==='citadel'&&a.z>distance+80));
    for(const aspect of [320/568,568/320]){
      for(const actual of steady?[false]:[false,true]){
        const min=[Infinity,Infinity],stamp=[0,0];
        for(const t of stamps){
          const z=travel(t,steady)+(actual?power.state(t).extra:0);
          const seen=[[],[]],rows=new Set();
          const s=at(t,steady);
          // Project the mid-face and reject centers clipped at the border, too
          // small or mostly behind nearer faces. The independent WebGL ID pass
          // also accounts for irregular silhouettes, ornaments, veil and HUD.
          eachSinger(s,t,z,aspect,(m,depth,opacity)=>{
            const r=m.scale;
            const d=depth-r*.45*Math.cos(m.yaw);
            if(m.role==='dais'||d<=0||opacity<.25||d>=87)return;
            const spread=Math.min(1.08,Math.max(.69,.54+.36*aspect));
            const width=aspect>1?568:320,height=888-width;
            const x=m.x-m.mirror*r*.45*Math.sin(m.yaw);
            const bend=.015*Math.sin((steady?.28:1)*t*.45+.03*d)*d;
            const u=width*.5+height*.74*(x*spread+bend)/d;
            const v=height*(.366-.74*(m.y-.12*r)/d);
            const radius=height*.74*r*.67/d;
            if(radius<3.6||u<3||u>width-3||v<4||v>height-4)return;
            const list=seen[Number(m.mirror>0)];
            if(list.some(f=>Math.hypot(u-f.u,v-f.v)<.86*f.radius))return;
            list.push({u,v,radius});
            rows.add(m.row);
          });
          assert.ok(seen[0].length&&seen[1].length,'sides at '+[t,z,aspect]);
          if(t<223.808)continue;
          assert.ok(rows.size>=3,'levels at '+[t,z,aspect]);
          for(const [i,group] of seen.entries())if(group.length<min[i]){
            min[i]=group.length;stamp[i]=t;
          }
        }
        console.log('Projected facial centers only', {steady,aspect,actual,min,stamp});
      }
    }
  }
});

test('Cour • batch limits, independent matrices and deterministic re-entry',()=>{
  let batch=0;
  let calls=[];
  const rig={
    place(){batch++},
    draw(u,name,pose,style){
      assert.ok(batch>=1&&batch<=14);
      assert.ok(models[name]);
      calls.push({batch,name,style,pose:style===19?null:pose});
      batch=0;
    }
  };
  const page=(t,steady,compact)=>{
    calls=[];
    solarRender(rig,null,at(t,steady),t,travel(t,steady),compact,1.78);
    assert.equal(batch,0);
    return calls;
  };
  for(const count of [14,15,28,29]){
    const cues=[];
    const plan=stalls(cues,false);
    const sample=plan.find(m=>m.name==='guard'&&m.row===0);
    plan.length=0;
    for(let i=0;i<count;i++)plan.push({...sample,z:8+i*.25});
    calls=[];
    solarRender(rig,null,{...at(205),fx:cues},205,0,false,1.78);
    assert.deepEqual(calls.filter(b=>b.style===15).map(b=>b.batch),count===14?[14]:count===15?[14,1]:count===28?[14,14]:[14,14,1]);
  }
  for(const t of [202,205,210,235.9,241]){
    for(const low of [false,true])for(const steady of [false,true]){
      const result=page(t,steady,low);
      const voices=new Set(result.filter(p=>p.style===15).map(p=>p.pose.sing));
      assert.equal(voices.size,2);
      if(low)assert.ok(result.every(p=>p.name.endsWith('Low')));
      for(const hz of [30,60,120]){
        for(const at of [247,193,t-27/hz,t-2/hz,t-1/hz])page(at,!steady,!low);
        assert.deepEqual(page(t,steady,low),result);
      }
    }
  }
});
