import {orchestraPose} from './orch89.js';
export const viaduc = [
  {kind:'sentinel',id:'pieu-amont',z:592.56,span:16,family:'heavy'},
  {kind:'porter',id:'marteau-transversal',z:705.5485997935416,span:20,family:'heavy'},
  {kind:'runner',id:'pile-des-tendeurs',z:773,span:16,family:'agile'}
].map(p=>({...p,x:0,y:0,yaw:0,r:1,pass:9}));
export const viaducPose=(p,t)=>orchestraPose(t,p.family==='heavy'?-1:1,p.family);
