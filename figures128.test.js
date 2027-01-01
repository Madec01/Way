import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guide,judge,checkpoints} from './figures128.js';

const kinds=['infinity','ribbon','orbit','spiral','wave','vertical','slide','link'];
function draw(kind,i,w,h,transform=p=>p,duration=2,count=100){
  return Array.from({length:count+1},(_,j)=>{
    const u=j/count,p=guide(kind,i,u,w,h);
    return {...transform(p,u),t:7+duration*u};
  });
}
for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[810,1080]]){
  test('Figures • un geste par pouce et par phrase • '+w+'×'+h,()=>{
    for(const bpm of [96,120,140])for(const speed of [1,.5]){
      const duration=240/bpm/speed;
      for(const kind of kinds)for(const i of [0,1]){
        const pts=draw(kind,i,w,h,p=>p,duration,Math.floor(duration*30));
        const result=judge(kind,i,pts,w,h,duration);
        assert.ok(result.ok,[kind,i,bpm,speed,result.reason].join(' '));
      }
    }
  });
  test('Figures • taille, décalage, vitesse irrégulière, bruit, contact bref perdu • '+w+'×'+h,()=>{
    for(const kind of kinds.slice(0,-1))for(const i of [0,1]){
      const pts=draw(kind,i,w,h,(_,u)=>{
        const p=guide(kind,i,u**1.13,w,h);
        return {x:p.x*.62+34+Math.sin(31*u),y:p.y*.72+65+Math.cos(22*u)};
      }).filter((_,j)=>j<37||j>40);
      assert.ok(judge(kind,i,pts,w,h,2).ok,kind+' '+i);
    }
  });
  test('Figures • contre-exemples • '+w+'×'+h,()=>{
    for(const kind of kinds){
      const pts=draw(kind,0,w,h);
      const invalid=[
        pts.map(({t})=>({x:100+Math.cos(25*t),y:200+Math.sin(13*t),t})),
        pts.map(({t},j)=>({x:j,y:j*1.1,t})),
        pts.map(({t},j)=>({x:45+85*Math.sin(j/16),y:155,t})),
        pts.map(p=>({...p,t:p.t/5})),
        pts.filter((_,j)=>j<21||j>64)
      ];
      for(const other of kinds)if(kind!==other)invalid.push(draw(other,0,w,h));
      if(!['slide','vertical'].includes(kind))invalid.push(draw(kind,0,w,h,(_,u)=>guide(kind,0,1-u,w,h)));
      invalid.forEach((bad,j)=>assert.ok(!judge(kind,0,bad,w,h,2).ok,kind+' '+j));
    }
  });
}
test('Huit inégal et S incliné, dans les deux sens de main',()=>{
  for(const i of [0,1]){
    const x0=i?295:98;
    const pts=draw('infinity',i,393,852,(p,u)=>{
      const scale=u<.5?.6:1;
      return {x:(p.x-x0)*scale+100,y:(p.y-550)*scale+500};
    });
    assert.ok(judge('infinity',i,pts,393,852,2).ok);
    const s=draw('ribbon',i,393,852,p=>({...p,x:p.x+.3*(p.y-550)}));
    assert.ok(judge('ribbon',i,s,393,852,2).ok);
  }
});
test('Points libres • détours admis, raccourci et ordre inversé refusés',()=>{
  const [a,b,c,d]=checkpoints(0,390,844);
  const mid={x:91,y:500};
  const trace=points=>points.map((p,j)=>({...p,t:j*.25}));
  for(const [path,ok] of [[[a,a,mid,b,mid,c,c,d],true],[[a,a,c,b,mid,c,c,d],false],[[a,a,mid,b,b,mid,mid,d],false]]){
    assert.equal(judge('link',0,trace(path),390,844,2).ok,ok);
  }
});
test('Figures • phrases successives sans lever le pouce, portrait et paysage',async()=>{
  const {Phrase,timeline,shapes}=await import('./phrases128.js');
  const failures=[];
  for(const [w,h] of [[390,844],[844,390]])for(const kind of kinds)
    for(const bpm of [96,120,140])for(const half of [false,true])for(const hz of [30,60]){
      const beats=Array.from({length:300},(_,j)=>j*60/bpm);
      const grid=timeline(beats,half,shapes[kind][2]);
      let count=0;
      const session=new Phrase(kind,grid,w,h,(_,ok,reason)=>{
        if(!ok)failures.push([w,kind,bpm,half,hz,reason]);
        count++;
      });
      const start=grid.at(0),end=grid.at(grid.total);
      for(let j=0;j/hz<end-start;j++){
        const t=start+j/hz,b=grid.beat(t);
        for(const i of [0,1]){
          const p=guide(kind,i,(b%4)/4,w,h);
          session.input(j?'move':'down',i,p.x,p.y,t);
        }
      }
      session.tick(end+.1);
      assert.equal(count,grid.total/2);
    }
  assert.deepEqual(failures,[]);
});
test('Figures • un geste précipité suivi par une attente est refusé',()=>{
  for(const kind of kinds){
    const pts=draw(kind,0,390,844,(_,u)=>guide(kind,0,Math.min(1,u*7),390,844));
    assert.equal(judge(kind,0,pts,390,844,2).ok,false,kind);
  }
});
