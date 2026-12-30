// Exécuter depuis la racine du jeu. Option : préfixe d'un export de travail.
import {readFileSync as file} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {poseRig}=await import(resolve('rig.js'))
const [bank,bytes]=['json','bin'].map(e=>file((process.argv[2]||'tracks/boss1/city')+'.'+e))
const models=JSON.parse(bank)
function point(mat,id,x=0,y=0,z=0){
  return [0,4,8].map(row=>{let k=id*12+row;return mat[k]*x+mat[k+1]*y+mat[k+2]*z+mat[k+3]})
}
function distance(a,b){return Math.hypot(...a.map((v,i)=>v-b[i]))}
for(const [name,m] of Object.entries(models)) {
 if(!name.startsWith('viaduct'))continue
 const {rigs}=models[m.source??name]
 const car=rigs.findIndex(r=>r.name.startsWith('Métro'))
 const dims=car<0?[]:[-.31,.35,.15,.69]
 const gauges={name,poses:25,maxCableSeam:0,zExtent:0,hammer:[],rail:[]}
 const pointCloud=Array.from({length:m.count},(_,j)=>{
   const i=m.start+j*12
   return [bytes[i+10],...[i,i+2,i+4].map(o=>bytes.readInt16LE(o)/1000)]
 })
 for(let f=0;f<=24;f++){
  // Each articulation has only one active driving channel. Sweep all 25 samples
  // with the independent channels offset so both hands never strike in unison.
  const mat=poseRig(rigs,{shuttlePhase:f/24,trainPhase:f/24,harpPhase:f/24,malletA:f/24,malletB:1-f/24})
  for(const [id,r] of rigs.entries()){
   if(r.name.startsWith('Balancier')){
    const plate=rigs.findIndex(v=>v.name.startsWith('Peau 0')&&v.channel===r.channel)
    const head=point(mat,id,0,-2.5,-.4),p=point(mat,plate,0,0,-.13)
    const phase=r.channel==='malletA'?f:24-f
    const n=point(mat,plate,0,0,1)
    const d=distance(n,p)
    // Signed separation on the local striking normal. Tangential sliding of
    // the foot is possible within the 460 mm radius central fret.
    const gap=head.reduce((sum,h,k)=>sum+(h-p[k])*(n[k]-p[k])/d,0)
    if(phase===0)assert(gap>1)
    if(phase===7)assert(gap>1.8)
    if(phase===21)assert(Math.abs(gap)<.0001)
    if(phase>21)assert(Math.abs(gap)<.003)
    if([0,7,21,24].includes(phase))gauges.hammer.push({axis:r.channel,phase,gap})
   }
   if(r.name.startsWith('Harpe • brin')&&id%4===2){
     const d=distance(point(mat,id),point(mat,id+2))/2
     gauges.maxCableSeam=Math.max(gauges.maxCableSeam,distance(point(mat,id,0,0,d),point(mat,id+2,0,0,d)))
   }
  }
  const xyz=pointCloud.map(args=>point(mat,...args))
  // Conservative triangle bounding boxes. The rail clearance is evaluated
  // in the fixed bed's coordinate system at full train length along its stroke.
  let overhead=Infinity
  let cx=0,cy=0,cz=0,co=1,si=0
  if(car>=0){
    const j=rigs[car].parent*12
    cx=mat[j+3];cy=mat[j+7];cz=mat[j+11];co=mat[j];si=mat[j+4]
  }
  for(let o=m.start+12*m.count,end=o+2*m.length;o<end;o+=6){
    const ia=bytes.readUInt16LE(o),ib=bytes.readUInt16LE(o+2),ic=bytes.readUInt16LE(o+4)
    const [x,y,z]=xyz[ia],[u,v,w]=xyz[ib],[a,b,c]=xyz[ic]
    const zm=Math.min(z,w,c),zM=Math.max(z,w,c)
    gauges.zExtent=Math.max(gauges.zExtent,-zm,zM)
    if(Math.min(x,u,a)<2.6 && Math.max(x,u,a)>-2.6 && Math.max(y,v,b)>-1.95){
      // Reject broad triangles only if their XY projection really enters the box.
      let poly=[[x,y],[u,v],[a,b]]
      for(const sign of [-1,1]){
        const out=[]
        for(let q=0;q<poly.length;++q){
          const [sx,sy]=poly[q],[ex,ey]=poly[(q+1)%poly.length]
          const isInside=sx*sign<=2.6
          if(isInside)out.push([sx,sy])
          if(isInside!==(ex*sign<=2.6))out.push([2.6*sign,sy+(ey-sy)*(2.6*sign-sx)/(ex-sx)])
        }
        poly=out
      }
      assert(poly.every(p=>p[1]>=3)||poly.every(p=>p[1]<=-1.95),name+' • gabarit de la caméra')
    }
    if(car<0)continue
    const dy=(x,y)=>(y-cy)*co-(x-cx)*si
    const ys=[dy(x,y),dy(u,v),dy(a,b)]
    const id=pointCloud[ia][0]
    if(id===car){
      assert(zm-cz>=dims[0]&&zM-cz<=dims[1])
      assert(Math.min(...ys)>=dims[2]&&Math.max(...ys)<=dims[3])
    }
    if(zm>cz+.36 || zM<cz-.36 || id!==0)continue
    overhead=Math.min(overhead,Math.max(-Math.max(...ys),Math.min(...ys)-dims[3]))
  }
  if(car>=0){
    assert(overhead>.60, name+' • interférence avec voie')
    if(!f)gauges.rail.push({axis:rigs[car].channel,stroke:32,clearance:overhead})
  }
 }
 assert(gauges.zExtent<=14.251)
 assert(gauges.maxCableSeam<.0001)
 console.log(JSON.stringify(gauges))
}
