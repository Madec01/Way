import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {wheel,crownState,conductor,direct,ripple,districts,couronne} from './couronne93.js';
const meta=JSON.parse(readFileSync('tracks/boss1/couronne93.json'));
const bytes=readFileSync('tracks/boss1/couronne93.bin');
test('Orphéon • amorce, percussion, déphasage puis immobilisation',()=>{
 const s={bass:.41};
 assert.deepEqual(crownState(118.4579,s),crownState(122.15,s));
 assert.ok(crownState(122.4,s).catch2>crownState(122.4,s).catch0);
 assert.equal(crownState(124.24,s).catch1,1);
 assert.ok(direct(123.3,s).look>0);
 assert.equal(direct(123.3,s).elbowW,0);
 assert.equal(direct(125.86,s).palmW,0);
 assert.equal(direct(129.53,s).palmE,0);
 assert.equal(direct(129.73,s).open,0);
 assert.ok(direct(129.74,s).open>0);
 assert.equal(direct(131.6,s).open,1);
 const first=districts.find(p=>p.name==='louvre');
 assert.equal(ripple(131.6,first,s).peel,1);
});
test('Orphéon • reprise identique après repositionnement, deux définitions',()=>{
 for(const low of [false,true]){
   const capture=(t,d)=>{
     const log=[];
     const rig={place(...args){log.push(args)},draw(_,name,state,pass){
       const m=meta[name]; assert.ok(m&&m.count>0);
       assert.equal(name.endsWith('Low')||!low,true);
       log.push([name,pass,poseRig(meta[m.source??name].rigs,state)]);
     }};
     couronne({t,s:{bass:.37},d,low,rig});
     return log;
   };
   const passage=capture(131.6,1184);
   capture(143,1320);capture(122,1155);
   assert.deepEqual(capture(131.6,1184),passage);
 }
});
function clearance(p,c,low){
 const m=meta[p.name+(low?'Low':'')],rigs=meta[p.name].rigs;
 assert.ok(rigs.length<=48);
 let minimum=Infinity,arm=Infinity;
 const a=poseRig(rigs,c);
 for(let i=0,k=m.start;i<m.count;i++,k+=12){
   const b=12*bytes[k+10],x=bytes.readInt16LE(k)*.001,y=bytes.readInt16LE(k+2)*.001,z=bytes.readInt16LE(k+4)*.001;
   const X=p.x+p.side*p.scale*(a[b]*x+a[b+1]*y+a[b+2]*z+a[b+3]),Y=p.y+p.scale*(a[b+4]*x+a[b+5]*y+a[b+6]*z+a[b+7]);
   const Z=p.z-p.scale*(a[b+8]*x+a[b+9]*y+a[b+10]*z+a[b+11]);
   minimum=Math.min(minimum,Math.max(Math.abs(X)/1.4,Math.abs(Y)/1.2));
   if(Math.abs(X)<1.4&&Math.abs(Z-1184)<1.5)arm=Math.min(arm,Y);
 }
 assert.ok(minimum>1,p.name+': '+minimum);
 return arm;
}
test('Orphéon • échantillonnage des sommets exportés, bras au-dessus de la voie',()=>{
 const s={bass:.85};
 for(const low of [false,true]){
  for(let f=0;f<=24*30;f+=process.env.EXHAUSTIVE?1:6){
   const t=108+f/30;
   if(t>=114.7&&t<130.3) clearance(wheel,crownState(t,s),low);
   for(const p of conductor){
    const y=clearance(p,direct(t,s),low);
    if(p.name==='cantor'&&Math.abs(t-131.6)<.01){
      assert.ok(y>2.45&&y<4);
      if(process.env.EXHAUSTIVE)console.log('S1184 • Y min',low?'léger':'complet',y);
    }
   }
  }
  for(const p of districts)for(let f=0;f<=24;f++)clearance(p,{pulse:f/24,peel:f/24},low);
 }
});
test('Orphéon • mailloche et peau coïncident au contact puis pendant la compression',()=>{
  for(const name of ['portBass','portBassLow']){
    const m=meta[name],rigs=meta.portBass.rigs;
    const verts=[];
    for(let i=0,k=m.start;i<m.count;i++,k+=12){
      const ch=rigs[bytes[k+10]].channel;
      if(ch==='dent'||(ch==='lift'&&bytes[k+9]===4))verts.push(k);
    }
    for(let ms=125290;ms<=126390;ms++){
      const t=ms/1000;
      const a=poseRig(rigs,direct(t,{}));
      let skin=-Infinity,felt=Infinity;
      for(const k of verts){
        const id=bytes[k+10],b=12*id;
        const x=bytes.readInt16LE(k)*.001,y=bytes.readInt16LE(k+2)*.001,z=bytes.readInt16LE(k+4)*.001;
        const Y=a[b+4]*x+a[b+5]*y+a[b+6]*z+a[b+7];
        if(rigs[id].channel==='dent')skin=Math.max(skin,Y);
        if(rigs[id].channel==='lift'&&bytes[k+9]===4)felt=Math.min(felt,Y);
      }
      if(t>=125.86&&t<=125.924)assert.ok(Math.abs(skin-felt)<.001,[name,skin,felt]);
      else assert.ok(felt>skin,[name,skin,felt]);
    }
  }
});
