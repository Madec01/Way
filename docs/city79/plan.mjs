import {plots} from '../../metropolis.js';
import {poseRig} from '../../rig.js';
import fs from 'node:fs';
const path='tracks/boss1/city',geo=fs.readFileSync(path+'.bin'),models=JSON.parse(fs.readFileSync(path+'.json'));
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1720" height="665" style="background:#0b1528;font:17px sans-serif;fill:#fff"><text x="30" y="34">ORPHÉON     /     PLAN ET COUPE     •     emprises animées en mètres</text>';
for(const [z,label] of [[0,'Rue'],[55,'Place'],[150,'Pont'],[264,'Chambre'],[364,'Révélation'],[440,'Toits']]){
 const x=55+z*3;
 svg+='<path d="M'+x+' 80v520" stroke="#688daa" stroke-dasharray="4 4"/><text x="'+x+'" y="71">'+z+'   '+label+'</text>';
}
let seed=39415;
for(const {x,y,z,kind,r,yaw,span,pass} of plots){
 const model=models[kind],{sin,cos}=Math;
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,a=Infinity,b=-Infinity;
 for(let j=0;j<15;j++){
 const sample=Object.fromEntries(model.rigs.map(o=>[o.channel,j<2?j:(seed=seed*16807%2147483647)/2147483647]));
 const mat=poseRig(model.rigs,sample);
 for(let i=model.start;i<model.start+model.count*12;i+=12){
 const k=geo[i+10]*12;
 const X=geo.readInt16LE(i)*.001,Y=geo.readInt16LE(i+2)*.001,Z=geo.readInt16LE(i+4)*.001;
 const f=v=>r*(mat[v]*X+mat[v+1]*Y+mat[v+2]*Z+mat[v+3]);
 const dx=f(k),dy=f(k+4),dz=f(k+8);
 const u=x+cos(yaw)*dx-sin(yaw)*dz,v=y+dy,w=z-sin(yaw)*dx-cos(yaw)*dz;
 xmin=Math.min(xmin,u);xmax=Math.max(xmax,u);ymin=Math.min(ymin,v);ymax=Math.max(ymax,v);a=Math.min(a,w);b=Math.max(b,w);
 }}
 console.log(kind,z,...[xmin,xmax,ymin,ymax,a,b,b-z-span].map(v=>v.toFixed(2)));
 const color=['#6caddf','#d09166','#ffcd8b','#86e3d8','#e98064','#465f82','#ffedb9','#fd9775','#cc97ef'][pass];
 for(const [h,l] of [[234-xmax*2.35,(xmax-xmin)*2.35],[514-ymax*3,(ymax-ymin)*3]])
 svg+='<rect stroke="'+color+'" fill="'+color+'" fill-opacity=".29" x="'+(55+a*3)+'" y="'+h+'" width="'+((b-a)*3)+'" height="'+l+'"><title>'+kind+' '+z+'</title></rect>';
}
fs.writeFileSync('docs/city79/plan.svg',svg+'<path stroke="white" fill="none" d="M55 234h1320 M55 514h1320"/><text x="55" y="636">Blanc · caméra    /    cuivre · instruments    /    vert · viaduc    /    rouge · chambre    /    ivoire · Maestro    /    mauve · transport. Les rectangles englobent aussi les vides.</text></svg>');
