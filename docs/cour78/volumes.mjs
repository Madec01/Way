// Run from the repository root. Sample clearances of architectural meshes
// against the optical axis, with the installed module rotations and scales.
import {readFileSync as file} from 'node:fs';
import {sequence} from '../../precinct.js';
import {poseRig} from '../../rig.js';
import {tableau} from '../../sanctuary.js';
import {flight,worlds} from '../../worlds.js';
const get=n=>file('tracks/finalbattle/'+n);
const json=n=>JSON.parse(get(n+'.json'));
const {fx}=json('normal.rift'),models=json('sanctuary'),score=json('sacred'),choir=json('choir');
const b=get('sanctuary.bin');
for(const steady of [false,true]){
 const plan=sequence(fx,steady);
 const min={},counter={};
 for(let i=0;i<248*4;i++){
   const t=i/4,state=tableau(score,choir,t,fx,steady);
   const eye=steady?5.4*t:flight(t,[],fx,worlds.finalbattle).distance;
   for(const {name,x,y,z,r,side,angle,face,far} of plan){
     if(far||Math.abs(z-eye)>22)continue;
     const m=models[name],matrix=poseRig(m.rigs,{...state,sing:side<0?state.lead:state.chorus});
     const C=Math.cos(angle),S=Math.sin(angle);
     let d=min[name]?.distance??Infinity;
     for(let j=m.start;j<m.start+12*m.count;j+=12){
       const k=b[j+10]*12;
       const u=b.readInt16LE(j)*.001,v=b.readInt16LE(j+2)*.001,w=b.readInt16LE(j+4)*.001;
       const a=matrix[k]*u+matrix[k+1]*v+matrix[k+2]*w+matrix[k+3];
       const h=matrix[k+4]*u+matrix[k+5]*v+matrix[k+6]*w+matrix[k+7];
       const l=matrix[k+8]*u+matrix[k+9]*v+matrix[k+10]*w+matrix[k+11];
       const depth=z-eye-r*(S*a+C*l);
       if(Math.abs(depth)>1.5)continue;
       const X=(x+r*side*(C*a-S*l))*.69,Y=y+r*h;
       const dist=Math.sqrt(X*X+Y*Y+depth*depth);
       if(dist<d){d=dist;min[name]={distance:+d.toFixed(3),t}}
     }
     counter[name]=(counter[name]??0)+1;
   }
 }
 console.log(JSON.stringify({steady,min,counter}));
}
