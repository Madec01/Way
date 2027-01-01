import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {concertArrangement} from './boss1.js';
import {Session,target} from './orbs.js';
import {results} from './performance.js';

const viewport={width:390,height:844};
const taps=times=>times.map(time=>({time,kind:'tap',side:1}));
test('Quad • une dérive du pouce ne valide pas le deuxième pad',()=>{
  const game=new Session(taps([1,1.34]),undefined,'expert',false,null,'quad');
  const [a,b]=game.notes;
  assert.equal(a.link,b);
  const p=target(390,844,a,1),q=target(390,844,b,1.34);
  game.press(1,1.09,1,p.x-p.r,p.y,p.r,viewport);
  assert.equal(game.slide(a,1,1.3,q.x+q.r*.97,q.y),undefined);
  assert.equal(game.combo,1);
  game.release(1,1.31);
  assert.equal(game.press(1,1.34,2,q.x,q.y,q.r,viewport),b);
  assert.equal(game.combo,2);
});
test('Deux frappes proches au bord du pad restent deux gestes indépendants',()=>{
  const game=new Session(taps([1,1.22]),undefined,'expert');
  const [a,b]=game.notes;
  const p=target(390,844,a,1);
  const press=(t,id)=>game.press(1,t,id,p.x-p.r*1.35,p.y,p.r,viewport,t-.065);
  assert.equal(press(1.09,1),a);
  assert.ok(!b.done);
  assert.equal(press(1.23,2),b);
  assert.equal(game.combo,2);
});
test('Expert • récompenser la régularité sans neutraliser les imprécisions',()=>{
  const grade=(difficulty,ms)=>{
    const session=new Session(taps(ms.map((_,i)=>i+1)),undefined,difficulty);
    ms.forEach((offset,i)=>session.press(1,i+1+offset/1000,i,0,0));
    return results(session.notes,0,ms.length+1).grade;
  };
  const regular=[-45,50,0,20,85,-90,95,-100,110,115];
  assert.equal(grade('expert',regular),'A');
  assert.equal(grade('rift',regular),'B');
  assert.equal(grade('expert',[0,0,0,0]),'S+');
  assert.equal(grade('expert',[135,140,-130,-140]),'C');
});
for(const track of ['boss1','attraction2','finalbattle','myboy','roboticdancebattle']){
 test(track+' • progression et intégrité des partitions',()=>{
  const read=name=>JSON.parse(readFileSync('tracks/'+track+'/'+name+'.json'));
  const world=read('voyage.rift'),book=read('voices'),before=JSON.stringify(book);
  for(const key of ['notes','soloNotes']){
    let last=0,one=0;
    for(const mode of ['accessible','normal','expert','rift','voyage']){
      const original=book.charts[mode][key],notes=concertArrangement(world,book,mode)[key];
      if(mode!=='voyage')assert.ok(notes.length>last);
      last=notes.length;
      if(key==='soloNotes'&&mode!=='voyage'){
        const run=new Session(notes,undefined,mode,true,null,1);
        assert.ok(run.notes.length>one);
        one=run.notes.length;
        for(const [i,n] of run.notes.entries())if(n.repeatPad){
          assert.equal(n.lane,run.notes[i-1].lane);
          assert.ok(!run.notes[i-1].repeatPad);
        }
      }
      if(!['normal','expert'].includes(mode))assert.deepEqual(notes,original);
      const same=(n,a)=>a.time===n.time&&a.sourceId===n.sourceId&&a.kind===n.kind;
      for(const a of original){
        assert.ok(notes.some(n=>same(n,a)));
        if(a.end>a.time)assert.ok(notes.includes(a));
      }
      const fast=list=>list.filter((n,i)=>n.time>list[i-1]?.time&&n.time-list[i-1].time<.265).length;
      if(key==='notes'&&mode==='expert')assert.ok(fast(notes)>fast(original));
      for(const n of notes.filter(n=>!original.some(a=>same(n,a)))){
        assert.ok(book.charts.rift[key].some(a=>same(n,a)));
        for(const a of notes)if(a!==n){
          const gap=Math.max(n.time-a.end,a.time-n.end);
          if(!gap){
            assert.equal(n.side,-a.side);
            assert.equal(mode,'expert');
            assert.equal(key,'notes');
            assert.notEqual(n.instrument,a.instrument);
          }else assert.ok(gap >= (a.end>a.time ? .55 : a.side===n.side ? .26 : .175));
        }
      }
    }
  }
  assert.equal(JSON.stringify(book),before);
 });
}
