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

import {PerspectiveCamera} from './three.js';
import {sites,frameCamera} from './route105.js';
test('Roux • dégagement caméra et bras pendant la traversée de rive',async context=>{
  context.mock.method(globalThis,'fetch',async f=>new Response(await readFile(f)));
  const d=await createDivas(true);
  context.after(()=>d.dispose());
  const camera=new PerspectiveCamera(),actor=d.actors[1],mesh=actor.children[0];
  const [x,y,z,angle]=sites[1];
  actor.position.set(x,y,z);
  actor.rotation.y=angle;
  const point=new Vector3(),eye=new Vector3();
  let closest=Infinity;
  for(let f=550;f<=661;f++){
    const t=f/10;
    frameCamera(camera,t,844/390,'stable');
    d.update(t,score(t));
    actor.updateMatrixWorld(true);
    actor.worldToLocal(eye.copy(camera.position));
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      mesh.getVertexPosition(i,point);
      closest=Math.min(closest,point.distanceTo(eye));
    }
  }
  context.diagnostic('Plus courte distance échantillonnée en mètres '+closest.toFixed(3));
  assert.ok(closest>.55);
});

test('Windmill • cornes des trois chanteuses et retour après recherche',async context=>{
  context.mock.method(globalThis,'fetch',async f=>new Response(await readFile(f)));
  const d=await createDivas(true);
  context.after(()=>d.dispose());
  for(const time of [181,79,130,181]){
    d.update(time,score(time));
    for(const [i,g] of d.actors.entries()){
      g.updateMatrixWorld(true);
      const sk=g.children[0].skeleton,side=i===1||i===0&&time===130?-1:1;
      const pos=name=>g.worldToLocal(sk.getBoneByName(name).getWorldPosition(new Vector3()));
      const palm=pos('palm'+side);
      assert.ok(palm.y>8);
      for(let k=0;k<5;k++){
        const finger='phalanx'+side+'.'+k+'.';
        const delta=pos(finger+2).sub(pos(finger+0));
        if(k===0)assert.ok(side*delta.x>.2);
        else if(k===1||k===4)assert.ok(delta.y>.4);
        else assert.ok(delta.y<-.15);
      }
    }
  }
});
