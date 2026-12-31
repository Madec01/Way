import test from 'node:test';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {curtainGrip,frameGrip,stromaGrip} from './drape90.js';

const root=new URL('tracks/attraction2/',import.meta.url);
const assets=JSON.parse(readFileSync(new URL('drape90.json',root)));
const mesh=readFileSync(new URL('drape90.bin',root));

function vertices(name,channels,visit,models=assets,bytes=mesh){
  const m=models[name],rigs=models[m.source??name].rigs;
  const pose=poseRig(rigs,channels);
  for(let i=0;i<m.count;i++){
    const p=m.start+i*12,k=bytes[p+10]*12;
    const x=bytes.readInt16LE(p)/1000,y=bytes.readInt16LE(p+2)/1000,z=bytes.readInt16LE(p+4)/1000;
    const f=j=>pose[j]*x+pose[j+1]*y+pose[j+2]*z+pose[j+3];
    visit(f(k),f(k+4),f(k+8),k/12,bytes[p+9]);
  }
}
for(const lod of ['','Low']){
  for(const [name,grip] of [['curtain',curtainGrip],['frame',frameGrip]]){
    test('Contact et dégagement de la prise '+name+lod,()=>{
      let previous=0;
      for(let i=0;i<=48;i++){
        const open=i/48,[gx,gy,gz]=grip(open);
        let distance=Infinity,front=-Infinity,edge=Infinity;
        vertices(name+lod,{open},(x,y,z,j,m)=>{
          edge=Math.min(edge,x);
          if(j===1&&m===5)distance=Math.min(distance,Math.hypot(x-gx,y-gy,z-gz));
          if(j===0&&Math.abs(x-gx)<.06&&Math.abs(y-gy)<.06)front=Math.max(front,z);
        });
        assert.ok(distance<.001&&front<gz,'piton '+distance+' / tissu ou moulure '+front+' / doigt '+gz);
        assert.ok(edge>previous);
        previous=edge;
      }
      assert.ok(previous>3.64);
    });
  }
  test('Retournement et contraction physique des quatre secteurs '+lod,()=>{
    for(let i=0;i<4;i++){
      const name='stroma'+i+lod;
      const radius=(unfold,squeeze,wave=0)=>{
        let min=Infinity;
        vertices(name,{unfold,squeeze,wave},(x,y)=>min=Math.min(min,Math.hypot(x,y)));
        return min;
      };
      assert.ok(radius(0,0)>5.5);
      const relaxed=radius(1,0),contracted=radius(1,1);
      assert.ok(Math.abs(relaxed-3.2)<.01);
      assert.ok(Math.abs(contracted-1.65)<.01);
      assert.ok(Math.abs(radius(1,0,.21)-relaxed)>.05);
      for(let j=0;j<=24;j++)assert.ok(radius(j/24,1,j/24)>1.5);
      assert.equal(radius(1,0),relaxed);
    }
  });
}

test('Prise sur une fibre réelle à toutes les phases du retournement',()=>{
  for(let i=0;i<4;i++)for(const lod of ['','Low']){
    const name='stroma'+i+lod;
    for(let j=0;j<=24;j++){
      const channels={unfold:j/24,wave:j/24,squeeze:1-j/24};
      const [x,y,z]=stromaGrip(assets['stroma'+i],channels,i);
      let distance=Infinity;
      vertices(name,channels,(a,b,c,k)=>{
        if(k===12)distance=Math.min(distance,Math.hypot(a-x,b-y,c-z));
      });
      assert.ok(distance<.001);
    }
  }
});

import {regard} from './theatre90.js';
import {animateEye} from './iris89.js';

test('Deux iris en caméra fixe au kick de 148,884 s',()=>{
  const models=JSON.parse(readFileSync(new URL('globe89.json',root)));
  const bytes=readFileSync(new URL('globe89.bin',root));
  const score=JSON.parse(readFileSync(new URL('tides.json',root)));
  for(const lod of ['','Low']){
    const sample=t=>{
      const s=animateEye({air:0,upper:0,lower:0,pullA:0,pullB:0,pitch:0,split:0},t,score);
      const {squeeze}=regard(s,t,1,false).pose;
      let far=0,near=Infinity;
      vertices('globe'+lod,{gazeX:.5,gazeY:.5,squeeze},(x,y,z,j,m)=>{
        if(m===0)far=Math.max(far,Math.hypot(x,y));
      },models,bytes);
      vertices('stroma0'+lod,{squeeze,unfold:1},(x,y)=>near=Math.min(near,Math.hypot(x,y)));
      return [near,far];
    };
    const radii=[148.8,148.855,148.884,148.94,149.1].map(sample);
    for(let i=0;i<2;i++){
      const [a,b,c,d,e]=radii.map(r=>r[i]);
      assert.ok(a>b&&b>c&&c<d&&d<e&&c<a*.7);
    }
    assert.deepEqual(sample(148.884),radii[2]);
  }
});

test('Stries sculptées du stroma et harmoniques de la cornée',()=>{
  const carrier=(a,r)=>.5+.19*Math.sin(72*a+Math.sin(23*a+3*r)*1.62+Math.sin(r*9+a*7))
    +.18*Math.sin(39*a-r*4)+.11*Math.sin(a*105+r*7);
  const r=1.51,step=Math.PI/120;
  for(let i=0;i<4;i++){
    const ridges=new Map();
    vertices('stroma'+i+'Low',{unfold:1},(x,y,z,j,m)=>{
      if((m!==8&&m!==9)||Math.abs(Math.hypot(x,y)-(3.2+3.1*(r-.88)))>.002)return;
      const a=Math.atan2(y,x);
      for(let k=0;k<60;k++){
        const centre=i*Math.PI/2-Math.PI/4+(k+.5)*step;
        const expected=centre+.008*Math.sin(6*r+12*centre)+.006*Math.sin(r*9+7*centre);
        if(Math.cos(a-expected)<1-1e-7)continue;
        const amp=carrier(centre,r);
        assert.equal(m,amp>.32?8:9);
        const relief=.055+.38*amp+.13*Math.sin((r-.88)*Math.PI)+.08*Math.cos(4*centre-r*6);
        assert.ok(Math.abs(z-relief)<.001);
        ridges.set(k,m);
      }
    });
    assert.equal(ridges.size,60);
  }
});
