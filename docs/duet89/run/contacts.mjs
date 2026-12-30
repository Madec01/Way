import {cues} from '../../../orch89-score.js';
import {bookings,carriage,direct,cues as baton} from '../../../platforms89.js';
import {readFileSync} from 'node:fs';
import {performanceAt,station,railwayDistance} from '../../../metropolis.js';
import {orchestraPose} from '../../../orch89.js';
const get=n=>JSON.parse(readFileSync('tracks/boss1/'+n+'.json'));
const score=get('orchestra'),motion=get('city-motion');
const table=[];
const frames=[...bookings].sort((a,b)=>a[2]-b[2]);
for(const [side,name,start,end] of frames){
 const k=({harp:'strings',lyre:'strings',horn:'brass'})[name]||name;
 const inside=cues[k].filter(([a])=>a>=start&&a<end);
 const visible=inside.filter(([a])=>a>=start+.48&&a<=end-.58);
 const strongest=visible.sort((a,b)=>Math.max(...b.slice(k==='strings'?1:-1))-Math.max(...a.slice(k==='strings'?1:-1)))[0]?.[0];
 function project(w,h,t){
   const {depthScale}=performanceAt(score,motion,t,false);
   const p=carriage(t,start,end,side,w/h,depthScale);
   const span=Math.min(1.38,Math.max(.69,w/h*.74));
   const dz=p.z*depthScale;
   const x=(p.x*span+.015*Math.sin(t*.45+.03*dz)*dz)*1.48;
   return [(w+h*x/dz)*.5,h*(.732-1.48*p.y/dz)*.5,h*1.48*p.scale*3/dz,railwayDistance(station(t))+p.z];
 }
 const sizes=[[568,320],[320,568]].map(([w,h])=>{
  if(!strongest)return;
  const [x,y,size,z]=project(w,h,strongest),[x2,y2]=project(w,h,strongest+.01);
  return {w,h,x,y,nominal6:size,speed:Math.hypot(x-x2,y-y2)*100,station:z};
 });
 table.push({side,name,start,end,attacks:inside.length,settled:visible.length,strongest,sizes,pose:strongest?orchestraPose(strongest,side,name):null});
}
console.log(JSON.stringify({table,baton:baton.map(t=>[t,...[-.37,0,.4].map(d=>direct(performanceAt(score,motion,t+d),t+d).conduct)])},null,1));
