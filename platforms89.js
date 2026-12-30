import {strokes} from './city-score.js';
const ease=(t,a,b)=>{
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*(3-2*u);
};
// Last two responses are marked in city-motion and the ensemble. The left
// hand sustains the previous entrance while the wand prepares the next one.
export const cues=[...strokes.slice(2),125.86,129.53];
export function direct(s,t){
 let gaze=.5,arm=0,hold=0,lean=.5;
 for(let i=0;i<cues.length;i++){
   const d=t-cues[i];
   if(d< -3 || d>2.42)continue;
   const side=[1,-1,1,-1,-1,1,-1,1,1,-1,1][i];
   const lead=ease(d,-2.91,-1.96)*ease(d,.53,-.42);
   gaze+=side*.47*lead;
   lean+=side*.45*ease(d,-2.45,-.76)*ease(d,.67,-.18);
   hold=Math.max(hold,ease(d,-1.33,-.03)*ease(d,2.4,.56));
   if(d>=-2.67&&d<.67){
     arm=d<-.37?.57*ease(d,-2.67,-.37):d<0?.57+.23*ease(d,-.37,0):.8+.2*ease(d,0,.67);
   }
 }
 return {...s,conduct:arm,prepare:ease(arm,0,.56)*ease(arm,.82,.59),
   lean,gaze,call:Math.max(.26*s.call,.96*hold),coda:ease(t,129.56,131.42)};
}
// Travelling music stands on the two service rails. One booking per side,
// with a wider gap during the underpass at the head of the valley.
export const bookings=[
 [-1,'horn',1,12],[1,'lyre',4,15],[-1,'bass',14,21],[1,'agile',17,24.9],
 [-1,'harp',22.1,29],[1,'bass',26,34],[-1,'agile',30,37],
 [1,'keyboard',35,45],[-1,'bass',38,44],[-1,'keyboard',45.4,52],
 [1,'horn',46.1,50.6], [1,'agile',51,62],[-1,'heavy',53,60],
 [-1,'harp',60.6,65.6],[1,'keyboard',62.8,68.6],[-1,'heavy',66,73.2],
 [1,'agile',69,76.4],[-1,'lyre',73.7,80.8],[1,'horn',77,84],
 [-1,'bass',81.5,88.6],[1,'harp',84.6,89.7],
 [-1,'bass',89.3,96],[1,'horn',91,95.3],[1,'agile',95.8,102.2],
 [-1,'harp',97,104.9],[1,'horn',103,110.3],[-1,'lyre',106,113.2],
 [1,'agile',110.9,116.6],[-1,'bass',113.7,119.7],
 [1,'agile',117.3,124],[-1,'heavy',120.1,127.6],[1,'harp',124.4,130],
 [-1,'bass',132.1,140.3],[1,'agile',132.5,139.5],[1,'lyre',140,146.9]
];
export function carriage(t,start,end,side,aspect,depthScale){
 const enter=ease(t,start,start+Math.min(1.05,(end-start)*.25));
 const leave=ease(t,end-1.09,end);
 const u=(t-start)/(end-start);
 const farther=1-enter;
 const span=Math.min(1.38,Math.max(.69,aspect*.74));
 const width=Math.min(1,aspect*.99);
 const depth=4.55-.48*u+farther*6;
 const axis=side*(1.94+.42*farther+5*leave)*aspect/span;
 return {x:axis,y:.32+.32*(1-width)-3.4*farther-1.8*leave,
   z:depth/depthScale,scale:.362*width,yaw:side*(.35+.48*farther-.2*leave),
   alpha:ease(t,start,start+.35)*ease(t,end,end-.36)};
}
