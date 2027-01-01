import test from 'node:test';
import assert from 'node:assert/strict';
import {Session,releaseCue,releaseLead,target} from './orbs.js';
import {cardinalFlows} from './final-flows.js';

function play(kind,difficulty,fps,advance,span=3){
  const game=new Session([{kind,time:1,end:1+span,side:1,path:kind==='flow'?
    [{time:1,x:.75,y:.8},{time:1+span,x:.75,y:.42}]:undefined}],()=>{},difficulty);
  cardinalFlows(game.notes,.87);
  const n=game.notes[0],w=390,h=844,at=t=>target(w,h,n,t);
  const p=at(1);
  game.press(1,1,7,p.x,p.y,p.r,{width:w,height:h});
  const stop=n.end-advance;
  for(let i=1;1+i/fps<stop;i++){
    const t=1+i/fps,q=at(t);
    game.move(7,t,q.x,q.y);
    game.tick(t);
  }
  game.tick(stop);
  const cue=releaseCue(n,stop+.12);
  game.release(7,stop);game.tick(n.end+1);
  return {cue,n,game};
}
for(const kind of ['hold','flow'])for(const difficulty of ['accessible','normal','expert','rift']){
  test(kind+' · '+difficulty+' · sortie anticipée, seuil vert et combo',()=>{
    for(const fps of [30,60,120]){
      const lead=kind==='flow'?.50:.34;
      const {cue,n,game}=play(kind,difficulty,fps,lead);
      assert.equal(cue.ready,true);
      assert.equal(releaseLead(n),lead);
      assert.ok(n.value>0&&n.value<1);
      assert.equal(game.combo,1);
      const early=play(kind,difficulty,fps,lead+.02);
      assert.equal(early.cue.ready,false);
      assert.equal(early.n.value,0);
      assert.equal(play(kind,difficulty,fps,0).n.value,1);
      assert.equal(play(kind,difficulty,fps,.33,.7).n.value,0);
    }
  });
}
