import {poseRig} from '../../../rig.js';
import {stateAt} from '../../../stations91.js';
import {cues} from '../../../orch89-score.js';
import {frame,notesAt} from './pass.mjs';
import {identify} from './mounts.mjs';

export const views=[
  ['H',568,320,false],['V',320,568,false],['HF',568,320,true],['VF',320,568,true]
];
export function labels(kind){
  if(kind==='director')return ['visage','bras A','bras B','appui'];
  if(['agile','runner','porter','sentinel'].includes(kind))return ['feutre','peau','bras','hampe'];
  if(kind==='horn')return ['pavillon','valves','soufflets'];
  if(kind==='keyboard')return ['touches','sommier'];
  if(['lyre','harp','stays','fan','treuil'].includes(kind))return ['cordes','doigts'];
  return ['mécanisme'];
}
export function tags(p,t){
  const k=p.kind;
  if(k==='director')return j=>j>=9&&j<=15?1:j>=16&&j<=31?2:j>=32&&j<=47?4:j<9?8:0;
  if(k==='horn')return (j,c)=>c==='flare'?1:c.startsWith('piston')?2:c==='inflate'?4:0;
  if(k==='keyboard'){
    const keys=cues.keyboard.filter(([a])=>Math.abs(a-t)<.001).map(n=>'note'+n[2]);
    return (j,c)=>c==='register'?2:keys.includes(c)?1:0;
  }
  if(['lyre','harp','stays','fan','treuil'].includes(k)){
    const row=cues.strings.find(([a])=>Math.abs(a-t)<.001);
    return (j,c)=>row?.[+c.at(-1)+1]?(c.startsWith('string')?1:c.startsWith('finger')?2:0):0;
  }
  if(['agile','runner','porter','sentinel'].includes(k)){
    const i=cues[p.family??'agile'].findIndex(([a])=>a===t)%2;
    const wrist=k==='agile'?6+i*5:8+i*6;
    return j=>j===wrist?1:j===wrist+1?2:j===wrist-1||j===wrist-2?4:0;
  }
  return (j,c)=>c!=='rest'?1:0;
}
const hidden=()=>0;
export function observe(render,p,at,t,view,compact=false,image){
  const [,w,h,steady]=view;
  const f=frame(t,w,h,steady),tag=tags(p,at);
  let xyz;
  render(t,w,h,steady,(m,M,x,y,z,r,yaw,mirror,fade,s)=>{
    const subject=identify(m,x,y,z,s)===p;
    if(!subject){
      // Reject fully distant blockers using a sphere at each joint. Bound the
      // animated support by transforming its per-joint local sphere.
      if(!m.radius){
        const R=m.radius=new Float32Array(m.rigs.length);
        for(let i=0;i<m.count;i++){
          const j=m.bytes[i*12+10];
          R[j]=Math.max(R[j],.001*Math.hypot(m.vertices[6*i],m.vertices[6*i+1],m.vertices[6*i+2]));
        }
      }
      const c=r*Math.cos(yaw),d=r*Math.sin(yaw);
      const far=p.z-s.distance+Math.max(p.span,24);
      if(!m.radius.some((R,j)=>{
        const k=12*j;
        return z-d*M[k+3]-c*M[k+11]-R*Math.hypot(d*M[k]+c*M[k+8],d*M[k+1]+c*M[k+9],d*M[k+2]+c*M[k+10])<=far;
      }))return;
    }
    if(subject){
      if(labels(p.kind)[1]==='peau'){
        const contact=poseRig(m.rigs,stateAt(p,at,s)),k=12*m.rigs.findIndex((r,i)=>tag(i,r.channel)===1);
        const radius=p.kind==='agile'?.27:.485;
        const verts=m.vertices;
        tag.vertex=i=>{
          const x=.001*verts[6*i],y=.001*verts[6*i+1],z=.001*verts[6*i+2];
          const axis=j=>contact[j]*x+contact[j+1]*y+contact[j+2]*z+contact[j+3]-contact[j+15];
          return Math.hypot(axis(k),axis(k+4)-radius,axis(k+8))<radius+.02?1:8;
        };
      }
      const id=m.rigs.findIndex((r,i)=>tag(i,r.channel)===(labels(p.kind)[1]==='peau'?2:1));
      if(id>=0){
        const c=r*Math.cos(yaw),d=r*Math.sin(yaw),a=M[id*12+3],b=M[id*12+7],g=M[id*12+11];
        xyz=[x+mirror*(c*a-d*g),y+r*b,s.distance+z-d*a-c*g].map(x=>+x.toFixed(3));
      }
    }
    f.draw(m,M,x,y,z,r,yaw,mirror,fade,s,subject?tag:hidden);
  },compact);
  const marks=notesAt(t,w,h);
  if(image)image(f,marks,w,h);
  const parts=labels(p.kind).map((_,i)=>f.metrics(1<<i,marks));
  return {t:+t.toFixed(6),parts,xyz};
}
