import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EvolutionSession} from './evolution-session.js';
import {names,evoCenter,evoMarkers,dropAt} from './evo.js';
import {target} from './orbs.js';
import {perfectInputs,drive} from './offline/evolution-driver.js';

const w=390,h=840;
function fixture(evo,overrides={}) {
  const pair=['magnetic','wave','impact','cross','breach'].includes(evo);
  const kind=evo==='charge' ? 'hold' : evo==='cross' ? 'cut' :
    ['impact','bounce','pulse'].includes(evo) ? 'tap' : 'flow';
  const base={time:2,end:['hold','flow'].includes(kind)?4:2,kind,evo,group:evo,pair,side:-1,
    direction:'up-left',turns:-1,thumb:.87,...overrides};
  const notes=[base];
  if (base.pair) notes.push({...base,side:1,direction:'up-right'});
  if (['bounce','pulse'].includes(evo)) {
    const times=[2,2.38,2.79],sides=[-1,evo==='bounce'?1:-1,-1];
    return times.map((time,index)=>({...base,side:sides[index],time,end:time,times,index,countHits:3,sides}));
  }
  return notes;
}
function make(notes) {
  const feedback=[];
  const s=new EvolutionSession(notes,(n,t,v)=>feedback.push({n,t,v}));
  s.verdicts=feedback;
  return s.prepare();
}
function run(notes,adjust=e=>e,hz=60) {
  const s=make(notes);
  const events=adjust(perfectInputs(s.notes,w,h,hz)).sort((a,b)=>a.t-b.t);
  let frame=0;
  for (const e of events) {
    while (frame/hz<e.t) s.tick(frame++/hz);
    drive(s,e,w,h);
  }
  s.tick(10);
  s.tick(10);
  assert.ok(s.notes.every(n=>n.done && n.diagnostic));
  assert.equal(s.verdicts.length,s.maxPoints/1000);
  return s;
}
for (const evo of Object.keys(names)) {
  test(evo+' · réussite, cadence, ordre, timing, interruption, annulation',()=>{
    const notes=fixture(evo);
    for (const hz of [30,60,120]) {
      const s=run(notes,list=>list.reverse(),hz);
      assert.equal(s.points,s.maxPoints,s.notes.map(n=>n.diagnostic).join(' / '));
      assert.equal(s.combo,s.maxPoints/1000);
    }
    const late=run(notes,list=>list.map(e=>({...e,t:e.t+.3})));
    assert.ok(late.points<late.maxPoints);
    const s=make(notes);
    const events=perfectInputs(s.notes,w,h);
    drive(s,events[0],w,h);
    const rewind=s.interrupt(events[0].t+.01);
    assert.ok(rewind<=events[0].t+.01);
    for(const e of events) drive(s,e,w,h);
    assert.equal(s.points,s.maxPoints);
    const canceled=make(notes);
    drive(canceled,events[0],w,h);
    canceled.cancel(events[0].id,events[0].t+.001);
    canceled.tick(10);
    if(notes[0].kind!=='tap')assert.equal(canceled.points,0);
    const outside=run(notes,list=>list.map(e=>({...e,x:0,y:0})));
    assert.equal(outside.points,0);
  });
}

test('Pulse · aucun double clic, mouvement ou appui simultané ne retape',()=>{
  const s=run(fixture('pulse'),list=>list.filter(e=>e.type==='down'));
  assert.equal(s.points,1000);
  const same=run(fixture('pulse'),list=>list.map(e=>({...e,id:7})));
  assert.equal(same.points,3000);
  const bounce=run(fixture('bounce'),list=>list.filter(e=>e.id!==2));
  assert.equal(bounce.points,2000);
  assert.equal(bounce.combo,1);
});

test('Orbitale · sens inverse, centre, immobilité, spirales et plusieurs tours',()=>{
  for (const turns of [-2,-1,-.5,.5,1,2]) {
    const notes=fixture('orbital',{turns,spiral:true});
    const c=evoCenter(w,h,notes[0]);
    assert.equal(run(notes).points,1000);
    assert.equal(run(notes,list=>list.map(e=>({...e,x:2*c.x-e.x}))).points,0);
    assert.equal(run(notes,list=>list.map(e=>e.t>2.8 && e.t<3.2 ? {...e,...c}:e)).points,0);
  }
});

test('Trajets · un contact immobile ou des données absentes ne complètent jamais la figure',()=>{
  for (const evo of ['orbital','vibrato','flowPulse','magnetic','wave','free','breach']) {
    const n=fixture(evo);
    const stationary=run(n,list=>list.map(e=>({...e,...target(w,h,e.n,e.n.time)})));
    assert.equal(stationary.points,0,evo);
    const sparse=run(n,list=>list.filter(e=>e.type!=='move'));
    assert.equal(sparse.points,0,evo);
  }
  const straight=run(fixture('vibrato'),list=>list.map(e=>({...e,x:evoCenter(w,h,e.n).x})));
  assert.equal(straight.points,0);
});

