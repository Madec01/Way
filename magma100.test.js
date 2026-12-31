import {DynamicDrawUsage} from './three.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createVolcano,lastCoal} from './magma100.js';
import {createScore} from './score100.js';

const score=createScore(JSON.parse(readFileSync('tracks/myboy/sync.json')));
test('My Boy • crown motion and plume rebuild on seek in full and lite', async t=>{
  t.mock.method(globalThis,'fetch',async path=>new Response(readFileSync(path)));
  for(const lite of [true,false]){
    const {mountain,update}=await createVolcano(lite);
    const tooth=mountain.getObjectByName('Dent1');
    const seam=mountain.getObjectByName('Fente');
    const crown=mountain.children.find(m=>m.isMesh && m.geometry.attributes.position.usage===DynamicDrawUsage);
    const plume=mountain.children.find(m=>m.isGroup);
    const at=time=>update(time,{...score(time),fire:true});
    function snapshot(){
      mountain.updateMatrixWorld(true);
      const matrices=[];
      mountain.traverseVisible(o=>{
        matrices.push([o.visible,o.matrixWorld.toArray(),o.instanceMatrix?.array.slice(),
          o.instanceColor?.array.slice(),o.material?.uniforms?.heat?.value]);
      });
      return [matrices,crown.geometry.attributes.position.array.slice()];
    }
    at(0);
    assert.ok(!seam.visible && !plume.visible);
    const original=snapshot();
    at(32.71);
    assert.ok(seam.visible && !plume.visible);
    at(86.7);
    const slab=crown.geometry.attributes.position.array.slice();
    at(90);
    assert.notDeepEqual(slab,crown.geometry.attributes.position.array);
    assert.ok(tooth.rotation.z>-.07);
    for(let i=0;i<80;i++)at(162+i/30);
    at(165);
    const peak=snapshot();
    assert.ok(tooth.rotation.z<-1.5 && plume.visible);
    const debris=mountain.getObjectByName('Finale');
    const jets=mountain.getObjectByName('Gerbes');
    const ash=mountain.getObjectByName('Cendres');
    const stream=mountain.children.find(m=>m.name.startsWith('Laves') && +m.name.at(-1)>0);
    at(198.8);
    assert.ok(!plume.visible && !ash.visible && !debris.visible && !jets.visible);
    assert.ok(lastCoal(198.8)>0 && !lastCoal(198.03) && !lastCoal(202));
    const warm=mountain.getObjectByName('Laves0').material.uniforms.heat.value;
    const collapsed=crown.geometry.attributes.position.array.slice();
    at(198.02);
    assert.ok(mountain.getObjectByName('Laves0').material.uniforms.heat.value<warm);
    assert.deepEqual(collapsed,crown.geometry.attributes.position.array);
    assert.notDeepEqual(collapsed,slab);
    const cold=stream.material.uniforms.heat.value;
    assert.ok(!jets.visible);
    assert.ok(!debris.visible);
    at(164.86);
    assert.ok(debris.visible && plume.visible);
    assert.ok(jets.visible && stream.material.uniforms.heat.value>cold+.5);
    assert.ok(Math.abs(jets.material.uniforms.age.value-.77)<1e-8);
    const blast=snapshot();
    const startAsh=ash.instanceMatrix.array.slice();
    at(167.31);
    assert.notDeepEqual(ash.instanceMatrix.array,startAsh);
    assert.equal(jets.geometry.index.count,6*(lite?38*16:82*26));
    update(164.86,{...score(164.86),fire:false});
    assert.ok(!jets.visible && !ash.visible && !plume.visible && !debris.visible);
    at(31);
    at(164.86);
    assert.deepEqual(snapshot(),blast);
    at(202.56);
    assert.ok(tooth.rotation.z<-1.5 && !plume.visible);
    at(165);
    assert.deepEqual(snapshot(),peak);
    at(0);
    assert.deepEqual(snapshot(),original);
  }
});
