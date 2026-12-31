import {mkdirSync,writeFileSync as write,readFileSync as file} from 'node:fs';
import {deflateSync,crc32} from 'node:zlib';
import {scene} from './pass.mjs';
import {checkMounts,distance} from './mounts.mjs';
import {observe,views,labels} from './events.mjs';
import {stations} from '../../../stations91.js';
import {cues} from '../../../orch89-score.js';
const out='docs/orpheon91/';
mkdirSync(out+'id',{recursive:true});
const render=await scene();
const list=[
 ['pompes',.3646,'bass'],['onglet',4.4685,'strings'],['tension',4.4685,'strings'],['pavillon',16.9109,'brass'],
 ['place',22.47,'agile'],['sommier',35.383,'register'],['accord',37.2345,'keyboard'],
 ['retour',42.7653,'keyboard'],['pieu-amont',56.17,'heavy'],['pieu-amont',58.94,'heavy'],
 ['marteau-transversal',68.17,'heavy'],['marteau-transversal',70.94,'heavy'],
 ...[71.15,72.08,73.46,73.92].map(t=>['pile-des-tendeurs',t,'agile']),
 ['harpe',74.3697,'strings'],['pile-des-tendeurs',74.39,'agile'],
 ['répons',76.0052,'brass'],['pavillons',79.6981,'brass'],['canon',81.547,'brass'],
 ...[109.1981,109.427,109.6558,110.1199].map(t=>['conduites',t,'brass']),
 ['clapets',110.5835,'brass'],['maestro',109.1981,'regard'],
 ['maestro',118.4579,'tension'],['maestro',122.15,'ouverture'],
 ['pression',125.8432,'bass'],['maestro',125.86,'heavy'],
 ['maestro',129.53,'regard'],['souffle',129.535,'synth'],['retombée',129.715,'synth + 180 ms'],
 ['maestro',131.6,'traversée'],['verrière',140.6035,'strings'],['dernier',140.6092,'keyboard'],
 ['détente',144.033,'bass'],['belvédère',144.437,'synth']
];
function renderID(path){
  return ({inv,winner,before},marks,w,h)=>{
    const data=Buffer.alloc((w+1)*h);
    for(let i=0;i<marks.length;i++){
      const tag=winner[i];
      const index=tag?({1:5,2:6,4:7,8:8})[tag]:before[i]?4:inv[i]>.077?3:inv[i]>.02?2:inv[i]?1:0;
      data[i+1+Math.floor(i/w)]=index+9*marks[i];
    }
    const colors=[[6,7,18],[18,26,44],[44,56,74],[64,78,95],[115,34,48],[255,182,52],[70,245,209],[169,130,255],[86,147,225]];
    const palette=Buffer.from([[0,0,0],[90,30,50],[30,50,90],[80,60,80]].flatMap((q,i)=>colors.flatMap(c=>c.map((v,k)=>(i?.67:1)*v+q[k]))));
    const u=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
    function block(s,b=Buffer.alloc(0)){
      const d=Buffer.concat([Buffer.from(s),b]);return Buffer.concat([u(b.length),d,u(crc32(d))]);
    }
    write(path,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
      block('IHDR',Buffer.concat([u(w),u(h),Buffer.from([8,3,0,0,0])])),
      block('PLTE',palette),block('IDAT',deflateSync(data)),block('IEND')]));
  };
}
function inspect(id,t,source){
  const p=stations.find(q=>q.id===id);
  const attack=cues[source]?.filter(row=>Math.abs(row[0]-t)<.00001);
  if(attack&&!attack.length)throw Error('Missing '+source+' at '+t);
  const drum=labels(p.kind)[1]==='peau';
  let lead=.14,tail=.21,contact=0;
  if(drum){
    const row=cues[source],j=row.findIndex(r=>r[0]===t),slow=source==='heavy';
    lead=Math.min(slow?.4:.29,.55*(t-(row[j-2]?.[0]??-5)));
    tail=Math.min(slow?.33:.24,.45*((row[j+2]?.[0]??180)-t));
    contact=tail*.095;
  }else if(p.kind==='director'){lead=1.33;tail=.67}
  else if(source==='keyboard'){lead=.05;tail=.11}
  else if(source==='register'){lead=.065;tail=.21}
  else if(source==='brass'){lead=.32;tail=.45}
  else if(source==='bass'){lead=.075;tail=.32}
  const dt=drum?[-lead,-lead*.44,-.05,0,.01,contact,.09,tail*.59,tail]:[-lead,0,tail];
  if(t===22.47)dt.push(.019,.02,.021);
  if(t===131.6)dt.push(-.65,-.28);
  const frames=dt.sort((a,b)=>a-b).map(d=>observe(render,p,t,t+d,views[0],false,
    d===0?renderID(out+'id/'+t+'-'+id+'.png'):null));
  const result={id,t,source,attack,lead,tail,contact,station:p.z,player:distance(t),labels:labels(p.kind),frames,
    views:Object.fromEntries(views.map(v=>[v[0],v[0]==='H'?frames.find(q=>q.t===t):observe(render,p,t,t,v)]))};
  console.log(id,t,Object.values(result.views).map(f=>f.parts.map(z=>z.seen).join('/')).join(' '));
  return result;
}
const fileName=out+'metrics.json';
if(process.argv[2]==='mounts')write(out+'mounts.json',JSON.stringify(checkMounts(render,60)));
else if(process.argv[2]==='report')await import('./report.mjs');
else {
  const prior=process.argv.length>2?JSON.parse(file(fileName)):[];
  const rows=list.map(([id,t,s])=>!process.argv.slice(2).includes(id)&&prior.find(q=>q.id===id&&q.t===t)||inspect(id,t,s));
  write(fileName,JSON.stringify(rows));await import('./report.mjs');
}
