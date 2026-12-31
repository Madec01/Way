import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {geology} from './geology105.js';
import {Scene,TextureLoader,Texture,Matrix4,Vector3} from './three.js';
import {createScore} from './score100.js';
const source=JSON.parse(readFileSync('tracks/myboy/geology105.json'));
const score=createScore(JSON.parse(readFileSync('tracks/myboy/sync.json')));
test('My Boy • closed columns and reversible anchored vents at both qualities',async t=>{
  t.mock.method(globalThis,'fetch',async path=>new Response(readFileSync(path)));
  t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture());
  for(const shape of source){
    assert.equal(shape.f.length,shape.hot.length*3);
    const edges=new Map();
    for(let i=0;i<shape.f.length;i++){
      const a=shape.f[i],b=shape.f[i%3===2?i-2:i+1];
      assert.ok(a>=0 && a<shape.v.length/3);
      const key=a<b?a+':'+b:b+':'+a;
      edges.set(key,(edges.get(key)??0)+1);
    }
    assert.ok([...edges.values()].every(count=>count===2));
    for(const clip of shape.clips){
      for(let j=1;j<clip.keys.length;j++) assert.ok(clip.keys[j][0]>clip.keys[j-1][0]);
    }
  }
  for(const lite of [false,true]){
    const scene=new Scene(), play=await geology(scene,lite);
    const at=t=>play(t,{...score(t),fire:true});
    const pose=(name,index=0)=>{
      const m=new Matrix4();
      scene.getObjectByName(name).getMatrixAt(index,m);
      return m;
    };
    const snapshot=()=>scene.children.map(m=>m.instanceMatrix.array.slice(0,16*m.count));
    at(0);
    const origin=snapshot();
    at(45);
    const falls=scene.getObjectByName('Coulées de la faille');
    assert.equal(falls.count,3);
    assert.ok(Math.abs(pose(falls.name,1).elements[12]-5.24)<.001);
    at(80);
    assert.equal(falls.count,0);
    assert.ok(pose('Orgue 00').elements[13]>10);
    at(108.21);
    const slab=pose('Lèvre 00');
    at(108.35);
    assert.deepEqual(pose('Lèvre 00').elements.slice(0,12),slab.elements.slice(0,12));
    at(111);
    assert.notDeepEqual(pose('Lèvre 00').elements.slice(0,12),slab.elements.slice(0,12));
    assert.equal(falls.count,23);
    const gap=snapshot();
    let j=0;
    for(const shape of source){
      for(const [index,c] of shape.clips.entries()){
        if(!c.socket)continue;
        const p=new Vector3(...c.socket).applyMatrix4(pose(shape.id,index));
        assert.ok(p.distanceTo(new Vector3().setFromMatrixPosition(pose('Soupiraux',j++)))<.00001);
      }
    }
    assert.equal(j,scene.getObjectByName('Soupiraux').count);
    at(139.22);
    const direct=snapshot();
    at(0);
    assert.deepEqual(snapshot(),origin);
    at(111);
    assert.deepEqual(snapshot(),gap);
    at(139.22);
    assert.deepEqual(snapshot(),direct);
  }
});
