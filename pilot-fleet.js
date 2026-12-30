import * as T from './three.js';

// Local +Z points toward the player. Bake the two halves, the engine bells
// and the inset panels into one hull, one emissive skin and one effects mesh.
function frame() {
  const root = new T.Group();
  const buckets = [[], [], []];
  const colors = [[], [], []];
  const uv = [];
  let side = 1;

  function face(index, tint, ...points) {
    const { r, g, b } = new T.Color(tint);
    for (let i = 1; i < points.length - 1; i++) {
      for (const [x, y, z, s, t] of [points[0], points[i], points[i + 1]]) {
        buckets[index].push(side * x, y, z);
        colors[index].push(r, g, b);
        if (index === 2) uv.push(s, t);
      }
    }
  }
  const plate = (tint, ...points) => face(0, tint, ...points);
  const light = (tint, ...points) => face(1, tint, ...points);
  function mirror(fn) {
    for (side of [-1, 1]) fn();
    side = 1;
  }
  // Polygonal annuli and tapered engine housings, facing the chase camera.
  function collar(x, y, z, r, r2, depth, tint, glowing = false, n = 12) {
    const vertex = (i, radius, h) => {
      const a = (2 * Math.PI * i) / n;
      return [x + radius * Math.cos(a), y + radius * Math.sin(a), z + h];
    };
    for (let i = 0; i < n; i++) {
      const a = vertex(i, r, 0),
        b = vertex(i + 1, r, 0);
      if (r2) face(+glowing, tint, a, b, vertex(i + 1, r2, depth), vertex(i, r2, depth));
      else face(+glowing, tint, a, b, [x, y, z + depth]);
    }
  }
  function halo(x, y, z, radius, tint) {
    face(
      2,
      tint,
      [x - radius, y - radius, z, -1, -1],
      [x + radius, y - radius, z, 1, -1],
      [x + radius, y + radius, z, 1, 1],
      [x - radius, y + radius, z, -1, 1]
    );
  }
  function jet(x, y, z, radius, length, tint) {
    // UVs above 1 select the longitudinal plume. The tips alone stretch.
    for (let i = 0; i < 3; i++) {
      const dx = radius * Math.cos((i * Math.PI) / 3),
        dy = radius * Math.sin((i * Math.PI) / 3);
      face(
        2,
        tint,
        [x - dx, y - dy, z, -1, 2],
        [x + dx, y + dy, z, 1, 2],
        [x + dx * 0.13, y + dy * 0.13, z + length, 1, 3],
        [x - dx * 0.13, y - dy * 0.13, z + length, -1, 3]
      );
    }
  }
  function build() {
    const intensity = { value: 1 },
      thrust = { value: 0 };
    const materials = [
      new T.MeshPhongMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        shininess: 32,
        specular: 0x7584b0,
        emissive: 0x060b16,
      }),
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
      new T.ShaderMaterial({
        uniforms: { intensity, thrust },
        vertexColors: true,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        forceSinglePass: true,
        vertexShader: `
          uniform float thrust;
          varying vec2 coord;
          varying vec3 tint;
          void main(){
            coord = uv;
            tint = color;
            vec3 p = position;
            p.z += max(uv.y-2., 0.) * thrust;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
          }`,
        fragmentShader: `
          varying vec2 coord;
          varying vec3 tint;
          uniform float intensity;
          void main() {
            float a = coord.y > 1.5
              ? (1.-abs(coord.x)) * (3.-coord.y) * .68
              : pow(max(0.,1.-length(coord)), 2.4);
            gl_FragColor = vec4(tint, a * intensity);
            #include <colorspace_fragment>
          }`,
      }),
    ];
    buckets.forEach((positions, i) => {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors[i], 3));
      if (i === 0) geometry.computeVertexNormals();
      if (i === 2) geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const mesh = new T.Mesh(geometry, materials[i]);
      mesh.castShadow = mesh.receiveShadow = i === 0;
      root.add(mesh);
    });
    root.userData.animate = (t, beat = 0, power = 0) => {
      intensity.value = 0.78 + beat * 0.56 + power * 0.44;
      thrust.value = 0.08 * Math.sin(t * 34) + beat * 0.29 + power * 0.58;
    };
    return root;
  }
  return { plate, light, mirror, collar, halo, jet, build };
}

