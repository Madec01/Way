import {actions,rigging,distance,regard} from '../../../theatre90.js';
import {writeFileSync} from 'node:fs';
const r=n=>Math.round(n*1e4)/1e4;
const inverse=d=>{
 let lo=-4,hi=200;
 for(let j=0;j<38;j++){const t=(lo+hi)/2;if(distance(t)<d)lo=t;else hi=t}
 return r(hi);
};
function reference(e){
 const {at,z,station,side,offset}=e;
 const projection=(width,height)=>{
   const a=side*Math.PI/2,ratio=width/height;
   const eye=regard({wave0:0,echo:0,air:0},at,Math.min(1,ratio*.87),false,ratio);
   const x=(Math.cos(a)*2.64-Math.sin(a)*offset)*ratio+eye.x*(z/20)**2;
   const y=Math.sin(a)*2.64+Math.cos(a)*offset+eye.y*(z/20)**2;
   return [r(width/2+.775*height*x/z),r(.415*height-.775*height*y/z)];
 };
 const entry=at-3.5,stow=at+e.hold+3;
 return {...e,entry:r(entry),entryDepth:r(station-distance(entry)),prepare:r(at-e.lead),prepareDepth:r(station-distance(at-e.lead)),
  release:r(at+e.hold),stow:r(stow),passage:inverse(station),exitDepthMinusThree:inverse(station+3),
  landscape:projection(568,320),portrait:projection(320,568)};
}
writeFileSync(new URL('../stations.json',import.meta.url),JSON.stringify({normalRail:actions.filter(e=>e.at<=150&&!(e.at>119&&e.at<122)).map(reference),harp:actions.slice(-4),rigging},null,2));
