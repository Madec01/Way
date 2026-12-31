import {camera} from './pass.mjs';
import {stations} from '../../../stations91.js';
import {poseRig} from '../../../rig.js';
import {railwayDistance,station} from '../../../metropolis.js';
import {strict as assert} from 'node:assert';
export const distance=t=>railwayDistance(station(t));
export function identify(m,x,y,z,s){
  if(m.pack==='city')return;
  m.mounts??=stations.filter(p=>p.kind===m.name.replace(/Low$/,'')&&p.pack===m.pack);
  return m.mounts.find(p=>
    Math.abs(x-p.x)<.001&&Math.abs(y-p.y)<.001&&Math.abs(s.distance+z-p.z)<.001);
}
export function checkMounts(render,fps=60){
  const best={};
  const results=new Map(stations.map(p=>[p,{id:p.id,start:null,end:null,count:0,depth:[]}]));
  const record=(k,p,t,v)=>{
    assert.ok(Number.isFinite(v));
    if(!best[k]||best[k].error<v)best[k]={id:p.id,t,error:v};
  };
  const rest=new Map();
  for(let n=0;n<fps*147.45351473922904;n++){
    const t=n/fps;
    render(t,n%2?568:320,n%2?320:568,n%3===0,(m,M,x,y,z,r,yaw,mirror,fade,s)=>{
      assert.ok(Number.isFinite(x+y+z+r+yaw+mirror+fade),m.name);
      if(m.pack==='city')return;
      const p=identify(m,x,y,z,s);
      assert.ok(p,m.name+' displaced '+t);
      const q=results.get(p);
      if(q.start===null)q.start=t;
      q.end=t;q.count++;
      if(p.kind!=='rail'&&n%Math.max(1,Math.floor(fps/2))===0){
        const {roll,dive,span}=camera(t,568,320,false);
        const d=z*1.24,px=x*span+.015*Math.sin(t*.45+.03*d)*Math.max(d,0);
        const X=284+.74*320*(Math.cos(roll)*px-Math.sin(roll)*y)/d;
        const Y=320*(.366-.13*dive)-.74*320*(Math.sin(roll)*px+Math.cos(roll)*y)/d;
        const face=(z*Math.cos(yaw)+x*Math.sin(yaw))/Math.hypot(z,x);
        (q.trace??=[]).push([t,+z.toFixed(5),d>.201?+X.toFixed(2):null,d>.201?+Y.toFixed(2):null,+face.toFixed(4)]);
      }
      if(q.count===1)q.depth.push(z);
      q.depth[1]=z;
      record('origin',p,t,Math.hypot(x-p.x,y-p.y,z+distance(t)-p.z));
      record('yaw',p,t,Math.abs(yaw-p.yaw));
      record('scale',p,t,Math.abs(r-p.r));
      if(!rest.has(m))rest.set(m,poseRig(m.rigs,{}));
      const reference=rest.get(m);
      // The unprojected support transformation in right-handed camera space
      // is T(x,y,-z) * S(mirror*r,r,r) * R_y(-yaw). Compute inv(TSR) *
      // (TSR * M) explicitly for the exported, fixed mounting joints.
      const c=Math.cos(yaw),d=Math.sin(yaw);
      for(let j=0;j<m.rigs.length&&m.rigs[j].channel==='rest';j++){
        let translation=0,rotation=0,scale=0;
        for(let i=12*j;i<12*j+4;i++){
          const last=i%4===3,dx=last?x:0,dy=last?y:0,dz=last?-z:0;
          const vx=((dx+(c*M[i]-d*M[i+8])*mirror*r)-dx)/(mirror*r);
          const vy=((dy+M[i+4]*r)-dy)/r;
          const vz=((dz+(d*M[i]+c*M[i+8])*r)-dz)/r;
          const a=c*vx+d*vz,b=vy,g=-d*vx+c*vz;
          const A=reference[i],B=reference[i+4],G=reference[i+8];
          if(last){translation=Math.hypot(a-A,b-B,g-G);continue}
          scale=Math.max(scale,Math.abs(Math.hypot(a,b,g)-Math.hypot(A,B,G)));
          rotation=Math.max(rotation,Math.atan2(Math.hypot(b*G-g*B,g*A-a*G,a*B-b*A),a*A+b*B+g*G));
        }
        record('relativeTranslation',p,t,translation);record('relativeRotation',p,t,rotation);record('relativeScale',p,t,scale);
      }
    },n%4===0);
  }
  for(const [p,q] of results){
    assert.ok(q.count>1,p.id+' not submitted');
    q.delta=Math.abs(q.depth[1]-q.depth[0]+distance(q.end)-distance(q.start));
    record('relativeDepth',p,q.end,q.delta);
  }
  return {fps,best,stations:[...results.values()]};
}
