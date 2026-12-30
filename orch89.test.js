import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {orchestraPose} from './orch89.js';
import {cues} from './orch89-score.js';
const source=name=>readFileSync('tracks/boss1/'+name);
const models=JSON.parse(source('orch89.json')),bytes=source('orch89.bin'),orchestra=JSON.parse(source('orchestra.json'));
function vertices(mesh,id){
  const v=[];
  for(let i=mesh.start;i<mesh.start+12*mesh.count;i+=12){
    if(bytes[i+10]===id)v.push([0,2,4].map(j=>bytes.readInt16LE(i+j)*.001));
  }
  return v;
}
function y(m,i,[x,h,z]){
  const j=12*i+4;
  return m[j]*x+m[j+1]*h+m[j+2]*z+m[j+3];
}
for(const [name,instrument] of [['heavy','kicks'],['agile','drums']])for(const lod of ['','Low']){
  test('Contact physique et rebond '+name+lod,()=>{
    const {rigs}=models[name],mesh=models[name+lod];
    assert.deepEqual(cues[name].map(c=>c[0]),orchestra[instrument].map(c=>c[0]/100));
    for(let i=0;i<2;i++){
      const head=rigs.findIndex(r=>r.channel==='wrist'+i);
      const skin=rigs.findIndex(r=>r.name.startsWith('Peau'+i));
      const hammer=vertices(mesh,head),membrane=vertices(mesh,skin);
      // The tip vertex lies in the centre of the octagonal top plate,
      // not merely level with an unrelated point in another drum.
      const centre=i===0?-1.23:1.23;
      const frame=poseRig(rigs,orchestraPose(cues[name][i][0],-1,name));
      const world=id=>v=>[0,4,8].map(row=>{
        const j=12*id+row;
        return frame[j]*v[0]+frame[j+1]*v[1]+frame[j+2]*v[2]+frame[j+3];
      });
      assert.ok(hammer.map(world(head)).some(([x,h,z])=>Math.hypot(x-centre,h+1.26,z-1.12)<.001));
      const rim=membrane.map(world(skin)).filter(([x,h,z])=>Math.abs(h+1.26)<.001);
      for(const sx of [-1,1])for(const sz of [-1,1])
        assert.ok(rim.some(([x,h,z])=>(x-centre)*sx>.1&&(z-1.12)*sz>.1));
      const gap=t=>{
        const m=poseRig(rigs,orchestraPose(t,-1,name));
        return Math.min(...hammer.map(v=>y(m,head,v)))-Math.max(...membrane.map(v=>y(m,skin,v)));
      };
      for(let j=i;j<cues[name].length;j+=2){
        const [t]=cues[name][j];
        const gapAtImpact=gap(t);
        assert.ok(Math.abs(gapAtImpact)<.001,t+' s '+gapAtImpact);
        assert.ok(gap(t-.09)>.12&&gap(t+.09)>.12,t+' s sans levée ou retour');
        for(let q=-50;q<=120;q+=10)assert.ok(gap(t+q*.001)>=-.001,t+' s '+q+' ms');
      }
    }
  });
}
test('25 leviers, accords, sommier non tonal et injonctions indépendantes',()=>{
  assert.equal(new Set(cues.keyboard.map(a=>a[2])).size,25);
  const t=42.7653, keys=orchestraPose(t,1,'keyboard');
  const played=cues.keyboard.filter(([a])=>a===t);
  assert.ok(played.length>=6);
  for(const [,,id] of played)assert.ok(keys['note'+id]>.65);
  assert.ok(!keys.note23);
  const intro=orchestraPose(35.383,1,'keyboard');
  assert.ok(intro.register>.2&&!Object.keys(intro).some(k=>k.startsWith('note')));
  for(const cueset of Object.values(cues)){
    assert.equal(new Set(cueset.map(r=>r[0]+' '+r[2])).size,cueset.length);
    for(let i=1;i<cueset.length;i++)assert.ok(cueset[i][0]>=cueset[i-1][0]);
  }
});
test('Tenue, appels, silences, libération des cordes',()=>{
  for(const t of [115,122.15,125.86,128])assert.equal(orchestraPose(t,-1).inflate,0);
  assert.ok(orchestraPose(129.5306,1).inflate>.1);
  assert.ok(orchestraPose(1.7,-1).inflate>.5);
  assert.ok(orchestraPose(1.7,-1).low0>.3);
  assert.ok(orchestraPose(42.7653,1).pluck>.2);
  assert.equal(orchestraPose(147,1).pluck,0);
});
test('Déterminisme sur les deux drops et continuité de la banque de poses',()=>{
  for(const model of Object.values(models).filter(m=>m.rigs)){
    assert.ok(model.rigs.length<=48);
    model.rigs.forEach((g,i)=>assert.ok(g.parent<i));
  }
  for(const time of [22.49,122.15])for(const t of [time-.001,time,time+.001]){
    const a=orchestraPose(t,-1);
    for(let j=0;j<20;j++)orchestraPose(t+3-j*.2,-1);
    assert.deepEqual(orchestraPose(t,-1),a);
    assert.ok(Object.values(a).every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  }
});
