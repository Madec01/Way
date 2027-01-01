import test from 'node:test';
import assert from 'node:assert/strict';
import {Phrase,timeline,rails,shapes} from './phrases128.js';
import {targetX} from './rails128.js';
import {guide} from './figures128.js';
const beats=bpm=>Array.from({length:300},(_,j)=>j*60/bpm);
for(const bpm of [96,120,140])for(const half of [false,true]){
 for(const [w,h] of [[320,568],[800,360]])test('Atelier '+bpm+' BPM ×'+(half?.5:1)+' '+w,()=>{
  for(const [kind,[,,total]] of Object.entries({...rails,...shapes})){
   const grid=timeline(beats(bpm),half,total),results=[];
   const g=new Phrase(kind,grid,w,h,(i,ok,reason)=>results.push([i,ok,reason]));
   const fps=30;
   for(let j=0;j/fps<grid.at(total)-grid.at(0);j++){
     const t=grid.at(0)+j/fps,b=grid.beat(t);
     for(const i of [0,1]){
       let {x,y}=rails[kind]?{x:targetX(kind,i,b,w,h),y:h*(.68+.05*Math.sin(b))}:guide(kind,i,(b%4)/4,w,h);
       if(kind==='infinity'){x+=12;y-=15}
       g.input(j?'move':'down',i,x,y,t);
     }
     g.tick(t);
   }
   g.tick(grid.at(total)+.05);
   assert.equal(results.length,total/2,kind);
   assert.deepEqual(results.filter(a=>!a[1]),[],kind);
   assert.ok(g.history.every(a=>a.length<=80));
  }
 });
}
test('Un écart sur un pouce ne contamine pas les autres phrases',()=>{
 const grid=timeline(beats(120),false,12),scores=[];
 const g=new Phrase('infinity',grid,390,844,(i,ok)=>scores.push(ok));
 for(let j=0;j<360;j++){
   const t=grid.at(0)+j/60;
   for(let i=0;i<2;i++){
     const u=j%120/120;
     const {x,y}=!i&&j<120?{x:60+u*50,y:530}:guide('infinity',i,u,390,844);
     if(j===170)g.input('cancel',i,x,y,t);
     if(j<170||j>=174)g.input(j===0||j===174?'down':'move',i,x,y,t);
   }
 }
 g.tick(grid.at(12));
 assert.deepEqual(scores,[false,true,true,true,true,true]);
});
test('Grille irrégulière • aller-retour exact, sans dérive',()=>{
 const map=beats(120).map((t,j)=>t+.04*Math.sin(j));
 for(const half of [false,true]){
   const g=timeline(map,half,64);
   for(let j=-4;j<64;j+=.125)assert.ok(Math.abs(g.beat(g.at(j))-j)<1e-8);
 }
});