test('Libre · deux chemins arbitraires et un repère manqué sans perte des suivants',()=>{
  const notes=fixture('free');
  for(const sign of [-1,1]) {
    const s=run(notes,list=>list.map(e=>({...e,x:e.x+sign*68*Math.sin(e.t*Math.PI*2)})));
    assert.equal(s.points,1000);
  }
  for(const evo of ['free','flowPulse']) {
    const s=run(fixture(evo),list=>list.map(e=>Math.abs(e.t-3)<.24 ? {...e,x:300}:e));
    assert.ok(s.points>0 && s.points<1000);
    assert.deepEqual(s.notes[0].hits,[true,false,true,true]);
  }
});

test('Charge · la sortie est volontaire et porte le plus de points',()=>{
  for(const offset of [-.24,.24]) {
    const s=run(fixture('charge'),list=>list.filter(e=>e.type!=='move').map(e=>e.type==='up'?{...e,t:e.t+offset}:e));
    assert.equal(s.points,0);
    assert.equal(s.notes[0].diagnostic,offset<0?'Trop tôt':'Trop tard');
  }
  assert.equal(run(fixture('charge'),list=>list.filter(e=>e.type!=='up')).points,0);
});

test('Accords · pas de deuxième pouce, mauvais sens, ou contacts désynchronisés',()=>{
  for(const evo of ['impact','cross','magnetic','wave','breach']) {
    assert.equal(run(fixture(evo),list=>list.filter(e=>e.id===1)).points,0);
    assert.equal(run(fixture(evo),list=>list.map(e=>({...e,id:1}))).points,0);
    assert.ok(run(fixture(evo),list=>list.map(e=>({...e,t:e.t+(e.id===1?.13:-.13)}))).points<600);
  }
  assert.equal(run(fixture('cross'),list=>list.map(e=>e.id===1?{...e,y:2*list[0].y-e.y}:e)).points,0);
});

test('Breach · verrou et course nécessaires, un doigt en solo, pas de Tap',()=>{
  const base=fixture('breach');
  assert.equal(run(fixture('breach',{pair:false})).points,1000);
  assert.equal(run(base,list=>list.filter(e=>e.type==='down')).points,0);
  assert.equal(run(base,list=>list.map(e=>({...e,...target(w,h,e.n,Math.min(e.t,dropAt(e.n)+.06))}))).points,0);
  assert.equal(run(base,list=>list.map(e=>({...e,...target(w,h,e.n,e.t>3?e.t+.34:e.t)}))).points,0);
});

test('Flow · reprise avec débit local, pas de score pendant la coupure',()=>{
  for (const evo of ['flowPulse',undefined]) {
    const notes=fixture(evo,{path:[{time:2,x:.18,y:.72},{time:4,x:.33,y:.42}]});
    const s=run(notes,list=>list.flatMap(e=>{
      if(e.t<2.66)return [e];
      if(e.t<2.67)return [{...e,type:'up'}];
      if(e.t<2.79)return [];
      return [{...e,id:13,type:e.t<2.81?'down':e.type}];
    }));
    assert.ok(s.points>500 && s.points<1000,evo);
    assert.ok(s.notes[0].recovered);
  }
});

test('Horloge · entrées et rafraîchissement indépendants, trous de rendu et gestes imparfaits',()=>{
  for(const evo of Object.keys(names)) {
    const notes=fixture(evo);
    const results=[];
    for(const inputHz of [30,60,120]) for(const displayHz of [30,60,120]) {
      const session=make(notes);
      let frame=0;
      for(const event of perfectInputs(session.notes,w,h,inputHz)) {
        const t=event.t+.068;
        while(frame/displayHz<t) {
          const at=frame++/displayHz;
          if(at<2.6 || at>3.1)session.tick(at);
        }
        drive(session,{...event,t},w,h);
      }
      session.tick(10);
      results.push(session.points);
    }
    assert.ok(Math.max(...results)-Math.min(...results)<=3,evo+' '+results.join(','));
  }
});

test('Impact et Cross · un pouce qui retape avec un nouvel identifiant ne forme pas un accord',()=>{
  for (const evo of ['impact','cross']) {
    const s=run(fixture(evo),list=>list.map(e=>({...e,t:e.t+(e.id===1?-.033:.033)})));
    assert.equal(s.points,0);
    const simultaneous=run(fixture(evo),list=>list.map(e=>({...e,t:e.t+(e.id===1?-.012:.012)})));
    assert.equal(simultaneous.points,1000);
  }
});
