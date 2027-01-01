import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Parade,paradeScore,chapters,passage} from './parade133.js';
import {targetX} from './rails128.js';
import {ideal} from './relay128.js';
import {guide} from './figures128.js';
import {rails,shapes} from './phrases128.js';
import {path} from './practice.js';

const {beats,audio}=JSON.parse(readFileSync('tracks/attraction2/voyage.rift.json'));
test('Les six extraits couvrent exactement le parcours, sans déborder du master',()=>{
  const keys=[];
  for(const [key] of chapters){
    const clip=passage(beats,key);
    assert.ok(clip.start>=0&&clip.end<audio.duration);
    const game=new Parade(beats,390,844,()=>{},null,clip);
    keys.push(...game.parts.map(p=>p.key));
    game.tick(clip.end);
    assert.ok(game.results.every(n=>n.value===0&&n.time<=clip.end&&n.time>=clip.start));
  }
  const score=paradeScore(beats);
  assert.deepEqual(keys,score.map(p=>p.key));
  for(const key of [...Object.keys(shapes),'whole','relay','magnet','vibrato','pulseflow','echo','bounce','chain','slice','blueRelay'])assert.ok(keys.includes(key));
  for(let i=1;i<score.length;i++)assert.ok(score[i].preview>=score[i-1].end);
});
for(const fps of [30,60,120])test('Attraction 2 · parcours complet à '+fps+' Hz',()=>{
  const [w,h]=fps===60?[844,390]:[390,844];
  const game=new Parade(beats,w,h,()=>{});
  for(const part of game.parts){
    const {grid,key,notes}=part;
    if(grid){
      const on=[false,false];
      for(let j=0;j/fps<part.end-part.start;j++){
        const t=part.start+j/fps,b=grid.beat(t);
        for(let i=0;i<2;i++){
          const own=key!=='relay'||Math.cos(Math.PI*.5*b)*(i?-1:1)>=0||Math.abs((b%2)-1)<.09;
          const {x,y}=key==='relay'?{x:ideal(i,b,w,h),y:h*.68}:rails[key]?{x:targetX(key,i,b,w,h),y:h*.7}:guide(key,i,(b%4)/4,w,h);
          if(own)game.input(on[i]?'move':'down',i,x,y,t);
          else if(on[i])game.input('up',i,x,y,t);
          on[i]=own;
        }
        game.tick(t);
      }
    }else{
      const events=[];
      for(const n of notes){
        const {x,y}=path(n,w,h,0);
        events.push(['down',n.side,x,y,n.time]);
        if(n.kind==='cut')events.push(['move',n.side,x,y-64,n.time+.06]);
        for(let i=1;i/fps<n.end-n.time;i++){
          const p=path(n,w,h,i/fps/(n.end-n.time));
          events.push(['move',n.side,p.x,p.y,n.time+i/fps]);
        }
        events.push(['up',n.side,x,y,n.end+.08]);
      }
      for(const e of events.sort((a,b)=>a[4]-b[4]))game.input(...e);
    }
    game.tick(part.end+.12);
  }
  assert.equal(game.results.length,112);
  assert.deepEqual(game.results.filter(n=>!n.value),[]);
});
test('Pause sur les rails • conserver les temps déjà validés',()=>{
  const game=new Parade(beats,390,844,()=>{},null,passage(beats,'whole'));
  const {grid}=game.part;
  game.tick(grid.at(5));
  assert.equal(game.results.length,2);
  const resume=game.pause(grid.at(5));
  assert.equal(resume,grid.at(3));
  game.tick(resume);
  game.tick(grid.at(64)+.1);
  assert.equal(game.results.length,32);
});
