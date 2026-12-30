import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {direct,bookings,cues,carriage} from './platforms89.js';
import {orchestraPose} from './orch89.js';
import {motion} from './cosmos-motion.js';
import {animateEye} from './iris89.js';
import {performanceAt} from './metropolis.js';
import {poseRig} from './rig.js';
const get=n=>JSON.parse(readFileSync('tracks/'+n+'.json'));
const orchestra=get('boss1/orch89'),chief=get('boss1/maestro89'),song=get('boss1/orchestra'),city=get('boss1/city-motion');
const tides=get('attraction2/tides'),iris=get('attraction2/iris89');
test('Pupitres • un seul par rail, pivot cadré, mouvements finis dans chaque variante',()=>{
 for(const [side,name,start,end] of bookings){
  assert.equal(bookings.filter(([i,,a,b])=>side===i&&a<end&&b>start).length,1);
  assert.ok(orchestra[name+'Low']);
  for(let t=start;t<end;t+=.08){
   for(const aspect of [320/568,568/320,2.2]){
    const p=carriage(t,start,end,side,aspect,1.24);
    if(t>start+1.1&&t<end-1.1){
     const x=p.x*1.48*Math.min(1.38,Math.max(.69,aspect*.74))/(p.z*1.24*aspect);
     assert.ok(side*x>.5&&side*x<.75);
    }
   }
   assert.ok(poseRig(orchestra[name].rigs,orchestraPose(t,side,name)).every(Number.isFinite));
  }
 }
});
test('Maestro • l’ictus arrive sur la phrase, puis le poignet remonte',()=>{
 for(const t of cues){
   const pose=x=>direct(performanceAt(song,city,x),x).conduct;
   assert.equal(pose(t),.8);
   assert.ok(pose(t-.15)<.8&&pose(t+.15)>.8);
 }
});
test('Cinq drops • pose identique après pause, retour arrière, changement de profil et images perdues',()=>{
 for(const [urban,drop] of [[true,22.49],[true,122.15],[false,56.076],[false,103.864],[false,147.968]]){
   const pose=(t,reduced=false)=>urban?poseRig(chief.director.rigs,direct(performanceAt(song,city,t,reduced),t)):
       poseRig(iris.core.rigs,animateEye(motion(tides,t),t,tides));
   for(const t of [drop-.12,drop,drop+.14]){
     const reference=pose(t);
     for(const fps of [30,60,120]){
       for(let i=fps;i>0;i--)pose(t-i/fps);
       assert.deepEqual(pose(t),reference);
       pose(t+5,true);pose(t-.25);
       assert.deepEqual(pose(t),reference);
     }
   }
 }
});
