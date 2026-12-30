import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {motion,ballet} from './cosmos-motion.js';
import {socket} from './cosmos.js';
const read=n=>JSON.parse(fs.readFileSync('tracks/attraction2/'+n+'.json'));
const score=read('tides'),eye=read('iris83'),pair=read('partners83');
const at=t=>motion(score,t);
const scene=(t,aspect=16/9)=>ballet(at(t),aspect);

test('Accents • aucun déclenchement précoce ou répété, y compris au retour en arrière',()=>{
  for(const [i,t] of score.drops.entries()){
    const channel=['unfold','split','bloom'][i];
    for(const delta of [-.001,-.125,0,.001,.125,.32,-.001,0]){
      const s=at(t+delta);
      assert.equal(s[channel]>=.3,delta>=0);
      if(!i)assert.equal(s.upper===1,delta>=0);
    }
    for(const hz of [30,60,120]){
      let crossings=0;
      for(let f=Math.floor(t*hz)-30;f<Math.floor(t*hz)+30;f++)
        if(at(f/hz)[channel]===0&&at((f+1)/hz)[channel]>0)crossings++;
      assert.equal(crossings,1);
    }
  }
  assert.equal(at(147.967).closed,1);
  assert.equal(at(153.478).branch,1);
  assert.equal(at(165.2).bloom,1);
});

test('Recherche, pause, entrées et images sautées • pose unique aux horodatages du master',()=>{
  for(const t of [0,15.644,48,56.076,59.748,89,103.864,104.776,108.452,144.06,147.968,149.802,151.64,153.478,159,165.2]){
    const a=scene(t);
    for(const hz of [30,60,120]){
      for(const dt of [-40,3,-8,0])scene(t+dt/hz);
      assert.deepEqual(ballet({...at(t),combo:800,hit:true},16/9).models.map(m=>m.z),a.models.map(m=>m.z));
      assert.deepEqual(scene(t),a);
    }
  }
});

test('Orbite • continuité des racines et des prises, partenaires de profondeurs distinctes aux croisements',()=>{
 for(const aspect of [568/320,320/568]){
  let last,changes=0;
  for(let f=0;f<=166.25*30;f++){
   const {models}=scene(f/30,aspect);
   assert.equal(models.filter(m=>m.name==='core').length,1);
   const [root,,,,,A,B]=models;
   const pts=[root,A,B].map(({x,y,z})=>[x,y,z]);
   for(const [side,m] of [['A',A],['B',B]]){
     pts.push(socket(eye.core,root,'Socket '+side),socket(pair[m.name],m,'Tether '+side));
   }
   for(const p of pts)assert.ok(p.every(Number.isFinite));
   if(last){
    for(let i=0;i<pts.length;i++){
     const travel=Math.hypot(...pts[i].map((x,j)=>x-last[i][j]));
     // The rupture deliberately kicks both partners outwards on its first frame.
     // Isolate this opening stroke. The gravitational centre never receives it.
     const impulse=i===1||i===2 ? (score.drops[1]>(f-1)/30 && score.drops[1]<=f/30 ? 2.1*.39*Math.min(1,aspect*.87) : 0) : 0;
     if(impulse)assert.ok(Math.abs(travel-impulse)<.09);
     else assert.ok(travel<(i<3?.55:2.1),f/30+' '+i+' '+travel);
    }
    if((A.x-B.x)*(last[1][0]-last[2][0])<0){
      changes++;
      assert.ok(Math.abs(A.z-B.z)>5);
    }
   }
   last=pts;
  }
  assert.equal(changes,4);
 }
});
