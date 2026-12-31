import { Vector3 } from './three.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createDivas } from './divas100.js';
import { createScore } from './score100.js';

const score=createScore(JSON.parse(await readFile('tracks/myboy/sync.json','utf8')));
for(const lite of [true,false])test('Prises sur les corniches, retour arrière et libération de la dalle • '+(lite?'mobile':'HD'),async context=>{
  context.mock.method(globalThis,'fetch',async f=>new Response(await readFile(f)));
  const d=await createDivas(lite);
  context.after(()=>d.dispose());
  for(const time of [108.21,162.14,164,75.85,108.21,32.71]){
    d.update(time,score(time));
    for(const [i,group] of d.actors.entries()){
      if(i&&time<70)continue;
      group.updateMatrixWorld(true);
      const sk=group.children[0].skeleton;
      for(const side of [-1,1]){
        const palm=sk.getBoneByName('palm'+side),ledge=sk.getBoneByName('ledge'+side);
        const point=new Vector3(3.2*side,2.51,2.76).add(ledge.position);
        const wrist=group.worldToLocal(palm.getWorldPosition(new Vector3()));
        if(time===164&&i===2)assert.ok(wrist.y-point.y>4.5);
        else assert.ok(wrist.distanceTo(point)<1e-5,JSON.stringify({time,i,side,point,wrist}));
        for(let finger=0;finger<5;finger++)for(let joint=0;joint<3;joint++)
          assert.ok(sk.getBoneByName('phalanx'+side+'.'+finger+'.'+joint).rotation.x>=0);
      }
    }
  }
});
