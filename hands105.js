// Les Voix de la caldeira — the ledges and skeleton share the same local datum.
// Blender positions are in metres, Y up. Compute both arms in stage space
// before applying the actor's bank/yaw. Nothing depends on the active camera.
import {Vector3, Quaternion, MathUtils} from './three.js';
const ramp=MathUtils.smoothstep;
const point=new Vector3(), elbow=new Vector3(), axis=new Vector3(), pole=new Vector3();
const parent=new Quaternion(), spin=new Quaternion(), wrist=new Vector3(), local=new Vector3();
const first=new Vector3(),second=new Vector3(),normal=new Vector3();
const armRig=new WeakMap();

function setup(b,side){
  const upper=b['upper'+side], fore=b['fore'+side], palm=b['palm'+side];
  const a=fore.position.clone(),c=palm.position.clone();
  const digits=Array.from({length:5},(_,i)=>[0,1,2].map(j=>b['phalanx'+side+'.'+i+'.'+j]));
  return {upper,fore,palm,rock:b['ledge'+side],digits,a,c,A:a.length(),B:c.length(),side};
}

// Identical contact shifts are applied to the wrist sockets and their ledges.
// Cendre releases the slab independently on the last blow.
export function contact(t,i,side,out) {
  let x=0,y=0,z=0;
  if(i===0){
    y=-.34*ramp(t,32.57,32.71)-.22*ramp(t,162.02,162.14);
    z=.14*ramp(t,32.71,33.2);
  } else if(i===1){
    const pull=ramp(t,42.85,45.10)+.47*ramp(t,156.63,161.95);
    x=side*pull*.68;
    z=-.43*pull;
    y=-.22*ramp(t,162,162.14);
  } else {
    y=.32*ramp(t,65.08,69.3)-.45*ramp(t,75.72,75.85);
    y+=.047*Math.sin(39*t)*ramp(t,156.63,160.3)*(1-ramp(t,162,162.14));
  }
  return out.set(x,y,z);
}

export function grip(b,i,t,s){
  if(!b.upper1)return; // V104 diagnostics
  if(!armRig.has(b))armRig.set(b,[setup(b,-1),setup(b,1)]);
  const rest=ramp(t,189.13,193.5), tension=ramp(t,151.35,161.8)*(1-ramp(t,162.14,164.1));
  const squeeze=(i===0?ramp(t,26.35,27.5):i===1?ramp(t,42.7,43.46):ramp(t,65,66.1))*(1-rest);
  const letGo=i===2?ramp(t,162.14,162.58):0;
  const gripPower=MathUtils.clamp((squeeze*.67+tension*.24+s.force*.29*Math.exp(-42*s.hit*s.hit))*(1-letGo),0,1);
  for(const rig of armRig.get(b)){
    const {upper,fore,palm,rock,digits,a,c,A,B,side}=rig;
    contact(t,i,side,rock.position);
    wrist.set(side*3.2,2.51,2.76).add(rock.position);
    wrist.y+=.32*(1-squeeze)+letGo*.52;
    wrist.z-=rest*.4+letGo*.56;
    if(i===2)rock.position.y-=4.6*ramp(t,162.14,163.48);
    // Compose only the short parent chain. MatrixWorld belongs to the renderer
    // and may still hold the previous frame or another camera's transforms.
    point.copy(upper.position);parent.identity();
    for(let p=upper.parent;p?.isBone;p=p.parent){
      point.applyQuaternion(p.quaternion).add(p.position);
      parent.premultiply(p.quaternion);
    }
    axis.subVectors(wrist,point);
    const d=Math.max(.001,axis.length());
    axis.divideScalar(d);
    const reach=Math.min(d,A+B-.001);
    const along=(A*A-B*B+reach*reach)/(2*reach);
    pole.set(side*(.91+.26*i),-.65,-.87);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    elbow.copy(point).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,A*A-along*along)));
    first.subVectors(elbow,point);second.subVectors(wrist,elbow);
    spin.setFromUnitVectors(normal.copy(a).normalize(),local.copy(first).normalize());
    upper.quaternion.copy(parent).invert().multiply(spin);
    fore.position.copy(first).applyQuaternion(parent.copy(spin).invert());
    spin.setFromUnitVectors(normal.copy(c).normalize(),local.copy(second).normalize());
    fore.quaternion.copy(parent).multiply(spin);
    palm.quaternion.copy(spin).invert();
    palm.position.copy(second).applyQuaternion(palm.quaternion);
    palm.rotateX(.11*(1-squeeze)-.17*letGo);
    digits.forEach(([base,mid,tip],k)=>{
      const curl=gripPower*(1-.055*k);
      base.rotation.x=.06*curl;
      base.rotation.y=side*(k===0?-.24:.012*(k-2))*(1-gripPower);
      mid.rotation.x=curl*(k===0?.34:.53);
      tip.rotation.x=.41*curl;
    });
  }
}
