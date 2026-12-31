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

// One arm comes off its ledge during a guitar phrase. The opposite arm
// carries the weight. Restore both sockets before the next major impact.
const salutes=[
  [[33.22,37.53,1],[39.24,41.65,1],[76.4,83.8,1],[108.86,117.7,1],[119.08,127.5,1],[129.03,137,-1],[153,156.3,1],[166.76,171.96,1],[175.4,188.91,1]],
  [[48.21,54.95,-1],[77.28,85.6,-1],[110.21,118,-1],[124,136.43,-1],[152.62,156.53,-1],[164.16,171.5,-1],[174.14,188.94,-1]],
  [[67.69,73.43,-1],[78.16,84.6,1],[109.56,116.3,1],[121.5,134.7,1],[153.5,156.47,1],[165.2,172,1],[176.84,188.65,1]]
];
export function salute(i,t,side){
  for(const [a,b,hand] of salutes[i])if(side===hand&&t>a&&t<b)
    return ramp(t,a,a+.58)*(1-ramp(t,b-.62,b));
  return 0;
}
export function grip(b,i,t,s,beat=0){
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
    const lift=salute(i,t,side);
    const sign=ramp(lift,.08,.82);
    wrist.x+=(side*(4.15+.23*Math.sin(t*2.7+i))-wrist.x)*lift;
    wrist.y+=(8.33+.27*beat+.12*s.guitar-wrist.y)*lift;
    wrist.z+=(1.68+.21*Math.sin(t*3.1+i)-wrist.z)*lift+Math.sin(Math.PI*lift)*.52;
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
    palm.rotateY(-side*.28*lift);
    palm.rotateZ(-side*.13*lift);
    palm.rotateX((.11*(1-squeeze)-.17*letGo)*(1-lift)-1.57*lift);
    palm.scale.setScalar(1+.14*lift);
    digits.forEach(([base,mid,tip],k)=>{
      base.rotation.order=sign>0&&k===0?"YXZ":"XYZ";
      const curl=gripPower*(1-.055*k);
      base.rotation.x=.06*curl;
      base.rotation.y=side*(k===0?-.24:.012*(k-2))*(1-gripPower);
      mid.rotation.x=curl*(k===0?.34:.53);
      tip.rotation.x=.41*curl;
      // The sculpted fingers already curve over the rock at rest.
      // Straighten the two horns, close the middle pair and cross the thumb.
      if(sign>0){

        const horn=k===1||k===4, thumb=k===0;
        const bend=(v,goal)=>v+sign*(goal-v);
        base.rotation.x=bend(base.rotation.x,horn?-.28:thumb?.87:1.04);
        mid.rotation.x=bend(mid.rotation.x,horn?-.15:thumb?-.12:1.42);
        tip.rotation.x=bend(tip.rotation.x,horn?-.1:thumb?-.59:.65);
        base.rotation.y=bend(base.rotation.y,side*(thumb?2.16:k===1?-.36:k===4?.23:-.12));
      }
    });
  }
}
