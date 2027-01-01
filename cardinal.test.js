import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {instrumentalArrangement} from './boss1.js';
import {Session,target} from './orbs.js';
import {ribbonAngle} from './ribbon.js';
import {cardinalFlows} from './final-flows.js';

const angles={up:-Math.PI/2,right:0,down:Math.PI/2,left:Math.PI};
for(const track of ['boss1','attraction2','finalbattle','myboy','roboticdancebattle']){
 test(track+' • single-axis Flows across all published arrangements',()=>{
  const read=id=>JSON.parse(readFileSync('tracks/'+track+'/'+id+'.json'));
  const book=read('voices'),base=read('voyage.rift');
  const axes=new Set();
  for(const mode of ['accessible','normal','expert','rift','voyage']){
   const chart=instrumentalArrangement(base,book,mode);
   for(const hand of [0,'quad',-1,1,'solo']){
    const solo=hand==='solo'||Math.abs(hand)===1;
    const source=solo?chart.soloNotes:chart.notes;
    const session=new Session(source,undefined,mode,solo,null,hand==='solo'?0:hand);
    const notes=session.notes.filter(n=>n.kind==='flow');
    const before=notes.map(n=>[n.time,n.end,n.side]);
    cardinalFlows(notes,1.04);
    assert.deepEqual(notes.map(n=>[n.time,n.end,n.side]),before);
    assert.ok(source.every(n=>!n.straight));
    for(const n of notes){
     axes.add(n.flowAxis);
     assert.ok(n.straight&&!n.figure&&!n.finishDirection);
     for(const [w,h] of [[320,568],[390,844],[844,390]]){
      const a=target(w,h,n,n.time),b=target(w,h,n,n.end);
      assert.equal(ribbonAngle(w,h,n),angles[n.flowAxis]);
      assert.ok((a.x===b.x)!==(a.y===b.y));
      for(const p of [a,b]){
       assert.ok(p.x>p.r && p.x<w-p.r && p.y>p.r && p.y<h-p.r);
       assert.ok((p.x-w/2)*n.side>0);
      }
      const m=target(w,h,n,(n.time+n.end)/2);
      assert.ok(Math.hypot(m.x-(a.x+b.x)/2,m.y-(a.y+b.y)/2)<1e-6);
     }
    }
   }
  }
  assert.deepEqual(axes,new Set(Object.keys(angles)));
 });
}
test('Cardinal • straight motion scores, stationary contact does not',()=>{
 for(const flowAxis in angles)for(const moving of [false,true]){
  const s=new Session([{side:-1,time:2,end:5,kind:'flow',flowAxis,path:[{x:.25,y:.65,time:2},{x:.23,y:.61,time:5}]}]);
  cardinalFlows(s.notes);
  const n=s.notes[0],start=target(390,844,n,2);
  s.press(-1,2,1,start.x,start.y,start.r,{width:390,height:844});
  for(let i=1;i<=180;i++){
   const t=2+i/60,p=target(390,844,n,moving?t:2);
   s.move(1,t,p.x,p.y);
  }
  s.release(1,5);
  assert.equal(n.value,moving?1:0);
 }
});
