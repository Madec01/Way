// The forged contact studs follow the linear rails in drape90-art.py.
// Coordinates precede placement, reflection and quarter-turns.
export const curtainGrip=open=>[.6+3.3*open,0,.39];
export const frameGrip=open=>[1.52+2.6*open,0,.52];

import {poseRig} from './rig.js';

// Vertices at the lip of the fourth bundle in each sector. These vertices
// exist on both LODs in joint 12 local space. See drape90.test.js.
const pins=[
  [-3.162,-.376,.371],
  [-3.164,-.392,.397],
  [-3.156,-.324,.413],
  [-3.155,-.312,.337],
];
export function stromaGrip(model,channels,side){
  const [x,y,z]=pins[side];
  const m=poseRig(model.rigs,channels,model.matrix);
  const component=j=>m[j]*x+m[j+1]*y+m[j+2]*z+m[j+3];
  return [component(144),component(148),component(152)];
}
