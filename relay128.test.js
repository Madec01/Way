import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Relay,ideal} from './relay128.js';
function setup(w=393,h=852){
  const events=[];
  const relay=new Relay(w,h,(i,ok,reason)=>events.push({i,ok,reason}));
  return {events,relay};
}

for(const bpm of [96,120,140])for(const speed of [1,.5]){
  test('Relais • huit traversées '+bpm+' BPM ×'+speed,()=>{
    for(const [w,h] of [[320,568],[393,852],[852,393],[640,320]])for(const fps of [30,60,120]){
      const {relay,events}=setup(w,h),period=60/(bpm*speed);
      const active=[false,false];
      // 80 ms of overlap, independent thumb heights, no lift at outer turns.
      for(let j=0;j<=16*period*fps;j++){
        const t=j/fps,b=t/period;
        for(let i=0;i<2;i++){
          const own=Math.cos(Math.PI*.5*b)*(i?-1:1)>=0;
          const on=own||Math.abs((b%2)-1)*period<.04;
          const x=ideal(i,b,w,h)+Math.sin(t*7)*4,y=h*(.68+.03*Math.sin(t+i));
          if(on)relay[active[i]?'move':'down'](i,x,y,t,b);
          else if(active[i])relay.up(i,t,b);
          active[i]=on;
        }
        relay.tick(t,b);
      }
      relay.tick(16*period,16);
      relay.tick(17*period,17);
      assert.deepEqual(events.map(e=>e.i),[1,0,1,0,1,0,1,0]);
      assert.ok(events.every(e=>e.ok),JSON.stringify({w,h,fps,events}));
    }
  });
}

function crossing({handoff=1,leave=1,second=2,end=true,cancel=false,deadline=2}={}){
  const {relay,events}=setup(),x=(i,b)=>ideal(i,b,393,852);
  relay.down(1,x(0,0),582,0,0);
  relay.move(1,x(0,.5),572,.25,.5);
  relay.move(1,x(0,1),547,.5*leave,leave);
  relay.up(1,.5*leave,leave,cancel);
  relay.down(second,x(1,1),602,.5*handoff,handoff);
  if(end)relay.move(second,x(1,2),601,.5*deadline,deadline);
  relay.tick(1,2);
  assert.equal(events.length,1);
  return events[0].ok;
}
test('Relais • deux contacts successifs, tolérance temporelle et glissé complet',()=>{
  assert.equal(crossing(),true);
  assert.equal(crossing({leave:.8,handoff:1.2}),true); // 200 ms
  assert.equal(crossing({leave:.8,handoff:1.22}),false); // 210 ms
  assert.equal(crossing({leave:.62}),false);
  assert.equal(crossing({handoff:.62}),false);
  assert.equal(crossing({leave:1.4}),false);
  assert.equal(crossing({handoff:1.4}),false);
  assert.equal(crossing({second:1}),false);
  assert.equal(crossing({cancel:true}),false);
  assert.equal(crossing({end:false}),false);
  assert.equal(crossing({deadline:1.3}),false);
});
test('Relais • un seul pouce, deux contacts fixes et trois tapes échouent',()=>{
  for(const mode of ['solo','static','taps']){
    const {events,relay:r}=setup();
    r.down(4,92,600,0,0);
    if(mode==='solo'){
      r.move(4,175,600,.5,1);
      r.move(4,305,600,1,2);
    }else if(mode==='static'){
      r.down(5,218,600,.5,1);
    }else{
      r.up(4,.05,.1);
      r.down(6,175,600,.5,1);
      r.down(5,218,600,.5,1);
      r.up(5,.54,1.08);
      r.down(7,305,600,1,2);
    }
    r.tick(1,2);
    assert.equal(events[0].ok,false,mode);
  }
});
test('Relais • aucun rendu entre contacts, tempo variable et rotation',()=>{
  const {events,relay:r}=setup();
  r.down(1,ideal(0,0,393,852),600,3.8,0);
  r.resize(852,393);
  r.move(1,ideal(0,1,852,393),250,4.35,1);
  r.down(2,ideal(1,1,852,393),278,4.38,1.06);
  r.up(1,4.49,1.28);
  r.move(2,ideal(1,2,852,393),277,4.81,2);
  r.tick(4.84,2.1);
  assert.equal(events[0].ok,true);
});
test('Relais • suspension purge les contacts sans effacer les résultats précédents',()=>{
  const {events,relay:r}=setup();
  r.down(2,ideal(0,0,393,852),600,0,0);
  r.move(2,ideal(0,1,393,852),577,.5,1);
  r.down(1,ideal(1,1,393,852),560,.5,1);
  r.up(2,.5,1);
  r.move(1,ideal(1,2,393,852),567,1,2);
  r.tick(1,2);
  r.suspend();
  r.move(1,ideal(1,3,393,852),582,1.5,3);
  assert.deepEqual(r.hands,[null,null]);
  r.tick(2,4);
  assert.deepEqual(events.map(e=>e.ok),[true,false]);
});
