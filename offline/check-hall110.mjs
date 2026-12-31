// Offline geometry and phase checks. Run with node offline/check-hall110.mjs.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Scene } from '../three.js'
import { createHall } from '../hall110.js'
import { conduction } from '../cue110.js'
const read = async name=>JSON.parse(await readFile(new URL('../tracks/roboticdancebattle/'+name+'.json',import.meta.url)))
const source=await read('sync')
const score=conduction(source,(await read('voyage.rift')).beats)
const data=await read('hall')
const original=globalThis.fetch
globalThis.fetch=async url=>{
  assert.equal(url.pathname.endsWith('/tracks/roboticdancebattle/hall.json'),true)
  return {ok:true,json:async()=>data}
}
assert.equal(data.curves.length,15)
for (const [i,[start,end,keys]] of data.curves.entries()) {
  const cue=source.staging.rotations[i]
  assert.equal(start,cue.startMs/1000)
  assert.equal(end,cue.endMs/1000)
  assert.ok(Math.abs(keys.at(-1)-Math.PI*cue.deltaDeg/180)<1e-5)
}
// A supporting plane outside the central cylinder bounds whole triangles,
// including edges joining the tested vertices.
function bound(mesh) {
  const m=mesh.instanceMatrix.array,p=mesh.geometry.attributes.position.array
  let minimum=Infinity
  assert.ok(mesh.count<=mesh.instanceMatrix.count)
  for(let i=0;i<mesh.count*16;i+=16){
    let x=m[i+12], y=m[i+13]-1.3
    const radius=Math.hypot(x,y)
    if(radius>.1 && !mesh.name.endsWith('arch') && !mesh.name.endsWith('span')){ x/=radius; y/=radius }
    else { x=-m[i+4]; y=-m[i+5] }
    const a=m[i]*x+m[i+1]*y,b=m[i+4]*x+m[i+5]*y,c=m[i+8]*x+m[i+9]*y
    for(let j=0;j<p.length;j+=3)
      minimum=Math.min(minimum,x*m[i+12]+y*(m[i+13]-1.3)+a*p[j]+b*p[j+1]+c*p[j+2])
  }
  return minimum
}
for(const lite of [false,true]) {
  const scene=new Scene()
  const hall=await createHall(scene,lite)
  const pose=(t,motion=1,z=-3*t)=>hall.update(t,{...score(t),glow:0,motion},z)
  let min=Infinity,peak=0
  for (let i=0;i<=1888;i++) {
    pose(i/10)
    let triangles=0
    for (const mesh of scene.children) {
      triangles+=mesh.count*mesh.geometry.index.count/3
      const clearance=bound(mesh)
      if(!(clearance>=6)) throw new Error(mesh.name+' '+i/10+'s '+clearance+'m')
      min=Math.min(min,clearance)
    }
    peak=Math.max(peak,triangles)
  }
  const state=()=>scene.children.map(m=>m.instanceMatrix.array.slice(0,16*m.count))
  for (const t of [15.17,44.968,54.5,67.98,72.8,73.57,74.73,111.928,156.492,171.319]){
    pose(t)
    const at=state()
    pose(t+10)
    pose(t)
    assert.deepEqual(state(),at)
  }
  function sweep(name,motion) {
    const mesh=scene.getObjectByName('Atelier · '+name)
    let prev=0,sum=0
    for (let i=0;i<=144;i++){
      pose(156.492+(170.86-156.492)*i/144,motion,-480)
      const m=mesh.instanceMatrix.array
      assert.ok(mesh.count)
      const angle=Math.atan2(m[1],m[0]), d=angle-prev
      if(i) sum+=Math.atan2(Math.sin(d),Math.cos(d))
      prev=angle
    }
    return sum*180/Math.PI
  }
  const outer=sweep('gallery',1), inner=sweep('mirror',1)
  assert.ok(Math.abs(outer-360)<.001 && Math.abs(inner+180)<.001)
  assert.equal(sweep('gallery',0),0)
  assert.ok(Math.abs(sweep('gallery',.32)-115.2)<.001)
  console.log({lite,minimumMetres:min,peakTriangles:peak,outer,inner})
  hall.dispose()
  assert.equal(scene.children.length,0)
}
globalThis.fetch=original
