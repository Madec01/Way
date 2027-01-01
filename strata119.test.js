import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createScore} from './score100.js';
import {sites,route} from './flight119.js';
import {unpackStrata} from './strata119.js';
import * as T from './three.js';
const score=createScore(JSON.parse(read('tracks/myboy/sync.json')));
const ranges={
  cave:[[0,46]],well:[[0,61]],prison:[[43,102],[129,168]],
  lake:[[86,131]],heart:[[116,170]],crown:[[123,177]]
};
for(const suffix of ['','-lite']) {
  test('Strata · swept camera to animated Blender triangles '+(suffix||'HD'),()=>{
    const ab=read('tracks/myboy/strata119'+suffix+'.bin');
    const g=unpackStrata(ab.buffer.slice(ab.byteOffset,ab.byteOffset+ab.length));
    for(const k in sites)g[k].visible=false;
    const fps=30;
    for(const [k,windows] of Object.entries(ranges)){
      const mesh=g[k];mesh.visible=true;
      const pose=mesh.material.uniforms.pose.value.image.data;
      const {position,joint}=mesh.geometry.attributes;
      const point=new T.Vector3(),p=new T.Vector3(),m=new T.Matrix4(),tri=new T.Triangle();
      let best=Infinity,at=-1;
      const index=mesh.geometry.index.array;
      // A submesh is rigid, so its local bounds can reject it without moving all
      // its vertices every frame. Uniform authored scale restores world units.
      const bounds=[];
      for(let j=0;j<index.length;j+=3){
        const id=joint.getX(index[j]);
        const b=bounds[id]??={id,first:j,box:new T.Box3()};
        b.end=j+3;
        for(let l=j;l<j+3;l++)b.box.expandByPoint(point.fromBufferAttribute(position,index[l]));
      }
      const local=new T.Vector3();
      for(const [ts,te] of windows){
        const origin=new T.Vector3(...(k==='prison'&&ts>120?[0,-72,-370]:sites[k]));
        for(let i=ts*fps;i<te*fps;i++){
          const t=i/fps;
          g.update(t,score(t),false);
          p.fromArray(route(t)).sub(origin);
          for(const {id,first,end,box} of bounds){
            m.fromArray(pose,16*id);
            const scale=m.getMaxScaleOnAxis();
            local.copy(p).applyMatrix4(m.invert());
            if(box.distanceToPoint(local)*scale>=best)continue;
            for(let j=first;j<end;j+=3){
              tri.a.fromBufferAttribute(position,index[j]);
              tri.b.fromBufferAttribute(position,index[j+1]);
              tri.c.fromBufferAttribute(position,index[j+2]);
              const gap=tri.closestPointToPoint(local,point).distanceTo(local)*scale;
              if(gap<best){best=gap;at=t}
            }
          }
        }
      }
      console.log(k,suffix,best,at);
      assert.ok(best>.42,k+' at '+at);
      mesh.visible=false;
    }
    const row=t=>{
      for(const k in sites)g[k].visible=true;
      g.update(t,score(t),false);
      return Object.keys(sites).map(k=>g[k].material.uniforms.pose.value.image.data.slice());
    };
    const forward=row(75.85);
    row(162.94);row(12.01);
    assert.deepEqual(row(75.85),forward);
    g.dispose();
  });
}
