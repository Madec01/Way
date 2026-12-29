// Native source and reproducible exporter: art/kitsune.py + art/kitsune.blend.
// The packet shares bind poses, weights and sampled keys with Blender.
import * as T from './three.js';

const response = await fetch(new URL('./kitsune.json', import.meta.url));
if (!response.ok) throw Error('Kitsune – ' + response.status);
const model = await response.json();

function geometry() {
  const g = new T.BufferGeometry();
  const p = [],
    color = [],
    joint = [],
    weight = [],
    index = [];
  model.faces.forEach((faces, material) => {
    const map = new Map();
    const c = new T.Color('#' + model.colors[material]);
    for (const i of faces) {
      if (!map.has(i)) {
        map.set(i, p.length / 3);
        const j = 3 * i;
        p.push(model.xyz[j] / 10000, model.xyz[j + 1] / 10000, model.xyz[j + 2] / 10000);
        color.push(c.r, c.g, c.b);
        const a = model.skin[2 * i],
          b = model.skin[2 * i + 1];
        joint.push(a, b, 0, 0);
        if (a === b) weight.push(1, 0, 0, 0);
        else weight.push(0.5, 0.5, 0, 0);
      }
      index.push(map.get(i));
    }
  });
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joint, 4));
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const clips = { jump: 'Bond', slide: 'Glissade', left: 'Gauche', right: 'Droite', shoot: 'Tir' };
const { smoothstep, lerp } = T.MathUtils;

function sample(track, u, output) {
  const x = u * (track.length - 1);
  const f = Math.min(track.length - 2, Math.floor(x));
  const a = track[f],
    b = track[f + 1],
    t = x - f;
  for (let j = 0; j < 3; j++) output[j] = lerp(a[j], b[j], t);
  // Consecutive keys lie in the same quaternion hemisphere (see exporter).
  for (let j = 3; j < a.length; j += 4) {
    const i = (j - 3) / 4;
    output[i + 3]
      .set(lerp(a[j], b[j], t), lerp(a[j + 1], b[j + 1], t), lerp(a[j + 2], b[j + 2], t), lerp(a[j + 3], b[j + 3], t))
      .normalize();
  }
}

export function runner(scene) {
  const root = new T.Group();
  scene.add(root);
  const material = new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, specular: 0x191526 });
  const body = new T.SkinnedMesh(geometry(), material);
  body.frustumCulled = false;
  const joints = model.bones.map((name, i) => {
    const bone = new T.Bone();
    bone.name = name;
    bone.position.fromArray(model.offsets[i]);
    return bone;
  });
  for (const [i, b] of joints.entries()) (joints[model.parents[i]] || body).add(b);
  body.bind(new T.Skeleton(joints));
  root.add(body);
  const scratch = () => [0, 0, 0, ...joints.map(() => new T.Quaternion())];
  const loop = scratch(),
    move = scratch();
  function pose(time, action, age = 0, duration = 0.45, menu = false, roadTime = time, lane = 1) {
    // Distance phase locks the planted foot to a scrolling ground at any FPS.
    const phase = T.MathUtils.euclideanModulo((roadTime * 6) / 3.6, 1);
    sample(model.clips.Sprint, phase, loop);
    const track = model.clips[clips[action]];
    const span = action === 'shoot' ? 0.3 : action === 'left' || action === 'right' ? 0.264 : duration;
    const u = Math.min(1, Math.max(0, age / span));
    const blend = track && u < 1 ? smoothstep(u, 0, 0.125) * (1 - smoothstep(u, 0.925, 1)) : 0;
    if (blend) sample(track, u, move);
    const upperOnly = action === 'shoot';
    const hips = joints[0];
    hips.position.fromArray(model.offsets[0]);
    const factor = upperOnly ? 0 : blend;
    hips.position.x += lerp(loop[0], move[0], factor);
    hips.position.y += lerp(loop[1], move[1], factor);
    root.userData.height = hips.position.y;
    for (let i = 0; i < joints.length; i++) {
      const joint = joints[i];
      joint.quaternion.copy(loop[3 + i]);
      if (blend && (!upperOnly || !/^(hips|leg|shin|tabi)/.test(joint.name))) {
        joint.quaternion.slerp(move[3 + i], blend);
      }
    }
  }
  return { root, pose };
}
