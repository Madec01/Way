// Drive the same local matrices as the renderer, probing actual exported vertices.
import {poseRig} from '../rig.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const raw=p=>fs.readFileSync(p);
const samples=JSON.parse(raw('/tmp/stage83.json'));
const wanted=new Set([0,41,56.076,59,88.5,97,103.864,105,107.5,136,144,147.968,149,152,159,165]);
const probes=samples.filter(f=>wanted.has(f.t)).map(f=>({...f,checks:[]}));
const sheets=[];
function point(bytes,m,vertex,mat) {
  const offset=m.start+vertex*12;
  const joint=bytes[offset+10];
  const p=[0,2,4].map(k=>bytes.readInt16LE(offset+k)*.001);
  const a=joint*12;
  return {joint,p,v:[a,a+4,a+8].map(i=>p[0]*mat[i]+p[1]*mat[i+1]+p[2]*mat[i+2]+mat[i+3])};
}
for(const stem of ['iris83','partners83']){
  const path='tracks/attraction2/'+stem;
  const bytes=raw(path+'.bin'),models=JSON.parse(raw(path+'.json'));
  for(const [name,m] of Object.entries(models)){
    const key=m.source??name;
    const rigs=models[key].rigs;
    const j=probes[0].models.findIndex(model=>model.stem===stem&&model.name===key);
    assert(j>=0);
    const tips=new Map();
    const id=poseRig(rigs,{});
    for(let i=0;i<m.count;++i){
      const {joint,p}=point(bytes,m,i,id);
      const dist=Math.hypot(...p);
      if(!tips.has(joint)||tips.get(joint).dist<dist)tips.set(joint,{dist,i});
    }
    for(const f of probes){
      const {x,y,z,scale,yaw,mirror,channels}=f.models[j];
      const a=poseRig(rigs,channels);
      const c=Math.cos(yaw),s=Math.sin(yaw);
      for(const {i} of tips.values()){
        const {joint,p,v:[X,Y,Z]}=point(bytes,m,i,a);
        f.checks.push([j,joint,p,[x+mirror*scale*(c*X-s*Z),f.camZ+z-scale*(s*X+c*Z),y+scale*Y],name]);
      }
    }
    if(stem==='partners83'){
      const triangles=Array.from({length:m.length},(_,i)=>bytes.readUInt16LE(m.start+12*m.count+2*i));
      for(const wing of [0,1]){
        const a=poseRig(rigs,{wing,fan:wing,bend:.5,glide:.5});
        const xyz=Array.from({length:m.count},(_,i)=>point(bytes,m,i,a).v);
        sheets.push({name,wing,triangles,xyz});
      }
    }
  }
}
fs.writeFileSync('/tmp/iris83-probes.json',JSON.stringify(probes.map(({t,checks})=>({t,checks}))));
fs.writeFileSync('/tmp/iris83-shadows.json',JSON.stringify(sheets));