export function ship(color = '#50f7ff') {
  const { plate, light, mirror, collar, halo, jet, build } = frame();
  mirror(() => {
    const nose = [0, 0.025, -1.15],
      chine = [0.19, 0.045, -0.32],
      spine = [0, 0.23, -0.16],
      flank = [0.17, 0.12, 0.17],
      tail = [0, 0.105, 0.62],
      keel = [0, -0.16, 0.33];
    plate(0xf4f8ff, nose, chine, spine);
    plate(0x6877b3, nose, chine, keel);
    plate(0x243264, chine, flank, keel);
    plate(0x172b52, spine, chine, flank);
    plate(0x112545, spine, flank, tail);
    plate(0x7087ba, flank, tail, keel);
    light(color, [0, 0.234, -0.16], [0.029, 0.194, 0.013], tail);
    light(color, [0, 0.024, 0.57], [0.077, 0.018, 0.471], [0, -0.055, 0.49]);
    const tip = [0.825, 0.072, 0.67],
      mount = [0.22, 0.015, -0.52],
      spar = [0.45, 0.055, 0.34],
      wing = [0.38, -0.048, 0.41],
      rail = [0.703, 0.065, 0.37];
    plate(0x7388bf, mount, wing, tip);
    plate(0xecf3ff, mount, rail, spar);
    plate(0xc0cdf2, rail, spar, tip);
    plate(0x465581, spar, wing, tip);
    plate(0x101539, spar, wing, mount);
    light(color, [0.41, 0.054, 0.21], [0.46, 0.06, 0.33], [0.786, 0.076, 0.596]);
    plate(0x212849, rail, tip, [0.797, 0.222, 0.54]);
    light(color, tip, [0.797, 0.222, 0.54], [0.818, 0.113, 0.607]);
    halo(0.816, 0.089, 0.68, 0.095, color);
    const intake = [0.27, 0.04, -0.73],
      crown = [0.279, 0.176, 0.24],
      a = [0.125, 0.055, 0.409],
      b = [0.425, 0.058, 0.41],
      fin = [0.421, 0.439, 0.586];
    plate(0xe4f0ff, intake, crown, a);
    plate(0x8294b7, intake, crown, b);
    plate(0x394775, crown, a, b);
    plate(0x9ca9cf, crown, b, fin);
    plate(0x242d58, [0.31, 0.134, 0.31], b, fin);
    light(color, [0.35, 0.157, 0.427], [0.422, 0.08, 0.428], fin);
    plate(0x14214b, b, [0.38, -0.224, 0.49], [0.15, -0.062, 0.31]);
    collar(0.275, 0.014, 0.28, 0.159, 0.138, 0.21, 0x354265);
    collar(0.275, 0.014, 0.49, 0.138, 0.105, 0.024, 0xacc6e9);
    collar(0.275, 0.014, 0.514, 0.105, 0.098, 0.021, 0x092448);
    collar(0.275, 0.014, 0.535, 0.098, 0.068, 0.011, color, true);
    collar(0.275, 0.014, 0.546, 0.068, 0, 0.03, 0xffffff, true);
    halo(0.275, 0.014, 0.61, 0.315, color);
    jet(0.275, 0.014, 0.56, 0.091, 1.12, color);
  });
  return build();
}

export function drone(boss = false) {
  const { plate, light, mirror, collar, halo, jet, build } = frame();
  const heat = boss ? 0xff1859 : 0xff5922;
  collar(0, 0, -0.44, 0.095, 0.35, 0.47, 0x192039);
  collar(0, 0, 0.03, 0.35, 0.24, 0.14, 0x808297);
  collar(0, 0, 0.17, 0.24, 0.198, 0.04, 0x260d20);
  collar(0, 0, 0.21, 0.198, 0.111, 0.038, heat, true);
  collar(0, 0, 0.248, 0.111, 0, 0.042, 0xfff9ab, true);
  halo(0, 0, 0.313, 0.59, heat);
  mirror(() => {
    const root = [0.18, 0.04, -0.27],
      wing = [0.9, 0.38, -0.18],
      jaw = [0.53, -0.147, 0.18],
      top = [0.285, 0.296, 0.14],
      lip = [0.27, 0.007, 0.253],
      blade = [0.68, -0.427, 0.267];
    plate(0x2d233b, root, wing, jaw);
    plate(0x666480, top, wing, jaw);
    plate(0x172035, top, jaw, lip);
    plate(0xda7449, top, lip, [0, 0.352, 0.03]);
    plate(0x3c3151, lip, jaw, blade);
    plate(0xb34728, wing, jaw, blade);
    light(heat, lip, [0.423, 0.05, 0.207], [0.62, -0.329, 0.27]);
    light(0xffc15d, [0.326, 0.286, 0.15], [0.423, 0.211, 0.15], wing);
    halo(0.422, 0.058, 0.237, 0.18, heat);
    if (boss) {
      const horn = [0.422, 0.701, 0.033],
        aft = [0.773, 0.25, -0.417],
        crown = [0, 0.481, 0.21];
      plate(0x681b45, horn, aft, top);
      plate(0xd99770, horn, top, crown);
      plate(0x2f2045, top, lip, crown);
      light(heat, horn, [0.263, 0.291, 0.187], [0.281, 0.302, 0.187]);
      light(0xffbf57, crown, [0.16, 0.305, 0.258], [0.062, 0.378, 0.235]);
      collar(0.567, 0.14, 0.121, 0.121, 0.098, 0.036, 0xe68e5d);
      collar(0.567, 0.14, 0.157, 0.098, 0, 0.047, heat, true);
      halo(0.567, 0.14, 0.223, 0.223, heat);
      plate(0x4d2142, [0, -0.16, -0.23], jaw, [0.112, -0.681, 0.019]);
      light(heat, [0.35, -0.223, 0.116], [0.112, -0.681, 0.019], [0.209, -0.336, 0.213]);
      jet(0.57, 0.132, 0.14, 0.039, 0.334, heat);
    }
  });
  return build();
}
