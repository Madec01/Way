import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {cityPose,route,district} from './city.js';

const read=file=>readFileSync('tracks/boss1/'+file);
const models=JSON.parse(read('bays.json')), bytes=read('bays.bin');
const score=JSON.parse(read('orchestra.json')), curves=JSON.parse(read('city-motion.json'));
const pose=t=>cityPose(score,curves,t);
function bounds(name,x=0,z=0,a=0,r=1){
  const m=models[name],lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v);
  for(let n=0;n<=8;n++){
    const mat=poseRig(m.rigs,Object.fromEntries(m.rigs.map(j=>[j.channel,n/8])));
    for(let i=m.start;i<m.start+m.count*12;i+=12){
      const k=bytes[i+10]*12;
      const at=j=>r*(mat[j+3]+(mat[j]*bytes.readInt16LE(i)+mat[j+1]*bytes.readInt16LE(i+2)+mat[j+2]*bytes.readInt16LE(i+4))/1000);
      const X=at(k),Y=at(k+4),Z=at(k+8);
      const point=[x+Math.cos(a)*X-Math.sin(a)*Z,Y,z+Math.sin(a)*X+Math.cos(a)*Z];
      for(let d=0;d<3;d++){
        lo[d]=Math.min(lo[d],point[d]);hi[d]=Math.max(hi[d],point[d]);
      }
    }
  }
  return [...lo,...hi].map(v=>+v.toFixed(3));
}
test('Cité • volumes animés dans leurs travées et couloir ferroviaire indépendant',()=>{
  const inner=bounds('bridge'),outer=bounds('horn',13.45,-1,.62);
  assert.ok(inner[3]+.8<outer[0]);
  assert.ok(outer[3]+.6<bounds('skyline',24)[0]);
  for(const b of [inner,outer,bounds('tower',6.28,1,.53),bounds('horn',7.12,-1,.41),
    bounds('reactor'),bounds('spire'),bounds('lock'),bounds('maestro',0,0,0,1.58)]){
    assert.ok(b[2]>-8 && b[5]<8,b.join(','));
  }
});
test('Cité • ouverture, dégagement du chef et repositionnement indépendants du framerate',()=>{
  for(const steady of [false,true]){
    for(const t of [22.49,122.15]){
      const {stops,distance}=route(t,steady);
      assert.equal(district(distance/16,stops),'lock');
      assert.equal(cityPose(score,curves,t,steady).gate,1);
    }
    const {stops,distance}=route(124.91,steady);
    assert.equal(district(stops[4]+3,stops),'maestro');
    assert.ok(16*(stops[4]+3)-distance>3.1);
  }
  for(const hz of [30,60,120]){
    const target=pose(122.15);
    for(let i=0;i<2*hz;i++)pose(120.15+i/hz);
    assert.deepEqual(pose(122.15),target);
    pose(143);
    assert.deepEqual(pose(122.15),target);
  }
});
test('Cité • contact des mailloches et des peaux à chaque frappe',()=>{
  assert.equal(score.kicks.length,127);
  for(const [tick] of score.drums){
    const s=pose(tick/100);
    assert.equal(s.hammer,1);
    assert.equal(s.skin,1);
  }
});
