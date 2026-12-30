import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dance} from './ballet89.js';
import {animateEye} from './iris89.js';
import {motion,ballet} from './cosmos-motion.js';
import {socket} from './cosmos.js';
import {poseRig} from './rig.js';
import paths from './partners89-score.js';

const read=file=>JSON.parse(readFileSync('tracks/attraction2/'+file+'.json'));
const score=read('tides'),events=read('resonators'),pack=read('partners89');
function place(t,aspect=568/320,source=events){
  const s=animateEye(motion(score,t),t,score);
  const scene=ballet(s,aspect);
  // Dispatch by model name, not by a fragile slot index.
  scene.models.reverse();
  dance(scene,s,t,aspect,source);
  return ['amethyst','aureole','core'].map(n=>scene.models.find(r=>r.name===n));
}
test('V89 • 2 trajectoires Blender distinctes, corps cadrés et séparation des noyaux',()=>{
  for(const path of Object.values(paths)){
    assert.equal(path[0][0],0);
    for(let i=1;i<path.length;i++){
      assert.ok(path[i][0]>path[i-1][0]);
      assert.ok(path[i].every(Number.isFinite));
    }
  }
  for(const ratio of [568/320,1,320/568]){
    for(let frame=0;frame<1662;frame++){
      const [a,b,eye]=place(frame/10,ratio);
      for(const actor of [a,b]){
        const {x,y,z,scale}=actor;
        assert.ok(z>=6.6);
        assert.ok(Math.abs(1.55*x/z/ratio)<.94);
        assert.ok(Math.abs(.21+1.55*y/z)<.9);
        assert.ok(Math.hypot(x-eye.x,y-eye.y,z-eye.z)>3.3*eye.scale+1.4*scale,'eye '+frame);
      }
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>1.7*a.scale+2.4*b.scale);
    }
  }
});
test('V89 • continuité des attaches, reprise et poses communes aux deux qualités',()=>{
  for(const t of [40.88977,56.076,59.5,68,70.7,97.86262,103.864,125,147.968,150,166]){
    const first=place(t),next=place(t+.001);
    for(const [j,key] of ['A','B'].entries()){
      const root=first[j],m=pack[root.name],low=pack[root.name+'Low'];
      assert.equal(low.source,root.name);
      assert.ok(m.rigs.length<=48);
      const mats=poseRig(m.rigs,root.channels);
      assert.ok(mats.every(Number.isFinite));
      assert.deepEqual(mats,poseRig(m.rigs,place(t)[j].channels));
      const a=socket(m,root,'Tether '+key),b=socket(m,next[j],'Tether '+key);
      assert.ok(Math.hypot(...a.map((p,i)=>p-b[i]))<.16);
    }
  }
});
test('V89 • le motif aigu et le grave commandent des interprètes distincts, onde décalée de 41 ms',()=>{
  const keys=(note,t)=>place(t,1.77,{synth:[[90,.85,note,.31]],percussion:[]}).map(m=>m.channels);
  const high=keys(74,90),bass=keys(45,90);
  assert.ok(high[0].rise>bass[0].rise+.15);
  assert.ok(bass[1].rise>high[1].rise+.15);
  assert.notEqual(high[0].back0,high[0].back5);
  assert.ok(keys(74,90.34)[0].lash2>high[0].lash2);
  assert.ok(keys(45,90.34)[1].silk3>bass[1].silk3);
  assert.deepEqual(keys(74,91.6),keys(45,91.6));
});
