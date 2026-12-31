import {viaduc,viaducPose} from './viaduc91.js';
import {pont,pontPose} from './pont91.js';
import {orchestraPose} from './orch89.js';
const mount=(items,pack)=>items.map(p=>({...p,pack,side:p.side??(Math.sign(p.x)||1)}));
// Master seconds are editorial anchors only. All transforms belong to the city.
const seats=[
  ['pompes','bass',.3646,-5,-.4,14,1.08,-.85],
  ['onglet','harp',4.4685,5,.3,48,1.37,.68],
  ['tension','treuil',4.4685,0,0,53,1,0],
  ['vent','horn',8,-6,1,93,1.58,-.82],
  ['presse','bass',12,6,0,148,1.41,.7],
  ['pavillon','horn',16.9109,-7,.6,203,2,-.54],
  ['place','agile',22.47,3.98,-.53,231,1.48,.5],
  ['gradins','bass',25,-5,-1.7,247,1.22,-.72],
  ['onde','bass',28,6,-1.6,266,1.56,.84],
  ['sommier','keyboard',35.383,-7,0,310,1.81,-.83],
  ['accord','keyboard',37.2345,8,1,334,2.1,.71],
  ['retour','keyboard',42.7653,8,.79,406,2.25,1.02],
  ['translation','keyboard',44.6088,-6,.62,431,1.72,-1.22],
  ['estacade','horn',47,7,0,482,1.72,.71],
  ['seuil','stays',53,0,0,548,1,0],
  ['recul','bass',58.94,5,-2,607,1.21,.6],
  ['suspension','stays',66,0,0,647,1,0],
  ['onde-pile','bass',70.94,-6,-2,726,1.42,-.57],
  ['harpe','fan',74.3697,0,0,762,1,0],
  ['répons','horn',76.0052,-9,.45,786,2.04,-.58],
  ['pavillons','horn',79.70,8,1,804,1.83,.47],
  ['canon','horn',82,-9,.72,823,2.2,-.61],
  ['culée','stays',85,0,0,842,1,0],
  ['conduites','horn',109.1981,7.5,0,1021,2.01,.71],
  ['clapets','horn',110.5835,-7,-1,1039,1.81,-.62],
  ['pression','bass',125.86,5.8,-1.1,1175,1.22,.49],
  ['souffle','relais',129.535,-5.1,-.9,1187.5,1,-.8],
  ['retombée','relais',129.535,5.1,-.9,1187.5,1,.8],
  ['terrasses','keyboard',131.6,-8,-3,1211,2,-.6],
  ['toits','bass',134,9,-2,1228,1.76,.86],
  ['cascade','bass',136,-7,-2.5,1251,1.69,-.8],
  ['verrière','harp',140.6,7,-.85,1297,1.92,.76],
  ['dernier','keyboard',140.6,-8,-1.3,1308,2,-.67],
  ['détente','bass',144.033,7,-1.85,1346,1.8,.74],
  ['belvédère','relais',144.437,-6,-1.02,1363,1.65,-.74]
].map(([id,kind,at,x,y,z,r,yaw])=>({id,kind,at,x,y,z,r,yaw,pass:9,span:['stays','fan'].includes(kind)?12:5*r}));
const rails=Array.from({length:118},(_,i)=>({id:'rail-'+i,kind:'rail',x:0,y:0,z:6+12*i,yaw:0,r:1,span:6,pass:0}));
export const stations=[...mount(viaduc,'viaduc91'),...mount(pont,'pont91'),...mount([...seats,...rails],'siege91')];
const rest={};
export function stateAt(p,t,s){
  if(p.pack==='viaduc91')return viaducPose(p,t,s);
  if(p.pack==='pont91')return pontPose(p,t,s);
  if(p.kind==='rail')return rest;
  if(p.kind==='relais'){
    const v={},start=p.at+(p.side>0?.18:0);
    for(let i=0;i<8;i++){
      const d=t-start-.043*i;
      v['blade'+i]=d<=0?0:Math.min(1,d/.104)*Math.exp(-Math.max(0,d-.41)*2.1);
    }
    return v;
  }
  const v=orchestraPose(t,p.side,['stays','fan','treuil'].includes(p.kind)?'harp':p.kind);
  if(p.kind==='bass'){
    const kick=orchestraPose(t-(p.id==='onde-pile'?.135:p.id==='recul'?.091:0),p.side,'heavy');
    v.low0=Math.max(v.low0||0,kick.dent0||0,kick.dent1||0);
  }
  return v;
}
