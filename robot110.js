// Coordinates in support space, +Z downstage. Pose is a pure sample of master time.
import * as T from './three.js'
const V=(...a)=>new T.Vector3(...a), Y=V(0,1,0), down=V(0,-1,0)
const {sin,cos,PI,abs,max,min}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const path='./tracks/roboticdancebattle/'
let assets
async function load(){
 const [raw,clips]=await Promise.all([fetch(path+'models.bin').then(r=>r.arrayBuffer()),fetch(path+'motion.json').then(r=>r.json())])
 const data=new DataView(raw), shapes=[{},{},{}]
 for(let p=0;p<raw.byteLength;){
  const i=data.getUint8(p++), name=new TextDecoder().decode(new Uint8Array(raw,p,12)).replace(/\0/g,'')
  p+=12
  const n=data.getUint16(p,true),pos=[],color=[]
  p+=2
  for(let j=0;j<n;j++,p+=9){
   for(let d=0;d<3;d++) pos.push(data.getInt16(p+2*d,true)/10000)
   for(let d=6;d<9;d++) color.push((data.getUint8(p+d)/255)**2.2)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.computeVertexNormals()
  shapes[i][name]=geo
 }
 return {shapes,clips}
}
export const dances=[
 // robot, in, out, capture, first, last, yaw
 [0,45.46,48.15,3,670,914,1.14],
 [0,48.5,52.18,4,344,608,1.63],
 [0,60.12,64.9,4,648,960,1.05],
 [0,126.86,130.05,8,508,976,.78],
 [1,130.12,134.65,5,392,1168,-1.89],
 [1,134.65,137.493,10,422,750,1.18]
]
// Source frames at 120 Hz. Contact pads, with a 10-frame ease on approach and release.
export const planted={
 3:{12:[[720,776]]},
 4:{12:[[360,380],[454,475],[501,518],[951,960]],33:[[419,440],[499,539],[783,816]],24:[[818,904]],45:[[563,600],[732,760]]},
 5:{24:[[449,1148]],45:[[449,1148]]},
 8:{12:[[884,907]],33:[[512,550],[583,612],[878,907]],24:[[614,657],[778,816],[879,937]],45:[[678,750],[841,915]]},
 10:{12:[[670,710]],33:[[669,711]]}
}
function sample(clips,i,t){
 for(const [who,start,end,id,a,b,angle] of dances){
  if(who!==i||t<start||t>end)continue
  const [offset,rows]=clips[id], u=(t-start)/(end-start), f=(a+(b-a)*u-offset)/4
  const j=Math.floor(f),p=rows[j],q=rows[j+1]||p,mid=rows[Math.floor(rows.length/2)]
  const frame=a+(b-a)*u
  const get=k=>p[k]+(q[k]-p[k])*(f-j)
  const gain=i?.001:.00106
  const point=k=>{
   const v=V(get(k)-mid[0],get(k+1),get(k+2)-mid[2]).multiplyScalar(gain).applyAxisAngle(Y,angle)
   // Limit travel during sustained inversion. The heavy robot can bear on both clamps.
   const stand=id===5?smooth(min(frame-416,1172-frame)/34):0
   if(stand){v.x*=1-.66*stand;v.z*=1-.82*stand}
   return v
  }
  function pin(k,v){
   for(const [first,last] of planted[id][k]||[]){
    const amount=smooth(1+min(frame-first,last-frame)/10)
    if(!amount)continue
    const row=rows[Math.round(((first+last)/2-offset)/4)]
    const target=V(row[k]-mid[0],0,row[k+2]-mid[2]).multiplyScalar(gain).applyAxisAngle(Y,angle)
    if(id===5)target.set(k===24?.466:-.466,0,.03)
    target.y=k===24||k===45?.0675:.09
    v.lerp(target,amount)
   }
  }
  const axis=k=>V(get(k),get(k+1),get(k+2)).applyAxisAngle(Y,angle)
  const up=axis(3).sub(axis(0)).normalize(), right=axis(39).sub(axis(18)).normalize()
  const z=right.clone().cross(up).normalize()
  const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(z),up,z))
  return {point,rot,pin,w:smooth(min(t-start,end-t)/.24),id}
 }
}
function solve(a,b,base,target,pole,len){
 const axis=target.clone().sub(base),d=axis.length()
 axis.normalize()
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const hinge=base.clone().lerp(target,.5).addScaledVector(pole,Math.sqrt(max(.0004,len*len-d*d*.25)))
 for(const [obj,p,q] of [[a,base,hinge],[b,hinge,target]]){
  obj.position.copy(p)
  obj.userData.rod.scale.y=p.distanceTo(q)
  obj.quaternion.setFromUnitVectors(down,q.clone().sub(p).normalize())
 }
}
// A single joint per vertex preserves hard edges. Upload one matrix palette per
// character. Only visor and core bypass the stage lighting.
function batch(body,m,shell,glow){
 const nodes=Object.values(m), matrices=Array.from({length:32},()=>new T.Matrix4())
 const invisible=new T.Matrix4().makeScale(0,0,0)
 for(const material of [shell,glow]){
  const vertices=[],colors=[],normals=[],parts=[]
  nodes.forEach((node,j)=>{
   if(node.material!==material)return
   const {position,normal,color}=node.geometry.attributes
   vertices.push(...position.array)
   normals.push(...normal.array)
   colors.push(...color.array)
   for(let k=0;k<position.count;k++)parts.push(j)
   node.visible=false
  })
  const geometry=new T.BufferGeometry()
  for(const [name,array,size] of [['position',vertices,3],['normal',normals,3],['color',colors,3],['pivotId',parts,1]]){
   geometry.setAttribute(name,new T.Float32BufferAttribute(array,size))
  }
  material.onBeforeCompile=shader=>{
   shader.uniforms.pivots={value:matrices}
   shader.vertexShader='uniform mat4 pivots[32]; attribute float pivotId;\n'+shader.vertexShader
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=mat3(pivots[int(pivotId)])*normal;')
    .replace('#include <begin_vertex>', 'vec3 transformed=(pivots[int(pivotId)]*vec4(position,1.)).xyz;')
  }
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  body.add(mesh)
 }
 return ()=>{
  for(let j=0;j<nodes.length;j++){
   const node=nodes[j]
   node.updateMatrix()
   if(node.userData.off)matrices[j].copy(invisible)
   else if(node.parent===body)matrices[j].copy(node.matrix)
   else matrices[j].multiplyMatrices(node.parent.matrix,node.matrix)
  }
 }
}
export async function createRobot(i,lite){
 const {shapes,clips}=await (assets??=load())
 const group=new T.Group(), body=new T.Group(), m={}
 const big=i===1, watch=i===2, scale=[1,1.23,1.22][i]
 group.add(body)
 body.scale.setScalar(scale)
 const shell=new T.MeshPhongMaterial({vertexColors:true,specular:0x565052,shininess:27,emissive:0x11151c})
 const glow=new T.MeshBasicMaterial({vertexColors:true})
 for(const [name,geo] of Object.entries(shapes[i])){
  const o=m[name]=new T.Mesh(geo,/^(heart|eye)/.test(name)?glow:shell)
  const parent=/^(grip|index)/.test(name)?m['hand'+name.at(-1)]:/^(whip|eye|jaw)/.test(name)?m.head:name==='heart'?m.chest:body
  parent.add(o)
 }
 if(m.whip)m.whip.position.set(-.19,.205,-.054)
 if(m.heart)m.heart.position.set(0,-.037,.231)
 // Separate steel rods slide through the rigid stage castings.
 const tube=new T.CylinderGeometry(.032,.032,1,7)
 tube.translate(0,-.5,0)
 tube.setAttribute('color',new T.Float32BufferAttribute(Array.from(
  {length:tube.attributes.position.count},()=>[.23,.31,.39]).flat(),3))
 for(const n of ['R','L'])for(const kind of ['arm','piston','thigh','shin']){
  const segment=m[kind+n],rod=m['rod'+kind+n]=new T.Mesh(tube,shell)
  segment.add(rod)
  segment.userData.rod=rod
 }
 const updatePalette=batch(body,m,shell,glow)
 const local=o=>o.position.clone().multiplyScalar(scale)
 function pose(t,s={}){
  const ramp=(a,b)=>smooth((t-a)/(b-a)),win=(a,b,r=.15)=>ramp(a,a+r)*(1-ramp(b-r,b))
  const hit=(a,d=.16)=>smooth(1-abs(t-a)/d)
  const awake=watch?1:big?ramp(73.57,73.85):ramp(2.46,3.54)
  const beat=s.beat??0, phase=beat*PI, kick=s.kick||0
  const stop=win(101,109.96,.24)+win(137.35,139.65)+win(155.7,156.62)
  const dance=(watch?ramp(171.319,171.9):big?ramp(74.73,75.2):ramp(44.968,45.3))*(1-stop)*(1-win(66,74.9))*(1-(big?win(126.48,130.3):win(129.83,137.51)))*(1-win(170.6,172.5,.26))*(1-ramp(183.48,183.9))
  const sig=(!i?win(30.1,44.82):0)+(watch?0:win(156.492,163.9))+win(watch?171.31:172.5,175.2,.045)+win(178.7,183.7)
  const cycle=((beat-.21)%4+4)%4
  const step=sin(phase), bounce=abs(step)
  const shoulder=(!i?hit(15.17)+hit(48.46)+hit(31.52)+hit(34.15):0)+sig*smooth(1-abs(cycle-1.6)/.48)
  const tap=(!i?hit(30.43)+hit(30.73)+hit(32.65)+hit(32.94)+hit(186.94)+hit(187.37)+win(3.51,6.7)*kick+win(13.02,13.47,.05)*abs(sin(t*29)):0)+sig*(smooth(1-cycle/.38)+smooth(1-abs(cycle-.58)/.32))
  const slide=(!i?hit(30.22,.19)*.36+hit(32,.36)*.38+hit(34.67,.43):0)+sig*smooth(1-abs(cycle-2.95)/.9)
  const greet=watch?0:big?win(73.57,74.33):win(72.68,74.24)
  const give=watch?0:win(74.02,74.82)
  // Place both grippers on opposite edges of the washer, in deck space.
  // Cargo offers it first, then keeps his grip until Étincelle has closed his.
  const offer=big?win(184.16,186.39,.76):win(184.63,186.72,.63)
  const pick=big?hit(74.075,.28):0
  const balance=!i?win(65.48,68.8,.37):0
  const bye=watch?0:win(big?111.28:110.8,big?112:111.52)+win(170.59,171.27)
  const disco=(watch?0:win(96.6,110)+win(164,170.86))+win(175,178.7)
  const pop=watch?0:win(54.5,60)*max(kick,s.snareBand||0)
  const wave=watch?0:win(81.25,85.34)+win(116,126.7)+win(163.9,170.6)
  const run=watch?0:win(55.85,60.17)+win(89.34,96.6)+win(112.2,116.25)+win(141.66,148.8)
  const lock=watch?0:win(52.12,55.86)+win(85.32,89.34)+win(149,155)
  const jump=!i?win(44.968,45.55,.29):0
  const hy=[.86,.8,1.08][i], source=sample(clips,i,t)
  const hips=m.hip.position.set(.112*dance*step*(1-sig)-.11*slide-.12*balance,hy-(1-awake)*.116-.31*pick+.29*jump+dance*(.065*bounce-.094-.049*kick),0)
  hips.z+=.08*run*cos(phase)
  const rot=m.chest.rotation
  rot.set((1-awake)*1.12+.66*pick-.18*pop+.22*wave*sin(phase)+.1*dance,-.32*dance*cos(phase)-.26*slide,.29*shoulder-.19*dance*step+.18*balance+.24*wave*sin(phase-.69))
  rot.x+=.105*dance*(s.Bass||0)
  rot.y+=.135*wave*(s.Synth||0)
  const q=m.chest.quaternion
  if(source){
   const low=source.point(0)
   const neck=V(0,.75,0).applyQuaternion(source.rot)
   low.y=max(low.y,.29-neck.y)
   hips.lerp(low,source.w)
   q.slerp(source.rot,source.w)
  }
  m.hip.quaternion.copy(q)
  const chest=m.chest.position.set(0,.42,0).applyQuaternion(q).add(hips)
  const head=m.head.position.set(0,watch?.28:.33,0).applyQuaternion(q).add(chest)
  const look=watch?-.6*(1-dance):big?-.61*win(73.57,75.6):.67*(win(3.7,5.5)+win(13.3,15.1)+win(27.5,30)+win(66,74.94)+win(184.6,186.75))
  m.head.quaternion.copy(q)
  m.head.rotateY(look+.19*dance*sin(phase-.5))
  m.head.rotateX(.26*(1-awake)+.32*balance+.24*pick+.14*kick*dance-.22*greet)
  m.head.rotateZ(.32*greet+.15*tap)
  if(!i)m.head.rotateX(-.36*(1-awake))
  if(m.heart){m.heart.userData.off=t<2.1;m.heart.scale.setScalar(.87+.22*kick)}
  if(m.whip)m.whip.rotation.z=.14*sin(7*t)+.21*step*dance+.32*shoulder
  if(m.jaw)m.jaw.position.set(0,-.157-.093*(win(73.57,74.15,.049)+win(111.46,111.893,.04))*(.44+.56*(s.bassVoiceBand||0)),.19)
  for(const [e,n] of [[-1,'R'],[1,'L']]){
   const eye=m['eye'+n]
   eye.userData.off=t<(big?73.57:watch?0:e>0?2.36:2.79)
   eye.position.set(e*.105+look*.048,0,.278)
   eye.scale.set(1+.36*greet,max(.08,1+.17*balance-awake*(hit(13.52+e*.052)+hit(31.97)+hit(68.7)+hit(170.94)+(e>0?hit(187.9):0))),1)
   const front=e===(big?-1:1)
   const lift=max(0,-e*step)*dance*(1-sig)
   const leg=(hy-.09)/2,foot=m['foot'+n]
   const ankle=foot.position.set(e*(.164+.064*dance*(1-sig))+(e>0?.27*slide:0),.09+.19*lift+.23*jump+(e>0?.27*balance:0)+(watch&&e<0?.08*hit(149.08):0),.16*lift*cos(phase)+(e>0?.18*balance:0))
   ankle.y+=lift*.132*run
   ankle.z+=run*.224*(e*cos(phase)) + lift*.204*run
   const socket=V(e*.136,0,0).applyQuaternion(q).add(hips)
   const knee=V(.19*e,0,1).applyQuaternion(q)
   const shoulderJoint=V(e*(big?.427:.316),e>0?.115*shoulder:0,0).applyQuaternion(q).add(chest)
   const hand=m['hand'+n],p=hand.position
   p.set(e*(big?.51:.413),hy+.01+.31*(1-awake),.24)
   if(!i)p.lerp(V(e*.36,.998,.52),1-ramp(44.84,45.25))

   p.lerp(V(e*(.54+.17*sin(phase)),hy+.48+.295*sin(phase*2+e)-.16*pop,.36),dance)
   p.lerp(V(e*.87,hy+.38+.25*sin(phase+e),.21),wave)
   p.lerp(V(e*.72,hy+(e>0?.99:.12),.2),disco)
   p.lerp(V(e*.49,hy+.29+.36*e*sin(phase),.275+.24*e*sin(phase)),run)
   p.lerp(V(e*(.43+.21*Math.tanh(5*sin(phase))),hy+.51+.31*Math.tanh(5*e*cos(phase)),.33),lock)
   if(!i&&front)p.lerp(V(.64,hy+.58,.32),hit(52.18,.21))
   if(front){
    p.lerp(V(e*.55,hy+.93,.27),greet)
    p.lerp(V(e*.9,1.18/scale,.21),give)
    p.lerp(V(e*.53,.11,.45),pick)
    p.lerp(V(e*.41,hy+.43,.5),sig)
    p.y+=tap*.106+shoulder*.19
    if(offer&&!watch){
     const reach=V(.81*e,1.24,.32).applyAxisAngle(Y,big?.39:-.36)
     p.lerp(reach.multiplyScalar(1/scale),offer)
    }
   }else p.lerp(V(e*.56+.15*sin(t*19),hy+.91,.29),bye)
   const elbow=V(e*.56,-.63,-.69)
   foot.rotation.set(0,.12*e,0)
   if(source){
    const {w,point,id}=source,k=e<0?6:27
    const to=point(k+6),palm=point(k+18)
    to.y=max(.09,to.y-.034)
    palm.y=max(.0675,palm.y-(id===5?.347:.067))
    source.pin(k+6,to)
    source.pin(k+18,palm)
    ankle.lerp(to,w)
    p.lerp(palm,w)
    knee.lerp(point(k+3).sub(point(k)).normalize(),w)
    elbow.lerp(point(k+15).sub(point(k+12)).normalize(),w)
    foot.rotation.y+=w*Math.atan2(point(k+9).x-to.x,point(k+9).z-to.z)
   }
   solve(m['thigh'+n],m['shin'+n],socket,ankle,knee,leg)
   solve(m['arm'+n],m['piston'+n],shoulderJoint,p,elbow,.31)
   hand.rotation.set(front?.87*tap:0,0,e*(front?-.31*greet:.41*bye))
   if(front&&!watch)hand.rotation.z-=e*offer*1.22
   for(const g of ['index','grip']){
    const digit=m[g+n]
    digit.position.set(g==='index'?.046:-.046,.044,0)
    digit.rotation.x=g==='index'&&front?1.26*tap:.47*(1-greet-bye)+.28*dance*(s.hatBand||0)
   }
  }
  updatePalette()
 }
 return {group,pose,hand:e=>local(e<0?m.handR:m.handL),head:()=>local(m.head),joints:m}
}
