import test from 'node:test';
import assert from 'node:assert/strict';
import {stations,stateAt} from './stations91.js';
import {scene,frame} from './docs/fractures93/run/pass.mjs';
import {distance} from './docs/orpheon91/run/mounts.mjs';
import {tags,views} from './docs/orpheon91/run/events.mjs';
import {express,station,skylineVertex} from './metropolis.js';
import {conductor} from './couronne93.js';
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
  const supports=new Map(conductor.map(p=>[p.name,p]));
  supports.set('porter',{x:0,y:0,z:705.5485997935416});
  const found=new Set();
  for(let i=0;i<296;i++){
    const t=i/2,compact=i%2===0;
    render(t,compact?320:568,compact?568:320,compact,(m,M,x,y,z,r,yaw,mirror,fade,s)=>{
      const name=m.name.replace(/Low$/,'');
      assert.ok(m.pack.endsWith('93'));
      assert.ok(M.every(Number.isFinite));
      const p=supports.get(name);
      if(!p)return;
      assert.ok(Math.abs(x-p.x)<1e-6&&Math.abs(y-p.y)<1e-6);
      assert.ok(Math.abs(z+s.distance-p.z)<2e-5);
      assert.deepEqual([r,yaw,mirror],[1,0,1]);
      found.add(name);
    },compact);
  }
  assert.deepEqual(found,new Set(supports.keys()));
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
      const key=m.name.replace(/Low$/,'');
      (rows[key]??=[]).push([x,y,z,r,yaw,mirror,fade,M.slice()]);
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
    const compact=take(t,true,true);
    const full=take(t,true);
    for(const k of Object.keys(full.rows))if(k!=='belvedere')assert.deepEqual(compact.rows[k],full.rows[k]);
  }
});
test('Orphéon • profondeur réelle au contact et perspective des deux traversées',()=>{
  const measure=(id,t,at=t,v=views[0])=>{
    const [,w,h,steady]=v,f=frame(at,w,h,steady);
    const name=id==='maestro'?'cantor':'porter';
    const tag=name==='cantor'?j=>j>=8?4:j>=5?2:j>0?1:0:tags({kind:'porter',family:'heavy'},t);
    render(at,w,h,steady,(m,...args)=>f.draw(m,...args,m.name.replace(/Low$/,'')===name?tag:()=>0));
    return [1,2,4].map(i=>f.metrics(i));
  };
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
