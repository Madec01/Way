import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {targetX,railPainter,persistence} from './rails128.js';

// Independent oracle: run the exact kit function in its own lexical scope.
const code=readFileSync(new URL('./docs/flow-sillages/atelier.js', import.meta.url),'utf8');
const source=code.match(/function targetX\(i,b\)\{[\s\S]*?\n\}/)[0];
const modes={mirror:1,parallel:2,dialog:3,independent:4,whole:0,vibrato:1,magnet:1,pulseflow:1};
for(const [kind,mode] of Object.entries(modes)){
  test('Rail • kit geometry • '+kind,()=>{
    const total=kind==='whole'?64:kind==='vibrato'||kind==='magnet'?12:16;
    for(const [w,h] of [[320,568],[393,852],[844,390],[568,320]]){
      const ctx={W:w,land:w/h>1.1,tau:Math.PI*2,sin:Math.sin,cos:Math.cos,mode,id:()=>kind,
        center:i=>w*(i?.75:.25),total:()=>total,idx:b=>mode?mode-1:Math.min(3,Math.floor(Math.max(0,b)/16)),
        clamp:(x,a,b)=>Math.max(a,Math.min(x,b)),ease:x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))};
      runInNewContext(source,ctx);
      for(let j=-4;j<=total*8+4;j++)for(const i of [0,1]){
        assert.ok(Math.abs(targetX(kind,i,j/8,w,h)-ctx.targetX(i,j/8))<1e-8);
      }
    }
  });
}

function recording(){
  const points=[];
  function plot(x,y){
    assert.ok(Number.isFinite(x+y));
    points.push({x,y});
  }
  const gradient=()=>({addColorStop(){}});
  return {points,moveTo:plot,lineTo:plot,arc:plot,quadraticCurveTo:plot,save(){},restore(){},fillRect(){},
    beginPath(){},fill(){},stroke(){},createLinearGradient:gradient,createRadialGradient:gradient};
}
test('Rail • previous turns remain fixed regardless of current thumb position, then fade',()=>{
  const c=recording(),draw=railPainter(c,390,844,false);
  const state={kind:'mirror',b:16,total:16,t:9,hands:[null,null],history:[[
    {x:146,y:610,t:8.7,good:true},{x:120,y:610,t:8.77,good:true},{x:146,y:610,t:8.83,good:true}
  ],[]]};
  draw(state);
  assert.ok(c.points.length>0);
  const before=c.points.splice(0);
  state.hands[0]={x:77,y:500,good:true};
  draw(state);
  assert.deepEqual(c.points,before);
  c.points.length=0;
  state.t+=persistence;
  draw(state);
  assert.equal(c.points.length,0);
});
test('Rail • dry brush after contact interruption, bounded geometry, no terminal dot in reduced motion',()=>{
  for(const lite of [true,false]){
    const c=recording(),draw=railPainter(c,568,320,lite);
    let dots=0;c.arc=()=>dots++;
    const state={kind:'mirror',b:-1,total:16,t:2,hands:[null,null],history:[[],[]],reduced:true};
    draw(state);
    assert.ok(c.points.length>0);
    assert.ok(c.points.length<5000);
    assert.equal(dots,0);
    c.points.length=0;
    state.b=15.999;draw(state);
    state.b=16;state.history[0]=Array.from({length:3000},()=>({x:100,y:145,t:1.75,good:true}));
    draw(state);
    assert.ok(c.points.length<1500);
  }
});
test('Rail • stitched optical seam follows both hands at independent heights',()=>{
  const w=390,h=844;
  for(const lite of [true,false]){
    const c=recording(),draw=railPainter(c,w,h,lite);
    const hands=[0,1].map(i=>({x:targetX('mirror',i,3,w,h),y:i?562:624,good:true}));
    const history=hands.map(p=>[.07,.04,.01].map(age=>({...p,x:p.x+age*90,t:2-age})));
    const copy=structuredClone(history);
    draw({kind:'mirror',b:3,total:16,t:2,hands,history});
    for(const hand of hands){
      const joins=c.points.filter(p=>Math.abs(p.x-hand.x)<.001&&Math.abs(p.y-hand.y)<.001);
      assert.ok(joins.length>=2);
    }
    assert.deepEqual(history,copy);
  }
});

test('Billes du tunnel • fibres raccordées sous le pouce dans les deux axes',()=>{
  for(const lite of [true,false])for(const side of [-1,0,1]){
    const c=recording(),paint=railPainter(c,390,844,lite);
    const points=Array.from({length:42},(_,i)=>({x:110+side*i*2,y:520+(side?0:i*3)}));
    const ink=side?'#26ee9b':'#b372ff';
    paint.strands(points,1,ink,1,1,side);
    const origin=c.points[0];
    c.points.length=0;
    paint.strands(points.map(p=>({x:220-p.x,y:1040-p.y})),1,ink,.88,.79,side,true);
    assert.deepEqual(c.points[0],origin);
    assert.ok(c.points.some(p=>Math.hypot(p.x-origin.x,p.y-origin.y)>70));
    c.points.length=0;
    paint.strands(points,1,ink,0,0,side,true);
    assert.equal(c.points.length,0);
  }
});
