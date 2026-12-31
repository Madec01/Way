import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {galleryPose,cornice} from './loges90.js';

const root='./tracks/attraction2/loges90.';
const models=JSON.parse(readFileSync(root+'json'));
const data=readFileSync(root+'bin');
const names=['floor','box','stairs','keys','roof','bridge'];

test('Loges • les 12 touches et leurs renvois conservent leurs pivots indépendants',()=>{
  const rig=models.keys.rigs;
  const rest=poseRig(rig,galleryPose('keys',0,0,[],0,0,0,0));
  for(let i=0;i<12;i++){
    const notes=new Float32Array(12);
    notes[i]=1;
    const played=poseRig(rig,galleryPose('keys',0,0,notes,0,0,0,34));
    const moving=rig.filter((r,k)=>played.slice(k*12,k*12+12).some((v,j)=>v!==rest[k*12+j]));
    assert.deepEqual(moving.map(r=>r.channel),['note'+i,'note'+i]);
  }
});

test('Loges • dégagement du tunnel, des coins et des modules voisins pendant les bascules HD et Low',()=>{
  for(const name of names)for(const lod of ['','Low']){
    const m=models[name+lod],rig=models[name].rigs;
    assert.equal(m.source??name,name);
    assert.ok(rig.length<=48&&m.length<=(lod?1300:3000)*3,name);
    assert.equal(rig[0].frames.length,25);
    for(let frame=0;frame<=24;frame++)for(let k=0;k<8;k++){
      const notes=new Float32Array(12).fill((k>>1)&1);
      const state=galleryPose(name,frame/24,k&1,notes,k>>2,k>>2,k>>2,0);
      const a=poseRig(rig,state);
      // The walls must fit their own 90-degree sector even at different phases.
      for(let i=0;i<m.count;i++){
        const off=m.start+i*12,n=data[off+10]*12;
        const x=data.readInt16LE(off)*.001,y=data.readInt16LE(off+2)*.001,z=data.readInt16LE(off+4)*.001;
        const X=a[n]*x+a[n+1]*y+a[n+2]*z+a[n+3];
        const Y=a[n+4]*x+a[n+5]*y+a[n+6]*z+a[n+7];
        const Z=a[n+8]*x+a[n+9]*y+a[n+10]*z+a[n+11];
        if(!(X>-.36&&Math.abs(Y)<4&&(frame===0?3.85:4)+X>Math.abs(Y)&&Math.abs(Z)<4))
          assert.fail(JSON.stringify({name,lod,frame,k,i,X,Y,Z}));
      }
    }
  }
});

test('Loges • les poignets suivent les montants du clavier entre les images du retournement',()=>{
  for(const side of [-1,1])for(let i=0;i<=120;i++){
    const shift=i/120;
    const a=poseRig(models.keys.rigs,{flip:shift});
    const [x,y,z]=cornice(shift,1,side);
    const dx=x-(a[0]*.045+a[2]*side*3.69+a[3]);
    const dz=z-(a[8]*.045+a[10]*side*3.69+a[11]);
    assert.ok(Math.hypot(dx,y,dz)<.0001);
  }
});
