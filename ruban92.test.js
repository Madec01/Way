import test from 'node:test';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {ruban,theatreState} from "./ruban92.js";
import {animateEye} from "./iris89.js";
import {clavier,distance} from "./theatre90.js";
const root=new URL('tracks/attraction2/',import.meta.url);
const assets=JSON.parse(readFileSync(new URL('ruban92.json',root)));
const mesh=readFileSync(new URL('ruban92.bin',root));

function vertices(name,channels,visit,models=assets,bytes=mesh){
  const m=models[name],rigs=models[m.source??name].rigs;
  const pose=poseRig(rigs,channels);
  for(let i=0;i<m.count;i++){
    const p=m.start+i*12,k=bytes[p+10]*12;
    const x=bytes.readInt16LE(p)/1000,y=bytes.readInt16LE(p+2)/1000,z=bytes.readInt16LE(p+4)/1000;
    const f=j=>pose[j]*x+pose[j+1]*y+pose[j+2]*z+pose[j+3];
    visit(f(k),f(k+4),f(k+8),k/12,bytes[p+9]);
  }
}
const keys=t=>clavier(new Float32Array(23),t);
const eye=t=>animateEye({bass:.5},t);
const state=(t,side=0,rank=0)=>theatreState(t,side,rank,eye(t),keys(t));

test('Torsion réelle du mur gauche au plafond puis au plancher',()=>{
  const rig=assets.warp.rigs;
  for(let i=0;i<=24;i++){
    const [x,,,,y]=poseRig(rig,{twist:i/24});
    const angle=Math.PI-i*Math.PI/16;
    assert.ok(Math.hypot(-x-Math.cos(angle),-y-Math.sin(angle))<.001);
  }
});
test('Retournement complet et continu de chacune des huit touches',()=>{
  for(const rig of assets.tribune.rigs.filter(r=>r.channel.startsWith('roll'))){
    for(const [i,p] of rig.frames.entries()){
      const a=i/24*Math.PI*2;
      assert.ok(Math.hypot(p[0]-Math.cos(a),p[4]-Math.sin(a))<.001);
    }
  }
  assert.equal(state(149.8).roll0,0);
  assert.ok(state(150.4).roll0>.5);
  assert.equal(state(150.4,1,1).roll7,0);
  assert.equal(state(153.5,1,6).roll7,1);
});
test('Tribunes par quadrants, pression au kick, tension et relâchement final',()=>{
  assert.equal(state(147.968).unfold,0);
  assert.ok(state(148.30).unfold>.6);
  assert.equal(state(148.30,1).unfold,0);
  for(let side=0;side<4;side++){
    assert.equal(state(148.884,side,3).unfold,1);
    assert.ok(state(148.884,side,3).pressure>.999);
    assert.ok(state(149.13,side,3).pressure<.2);
    for(const t of [164.282,164.73,165.1192])assert.equal(state(t,side,3).pressure,1);
    assert.ok(state(165.61,side,3).pressure<.5);
  }
});
for(const lod of ['','Low']){
  test('Dégagement axial des pièces exportées '+lod,()=>{
    for(const name of ['tribune','ciliary','warp']){
      let min=100;
      for(let j=0;j<=32;j++){
        const p=state(147.968+j/32*.514);
        p.pressure=1;
        p.twist=j/32;
        for(let i=0;i<8;i++){p['key'+i]=1;p['roll'+i]=j/32}
        vertices(name+lod,p,(x,y)=>{min=Math.min(min,Math.hypot(x,y))});
      }
      assert.ok(min>2,name+' '+min);
    }
  });
  test('Stations, poses et regroupements identiques après recherche '+lod,()=>{
    function run(t){
      const draws=[];
      let mounts=[];
      const rig={
        place(...m){mounts.push(m)},
        draw(u,name,p){
          assert.ok(mounts.length>0&&mounts.length<=14);
          assert.ok(Object.values(p).every(Number.isFinite));
          assert.ok(assets[name]);
          draws.push({mounts,name,pose:{...p}});
          mounts=[];
        }
      };
      ruban({rig,t,d:distance(t),distance,low:!!lod,s:eye(t),keys:keys(t)});
      assert.equal(mounts.length,0);
      assert.ok(draws.length>0);
      return draws;
    }
    const a=run(148.32);
    for(let i=135;i<166.25;i+=.075)run(i);
    assert.deepEqual(run(148.32),a);
  });
}
