import test from 'node:test';
import assert from 'node:assert/strict';
import {stations,stateAt} from './stations91.js';
import {scene} from './docs/orpheon91/run/pass.mjs';
import {distance,checkMounts,identify} from './docs/orpheon91/run/mounts.mjs';
import {observe,views} from './docs/orpheon91/run/events.mjs';
import {express,station,skylineVertex} from './metropolis.js';
import {poseRig} from './rig.js';
import {cues} from './orch89-score.js';
import {ensemble} from './ensemble.js';

const render=await scene();
const byId=id=>stations.find(s=>s.id===id);
test('Orphéon • distances développées une fois, ordres et prolongement de la voie',()=>{
  const times=[0,4.4685,22.47,22.49,35.383,37.2345,42.7653,51,53,56.17,58.94,60,66,68.17,70.94,71.15,72.32,74.3697,76.4,77,88.89,109.1981,118,122.15,125.86,129.53,131.6,135,147.45351];
  const expected=[0,38.48,222.86,223,293.45,315.60,391.40,510,520.74,553.16,580.06,591.79,649.70,671.55,705.55,707.75,722.37,744.10,761.67,766.08,852,999.87,1097.39,1155.58,1166.36,1176.27,1184,1195.57,1350.93];
  for(const [i,t] of times.entries())assert.ok(Math.abs(distance(t)-expected[i])<.011,t);
  assert.equal(station(131.6),392);
  assert.ok(express.every(p=>Number.isFinite(p.z)));
  assert.equal(stations.length,new Set(stations.map(p=>p.id)).size);
  assert.equal(stations.filter(p=>p.kind==='director').length,1);
  assert.ok(stations.filter(p=>p.kind==='rail').at(-1).z>distance(147.45351));
  assert.match(skylineVertex,/projectWorld\(vec2\(axis\*orchestraSpan,height\),depth\)/);
  assert.match(skylineVertex,/depth=\(base.z-p.z\)\*metro.x/);
});
test('Orphéon • toutes les matrices de support soumises, alternance de format et de LOD',()=>{
  const {best}=checkMounts(render,2);
  for(const [k,v] of Object.entries(best)){
    const eps=['origin','relativeDepth'].includes(k)?2e-5:k==='scale'||k==='yaw'?2e-7:1e-10;
    assert.ok(v.error<eps,k+' '+JSON.stringify(v));
  }
});
test('Orphéon • attaques distinctes conservées entre les images',()=>{
  assert.equal(cues.keyboard.filter(([t])=>t===42.7653).length,9);
  assert.equal(cues.strings.find(([t])=>t===74.3697).slice(1).filter(Boolean).length,4);
  assert.ok(cues.agile.some(([t])=>t===71.15));
  assert.ok(cues.heavy.some(([t])=>t===70.94));
  assert.ok(cues.heavy.some(([t,q])=>t===125.86&&q===100));
  assert.ok(cues.bass.some(([t])=>t===125.8432));
  assert.ok(cues.brass.some(([t,,q])=>t===129.5306&&q===30));
  assert.ok(ensemble.synth.some(([t])=>t===129535));
  assert.equal(stateAt(byId('place'),22.47,{}).arm0,0);
  assert.ok(render(22.489,568,320,false,()=>{}).radial<0);
  assert.equal(render(22.49,568,320,false,()=>{}).radial,0);
  assert.equal(stateAt(byId('retombée'),129.60,{}).blade0,0);
  assert.ok(stateAt(byId('souffle'),129.60,{}).blade0>0);
});
test('Orphéon • pause, accès direct, saut et cadence ne changent ni les riggings ni les distances',()=>{
  const take=(t,steady=false,compact=false)=>{
    const rows={};
    const s=render(t,steady?320:568,steady?568:320,steady,(m,M,x,y,z,r,yaw,mirror,fade,s)=>{
      const p=identify(m,x,y,z,s);
      if(!p||p.kind==='rail')return;
      assert.deepEqual(M,poseRig(m.rigs,stateAt(p,t,s)));
      rows[p.id]=[x,y,z,r,yaw,mirror,fade,M.slice()];
    },compact);
    return {d:s.distance,rows};
  };
  for(const t of [22.47,22.49,42.7653,70.94,74.3697,109.1981,122.15,125.86,129.53,131.6]){
    const a=take(t);
    for(const hz of [30,60]){
      take(t-1/hz);assert.deepEqual(take(t),a);
      take(t+1/hz,true,true);take(t+.3);
      assert.deepEqual(take(t),a);
    }
    assert.deepEqual(take(t,true,true),take(t,true));
  }
});
test('Orphéon • profondeur réelle au contact et perspective des deux traversées',()=>{
  const measure=(id,t,at=t,v=views[0])=>observe(render,byId(id),t,at,v).parts;
  const [before]=measure('marteau-transversal',68.17);
  for(const v of views){
    const [head,skin]=measure('marteau-transversal',70.94,70.94,v);
    assert.ok(head.seen>before.seen*4&&skin.seen>100);
    assert.ok(skin.frame>skin.seen,'la mailloche doit cacher une partie de la peau');
    const [face,left,right]=measure('maestro',125.86,125.86,v);
    assert.ok(face.seen>150&&Math.max(left.seen,right.seen)>250);
  }
  const [first]=measure('maestro',109.1981);
  const [reveal]=measure('maestro',122.15);
  assert.ok(first.seen<reveal.seen/4);
  assert.equal(measure('maestro',129.53,135)[0].seen,0);
});
