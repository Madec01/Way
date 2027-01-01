import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {concert,instrumentalArrangement} from './boss1.js';
import {Session,target,directionAngle} from './orbs.js';
import {cardinalFlows} from './final-flows.js';
import {Gestures} from './resonance.js';
import {validateNotes} from './atelier.js';
const viewport={width:390,height:844};
function sustain(kind,exit,dy=0){
  const game=new Session([{side:1,kind,time:1,end:3,path:kind==='flow'?[{time:1,x:.7,y:.8},{time:3,x:.7,y:.3}]:undefined}],undefined,'expert');
  cardinalFlows(game.notes);game.classic();
  const n=game.notes[0],p=target(390,844,n,1);
  game.press(1,1,1,p.x,p.y,p.r,viewport);
  game.move(1,1.08,p.x,p.y+dy);
  game.tick(exit);game.release(1,exit);game.tick(5);
  return [game.points,game.combo,n.value];
}
for(const kind of ['hold','flow'])test(kind+' • points de base indépendants de la sortie',()=>{
  const base=sustain(kind,1.1,-15);
  assert.deepEqual(base,[1025,1,1]);
  assert.deepEqual(sustain(kind,3.8,-190),base);
  for(const time of [2.97,3,3.03])assert.deepEqual(sustain(kind,time,-23),[1125,1,1]);
  if(kind==='flow')for(const y of [0,18,190])assert.equal(sustain(kind,2,y)[0],0);
});
test('Hold • caméra inchangée avec accompagnement',()=>{
  const g=new Gestures();
  g.input('down',1,.4,.7,1);g.grab(1,'hold');g.input('move',1,.48,.65,1.1);
  const a=g.read(1.1);
  g.input('down',2,.8,.67,1.2);g.grab(2,'tap');g.input('move',2,.78,.62,1.3);
  assert.deepEqual(g.read(1.3),a);
  g.input('up',2,.78,.62,1.4);assert.deepEqual(g.read(1.4),a);
});
test('Slice • crédit partiel au-delà de l’ancien seuil, sens inverse refusé',()=>{
  for(const angle of [0,40,55,74,120,180]){
    const s=new Session([{kind:'cut',time:1,side:1,direction:'up'}],undefined,'rift').classic();
    s.press(1,1,1,0,0,40);
    s.move(1,1.03,34*Math.sin(angle*Math.PI/180),-34*Math.cos(angle*Math.PI/180));
    assert.equal(s.notes[0].value>0,angle<90);
  }
});
for(const track of ['boss1','myboy','finalbattle','attraction2','roboticdancebattle']){
  const read=f=>JSON.parse(fs.readFileSync('tracks/'+track+'/'+f+'.json'));
  const book=read('voices'),world=read('voyage.rift');
  for(const k of ['notes','soloNotes'])test(track+' '+k+' • espacement, progression et aller-retour continu',()=>{
    let count=0;
    for(const mode of ['accessible','normal','expert','rift','voyage']){
      const chart=concert(instrumentalArrangement(world,book,mode),book,mode);
      const notes=chart[k];
      assert.equal(validateNotes(notes,world.audio.duration,mode,world.bpm),'');
      if(mode!=='voyage')assert.ok(notes.length>count);
      count=notes.length;
      const game=new Session(notes,undefined,mode,k==='soloNotes',null,'quad').classic();
      let tested=0;
      for(const n of game.notes.filter(n=>n.back)){
        const p=target(390,844,n,n.time),a=directionAngle(n.direction);
        const first=game.press(n.side,n.time,1,p.x,p.y,p.r,viewport);
        assert.equal(first===n,true);
        game.move(1,n.time+.03,p.x+35*Math.cos(a),p.y+35*Math.sin(a));
        assert.equal(n.value,1);
        game.reverse(n,1,n.back.time,p.x,p.y,16);
        assert.equal(n.back.value,1);tested++;
      }
      if(mode==='expert')assert.ok(tested>0);
    }
  });
}
test('Robotic • progression à un pouce, réponses sur le même repère',()=>{
  const read=f=>JSON.parse(fs.readFileSync('tracks/roboticdancebattle/'+f+'.json'));
  const book=read('voices'),world=read('voyage.rift');
  for(const hand of [-1,1]){
    let count=0;
    for(const mode of ['accessible','normal','expert','rift']){
      const chart=concert(instrumentalArrangement(world,book,mode),book,mode);
      const {notes}=new Session(chart.soloNotes,undefined,mode,true,null,hand);
      assert.ok(notes.length>count,mode+' '+notes.length);
      count=notes.length;
      for(let i=1;i<count;i++)if(notes[i].time-notes[i-1].time<.25)assert.equal(notes[i].lane,notes[i-1].lane);
    }
  }
});
