import {direct} from './platforms89.js';
// Developed chainage along the valley, positive local Z towards the player.
// The wrist stands in front of the bridge, not in the plane of the shoulders.
export const pont=[
 {id:'forge',kind:'lock91',x:0,y:0,z:1151,r:1,yaw:0,span:4,pass:6},
 {id:'soufflet',kind:'lock91',x:0,y:0,z:1164,r:1,yaw:0,span:4,pass:6},
 {id:'maestro',kind:'director',x:-4.5,y:-2.3,z:1184+5.76*1.65,r:1.65,yaw:0,span:14,pass:6}
];
export function pontPose(p,t,s){
 if(p.kind==='director')return direct(s,t);
 const u=p.id==='forge' ? s.unlock : s.openSky;
 return {...s,release:u};
}
