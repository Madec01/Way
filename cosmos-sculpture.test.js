import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {poseRig} from './rig.js';

function load(stem){
  const path='tracks/attraction2/'+stem;
  return {meta:JSON.parse(fs.readFileSync(path+'.json')),bytes:fs.readFileSync(path+'.bin')};
}
const eye=load('iris83'),partners=load('partners83');
const awake={upper:1,lower:1,unfold:1,gazeX:.5,gazeY:.5,bend:.5,glide:.5};
function positions(pack,name,s,channel){
  const m=pack.meta[name],rigs=pack.meta[m.source??name].rigs;
  const mats=poseRig(rigs,{...awake,...s});
  const result=[];
  for(let i=0;i<m.count;++i){
    const offset=m.start+12*i,joint=pack.bytes[offset+10];
    if(channel&&channel!==rigs[joint].channel)continue;
    const x=pack.bytes.readInt16LE(offset)/1000,y=pack.bytes.readInt16LE(offset+2)/1000,z=pack.bytes.readInt16LE(offset+4)/1000;
    for(let k=joint*12;k<joint*12+12;k+=4)
      result.push(mats[k]*x+mats[k+1]*y+mats[k+2]*z+mats[k+3]);
  }
  assert(result.length>0);
  return result;
}
function stroke(pack,name,a,b,channel){
  const p=positions(pack,name,a,channel),q=positions(pack,name,b,channel);
  let length=0;
  for(let i=0;i<p.length;i+=3)length=Math.max(length,Math.hypot(p[i]-q[i],p[i+1]-q[i+1],p[i+2]-q[i+2]));
  return length;
}
for(const lod of ['','Low']){
  test('Iris and petals respond on exported geometry '+lod,()=>{
    const check=(name,a,b,limit)=>assert.ok(stroke(eye,name+lod,a,b)>limit,name);
    check('core',{},{bass:1},.22);
    check('core',{},{kick:1},.55);
    check('orbits',{},{gyro:1},1);
    check('blades',{},{gazeX:1},.6);
    check('lids',{upper:0,lower:0},{},2);
    check('lids',{upper:0,lower:0,bud:1},{upper:0,lower:0,bud:1,bloom:1},3);
    check('lids',{bloom:1},{bloom:1,branch:1},.35);
    for(const state of [{},{split:1},{bloom:1,branch:1}]){
      check('blades',state,{...state,kick:1},.4);
      check('crown',state,{...state,kick:1},.4);
    }
    const play={gazeX:1,bass:1,upper:.56,lower:.4};
    assert.equal(stroke(eye,'lids'+lod,play,{...play,kick:1}),0);
    for(let i=0;i<7;++i){
      const active='sector'+i;
      assert.ok(stroke(eye,'crown'+lod,play,{...play,[active]:1},active)>.8);
      assert.equal(stroke(eye,'crown'+lod,play,{...play,[active]:1},'sector'+((i+1)%7)),0);
    }
    const aperture=kick=>{
      const p=positions(eye,'blades'+lod,{kick});
      let r=Infinity;
      for(let i=0;i<p.length;i+=3)r=Math.min(r,Math.hypot(p[i],p[i+1]));
      return r;
    };
    assert.ok(aperture(1)<aperture(0)-.12);
  });
  test('Partner extension and follow-through '+lod,()=>{
    for(const name of ['amethyst','aureole']){
      for(const ctrl of ['glide','wing','bend','fan']){
        assert.ok(stroke(partners,name+lod,{[ctrl]:0},{[ctrl]:1})>.33,name+' '+ctrl);
      }
    }
  });
}
