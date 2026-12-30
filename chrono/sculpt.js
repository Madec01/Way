import * as T from '../three.js'

// Lathed silhouettes with a movable centre per row. Rings use diameters, bottom first.
export function carve(rows, n = 8) {
  const points = []
  const loop = ([y, w, d = w, x = 0, z = 0]) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i + 0.5) * Math.PI * 2) / n
      return [x + Math.sin(a) * w * 0.5, y, z + Math.cos(a) * d * 0.5]
    })
  let prev = loop([rows[0][0], 0])
  for (const row of [...rows, [rows.at(-1)[0], 0]]) {
    const next = loop(row)
    for (let i = 0; i < n; i++) {
      let j = (i + 1) % n
      points.push(...prev[i], ...prev[j], ...next[i], ...next[i], ...prev[j], ...next[j])
    }
    prev = next
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.computeVertexNormals()
  return g
}
export function relief(coords, depth = 0.1) {
  const s = new T.Shape(coords.map(([x, y]) => new T.Vector2(x, y)))
  return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth * 0.5)
}
export const shapes = {
  box: new T.BoxGeometry(),
  stone: new T.DodecahedronGeometry(0.55),
  gem: new T.OctahedronGeometry(0.5),
  disc: new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(Math.PI / 2),
  tube: new T.CylinderGeometry(0.5, 0.5, 1, 8),
  ring: new T.TorusGeometry(0.46, 0.042, 5, 28),
  thin: new T.TorusGeometry(0.49, 0.013, 4, 36),
  spike: new T.ConeGeometry(0.5, 1, 6),
  plate: carve([
    [-0.5, 0.76],
    [-0.32, 1],
    [0.37, 1],
    [0.5, 0.72],
  ]),
  taper: carve([
    [-0.5, 0.6],
    [0.4, 1],
    [0.5, 0.9],
  ]),
  hood: carve(
    [
      [-0.5, 1, 1, 0, -0.08],
      [-0.1, 0.94, 1],
      [0.2, 0.88, 1.05, 0, 0.06],
      [0.35, 0.76, 1, 0, 0.04],
      [0.46, 0.46, 0.74, 0, -0.07],
      [0.51, 0.18, 0.3, 0, -0.27],
    ],
    10,
  ),
  arc: new T.RingGeometry(0.78, 1, 25, 1, -1.15, 2.4),
  block: carve(
    [
      [-0.5, 1.21],
      [-0.35, 1.4],
      [0.26, 1.414],
      [0.5, 1.22],
    ],
    4,
  ),
  banner: relief([
    [-0.5, 0.5],
    [0.5, 0.5],
    [0.46, -0.25],
    [0, -0.5],
    [-0.45, -0.25],
  ]),
}
const lit = new T.MeshLambertMaterial({ flatShading: true, side: T.DoubleSide })
const unlit = new T.MeshBasicMaterial({ side: T.DoubleSide })
const shadow = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.23,
  depthWrite: false,
  side: T.DoubleSide,
})
const color = new T.Color(),
  euler = new T.Euler(),
  quat = new T.Quaternion(),
  vec = new T.Vector3(),
  scale = new T.Vector3(),
  local = new T.Matrix4()

// Immediate-mode matrix stack. Instance slots and transforms are reused every frame.
export class Batch {
  constructor(scene) {
    this.scene = scene
    this.buckets = {}
    this.stack = Array.from({ length: 24 }, () => new T.Matrix4())
    this.i = 0
  }
  reset() {
    for (const k in this.buckets) this.buckets[k].count = 0
  }
  push(x = 0, y = 0, z = 0, rz = 0, ry = 0, rx = 0, s = 1) {
    const prev = this.stack[this.i++]
    this.stack[this.i]
      .compose(vec.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz, 'ZYX')), scale.setScalar(s))
      .premultiply(prev)
  }
  pop() {
    this.i--
  }
  draw(key, c, x, y, z, w = 1, h = w, d = w, rz = 0, ry = 0, rx = 0, shine = 0) {
    if(this.echo){
      if(!shine && !['hood','plate','taper','tube','banner'].includes(key))return
      shine=2
      c=0x65dfff
    }
    const id = key + shine
    let m = this.buckets[id]
    if (!m) {
      const cap = key === 'box' ? 640 : key === 'stone' ? 384 : 256
      m = this.buckets[id] = new T.InstancedMesh(shapes[key], shine === 2 ? shadow : shine ? unlit : lit, cap)
      m.frustumCulled = false
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      m.count = 0
      this.scene.add(m)
    }
    if (m.count === m.instanceMatrix.count) return
    local
      .compose(vec.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz, 'ZYX')), scale.set(w, h, d))
      .premultiply(this.stack[this.i])
    m.setMatrixAt(m.count, local)
    m.setColorAt(m.count++, color.set(c))
  }
  flush() {
    for (const k in this.buckets) {
      const m = this.buckets[k]
      if ((m.visible = m.count > 0)) {
        for (const a of [m.instanceMatrix, m.instanceColor]) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, m.count * a.itemSize)
          a.needsUpdate = true
        }
      }
    }
  }
}
