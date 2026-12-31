import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {quarter,keys,banks,place} from './place93.js';
import {station,railwayDistance} from './metropolis.js';
import {cues} from './orch89-score.js';
const D=t=>railwayDistance(station(t));
const meshes=JSON.parse(readFileSync('tracks/boss1/place93.json'));
const bytes=readFileSync('tracks/boss1/place93.bin');

test('Rotonde • le coup de 22,47 précède la rupture et le transfert du parvis',()=>{
 assert.ok(cues.agile.some(([at])=>at===22.47));
 assert.equal(quarter(22.47).skin,0);
 assert.equal(quarter(22.49).shock0,0);
 assert.equal(quarter(22.49).flight0,3/24);
 assert.ok(quarter(22.52).skin>0);
 assert.ok(quarter(22.52).shock0>0);
 assert.equal(quarter(22.52).shock2,0);
 assert.ok(quarter(22.52).flight0>3/24);
});
test('Rotonde • les neuf glissières répondent aux neuf leviers et à leurs fins indépendantes',()=>{
 const chord=cues.keyboard.filter(([t])=>t===42.7653);
 assert.deepEqual(chord.map(x=>x[2]),banks[3][5]);
 for(let i=0;i<9;i++){
   assert.equal(keys(42.7653,banks[3])['key'+i],1);
   assert.equal(keys(43.2,banks[3])['key'+i],Number(i!==8));
   assert.equal(keys(44.78,banks[3])['key'+i],0);
 }
});
test('Rotonde • les trois secteurs reprennent leur ordre initial sur le palier suivant',()=>{
 const p=poseRig(meshes.crown.rigs,quarter(28.3));
 for(let k=0;k<3;k++){
  const i=12*k;
  assert.equal(p[i+11],-26);
  assert.equal(p[i],1);assert.equal(p[i+5],1);assert.equal(p[i+10],1);
  assert.equal(Math.abs(p[i+3]),0);assert.equal(Math.abs(p[i+7]),0);
 }
});
function radial(name,lod,params){
 const m=meshes[name+lod],a=poseRig(meshes[name].rigs,params);
 let r=Infinity;
 for(let i=0;i<m.count;i++){
   const k=m.start+i*12,j=bytes[k+10]*12;
   const x=bytes.readInt16LE(k)*.001,y=bytes.readInt16LE(k+2)*.001,z=bytes.readInt16LE(k+4)*.001;
   const px=a[j]*x+a[j+1]*y+a[j+2]*z+a[j+3];
   const py=a[j+4]*x+a[j+5]*y+a[j+6]*z+a[j+7];
   r=Math.min(r,px*px+py*py);
 }
 return Math.sqrt(r);
}
test('Rotonde • dégagement radial dans les deux exports et entre les images clés',()=>{
 for(const lod of ['','Low']){
  for(const name of ['plate','crown','rotundaKeys','drum','passerelle']){
   let min=Infinity,at;
   const chords=name==='rotundaKeys';
   for(let i=0;i<=200;i++){
     const t=chords?40+i*.039:21+i*.038;
     const r=radial(name,lod,chords?keys(t,banks[3]):quarter(t));
     if(r<min){min=r;at=t}
   }
   assert.ok(min>1.8,[name,lod,min,at].join(' '));
  }
 }
});
test('Rotonde • sauts et reprises conservent les transformations et les stations des pièces',()=>{
 function snapshot(t){
  const out=[],rig={place(...args){out.push(args)},draw(_,name,state){out.push([name,[...poseRig(meshes[meshes[name].source??name].rigs,state)]])}};
  place({rig,t,d:D(t),low:false});
  return out;
 }
 const times=[22.47,22.49,22.64,23.41,26,28.17,37.2345,42.7653,43.04,44.6088,50.02];
 const first=times.map(snapshot);
 for(let i=0;i<120;i++)snapshot(20+i*.26);
 assert.deepEqual([...times].reverse().map(snapshot).reverse(),first);
});
test('Rotonde • le feutre exporté atteint le plan du disque et suit son enfoncement',()=>{
 function clearance(lod,t){
   const drum=meshes.drum, mesh=meshes['drum'+lod], a=poseRig(drum.rigs,quarter(t));
   const stroke=drum.rigs.findIndex(r=>r.name==='Frappe');
   let hammer=Infinity,disc=-Infinity;
   for(let i=0;i<mesh.count;i++){
     const k=mesh.start+i*12,j=bytes[k+10]*12;
     const x=bytes.readInt16LE(k)*.001,y=bytes.readInt16LE(k+2)*.001,z=bytes.readInt16LE(k+4)*.001;
     const py=a[j+4]*x+a[j+5]*y+a[j+6]*z+a[j+7];
     if(j===stroke*12&&x>2.3)hammer=Math.min(hammer,py);
     if(j===12&&bytes[k+9]===4)disc=Math.max(disc,py);
   }
   return hammer-disc;
 }
 for(const lod of ['','Low']){
   assert.ok(clearance(lod,22.4426)>1.3);
   for(const at of [22.47,22.49,22.548])
      assert.ok(Math.abs(clearance(lod,at))<.002,[lod,at,clearance(lod,at)]);
   assert.ok(clearance(lod,22.81)>.15);
 }
});
test('Rotonde • le quartier gauche traverse le champ et devient une passerelle',()=>{
 const P=t=>poseRig(meshes.passerelle.rigs,quarter(t));
 const a=P(19),b=P(24.6),c=P(27.5);
 assert.equal(a[3],-12);
 assert.ok(b[7]>10);
 assert.ok(Math.abs(c[3])<.001);
 assert.ok(Math.abs(c[7]-6.34)<.001);
 assert.equal(c[11],-10);
 assert.equal(c[1],1);
 assert.equal(c[4],-1);
 assert.ok(250-c[11]-D(27.5)>10);
});
test('Rotonde • la réattaque du levier 20 se propage à la façade suivante',()=>{
 assert.ok(cues.keyboard.some(([t,,k])=>t===42.9996&&k===20));
 assert.ok(keys(43.2,banks[3]).key8<.01);
 assert.equal(keys(43.2,banks[4]).key8,1);
 for(const [name,m] of Object.entries(meshes)){
    if(m.rigs)assert.ok(m.rigs.length<=48,name);
    assert.ok(m.start+m.count*12+m.length*2<=bytes.length,name);
 }
});
