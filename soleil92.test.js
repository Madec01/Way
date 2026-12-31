import test from 'node:test';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {eyeScore} from './iris89-score.js';
import {distance} from './theatre90.js';
import {soleil,stonePhase,solarPose,tilePhase} from './soleil92.js';

const root=new URL('tracks/attraction2/',import.meta.url);
const m=JSON.parse(readFileSync(new URL('soleil92.json',root)));
const buf=readFileSync(new URL('soleil92.bin',root));
const tones=new Set(eyeScore.petals.map(r=>r[0]));

test('three keystones invert and refit on the synth, grip tracks the last pin',()=>{
  const rig=m.voussure.rigs;
  for(const [i,t] of [22.7635,24.14379,23.22493].entries()){
    assert(tones.has(t));
    const k=rig.findIndex(r=>r.channel==='stone'+i)*12;
    const at=t=>poseRig(rig,{['stone'+i]:stonePhase(t,i)});
    assert(at(21.72829)[k+10]<-.95);
    for(const j of [3,7,11])assert(Math.abs(at(19)[k+j]-at(t)[k+j])<.001);
  }
  for(const t of [23.9,24,24.14,24.23,24.31]){
    let z,grip;
    soleil({rig:{place:(x,y,depth)=>z=depth,draw:()=>{}},t,d:distance(t),distance,hand:(...args)=>grip=args});
    const p=poseRig(rig,{stone1:stonePhase(t,1)}),k=rig.findIndex(r=>r.channel==='stone1')*12;
    assert(Math.abs(p[k+7]-.58-grip[4])<.001);
    assert(Math.abs(z-grip[6]-.66)<.001);
  }
});

test('each half launches independently and the restored sun meets the deck in one piece',()=>{
  for(const [side,t] of [[-1,58.602],[1,58.82946]]){
    assert.equal(solarPose(t,side,distance).flight,0);
    assert(solarPose(t+.01,side,distance).flight>0);
    const {station,flight}=solarPose(62.2,side,distance);
    const A=poseRig(m[side<0?'leftSun':'rightSun'].rigs,{flight});
    assert.equal(station,distance(65.49415));
    assert(Math.abs(A[3])<.001&&Math.abs(A[7]+2.94)<.001&&Math.abs(A[11])<.001);
    assert(A[0]>.999&&A[5]>.999&&A[10]>.999);
  }
});

test('all 16 rows land on synth phrases and the same tiles ascend again',()=>{
  for(let j=0;j<16;j++){
    const cue=[...tones].find(t=>tilePhase(t,j,0,-1)===17/24);
    assert(cue>61&&cue<69);
    for(const side of [-1,1])for(let i=0;i<6;i++){
      const landing=cue+.042*i+(side<0?0:.056);
      assert(Math.abs(tilePhase(landing,j,i,side)-17/24)<.00001);
      assert.equal(tilePhase(77,j,i,side),1);
    }
  }
});

test('packed vertices leave the axis clear through both LODs, even at subframes',()=>{
  for(const name of Object.keys(m)){
    const rigs=m[m[name].source||name].rigs;
    for(let i=0;i<=48;i++) {
      const pose=Object.fromEntries(rigs.map(r=>[r.channel,i/48]));
      assert(extent(name,pose)>1.65,name+' '+i);
    }
  }
});
function extent(name,pose){
 const {start,count}=m[name],a=poseRig(m[m[name].source||name].rigs,pose);
 let r=100;
 for(let p=start;p<start+12*count;p+=12){
   const k=buf[p+10]*12;
   const q=j=>a[k+j+3]+(a[k+j]*buf.readInt16LE(p)+a[k+j+1]*buf.readInt16LE(p+2)+a[k+j+2]*buf.readInt16LE(p+4))*.001;
   r=Math.min(r,q(0)**2+(q(4)-(name.startsWith("voussure")?.58:0))**2);
 }
 return Math.sqrt(r);
}
