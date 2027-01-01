import {spectra,finishMaterials} from './spectra.js';
import {danceStage,danceCamera} from './dance113.js';
import {geology} from './geology105.js';
import {sites} from './route105.js';
import * as T from './three.js';
import { createScore } from './score100.js';
import { createVolcano } from './magma100.js';
import { calderaCue, frameCamera, landscape, smooth } from './caldera100.js';

export async function makeWorld(film, lite, query = new URLSearchParams()) {
  const web = new T.WebGLRenderer({ canvas: film, antialias: !lite, powerPreference: 'high-performance' });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.08, 165);
  scene.background = new T.Color(0x151d34);
  scene.fog = new T.FogExp2(0x29304d, 0.013);
  const basin=new T.Group();
  scene.add(basin);
  const [data, divas, volcano, terrain, rocks] = await Promise.all([
    fetch('tracks/myboy/sync.json').then(r => r.json()),
    query.has('mountainOnly') ? null : import('./singers112.js').then(m => m.createDivas(lite)),
    createVolcano(lite),
    landscape(basin, lite), geology(basin,lite),
  ]);
  // The sky and volcano stay on the horizon as the floor descends.
  scene.add(...basin.children.filter(o=>o.geometry?.type==='SphereGeometry' && o.renderOrder===-3));
  const stage=divas && danceStage(scene,basin,divas.actors);
  const optics=spectra(web,true,lite);
  if(divas)finishMaterials(divas.actors,optics.u,false);
  const summit=new T.Vector3(5,14,-53);
  const score = createScore(data);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  volcano.mountain.position.set(5,-6,-54);
  volcano.mountain.scale.setScalar(1.4);
  scene.add(volcano.mountain);
  const hemi = new T.HemisphereLight(0xb4cdff, 0xfb6454, 1.3);
  const light = (color, x, y, z) => {
    const l = new T.DirectionalLight(color);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  const key = light(0xffd9c3, 5, 8, 7),
    rim = light(0xff9560, 1, 3, -6),
    edge = light(0x87baff, -7, 4, 0);
  const core = new T.PointLight(0xff491b, 46, 22);
  core.position.set(0, 2, 2);
  scene.add(hemi, core);
  if (divas)
    divas.actors.forEach((a, i) => {
      const [x,y,z,angle]=sites[i];
      a.position.set(x,y,z);
      a.rotation.y=angle;
      scene.add(a);
      if(query.has('noHair'))a.traverse(m=>{if(m.material?.userData.hideHair)m.material.userData.hideHair.value=1;});
    });
  const fill=light(0xffdac7,1,1,1);
  const glint = new T.PointLight(0xff9a68, 0, 4);
  scene.add(glint);
  function paint(t, mode, gain, aspect, turn=0) {
    const s = score(t);
    s.fire = !query.has('noFire');
    film.style.filter = gain === 1 ? 'none' : 'brightness(' + (0.5 + 0.5 * gain) + ')';
    frameCamera(camera, Number(query.get('camera') ?? t), aspect, mode);
    // Leave room for the crown and the outer arc of the moving tips.
    const shot=Number(query.get('camera')??t);
    const arc=(a,b,c,d)=>smooth(a,b,shot)*(1-smooth(c,d,shot));
    const close=arc(7,10,22,25)+arc(41,44,55,59)+arc(63,65,71,74)+arc(137,139,152,156);
    const spin=arc(29,31.7,38.7,41)+arc(159,162,165,166);
    if(mode!=='off'){
      camera.zoom=1/(1+.24*close+.39*spin);
      camera.updateProjectionMatrix();
    }else if(camera.zoom!==1){camera.zoom=1;camera.updateProjectionMatrix()}
    danceCamera(camera,shot,aspect,mode);
    camera.rotateZ(turn);
    const cue = calderaCue(t);
    const { blast, front, aurora } = cue;
    const awake = 0.05 + 0.95 * smooth(8, 12, t),
      flare = blast*1.6 + front*.48 + smooth(162.6, 164, t) * (1 - smooth(185, 196, t));
    edge.color.setRGB(.24+.27*aurora, .49-.29*aurora, 1);
    rim.color.setRGB(1,.31+.19*blast,.11+.12*front);
    key.intensity = awake * (2.12 + s.lead * 0.52);
    hemi.intensity = 0.18 + 1.24 * awake + 0.24 * s.strings;
    edge.intensity = 0.28 + .54*spin + 0.95 * awake + 0.41 * s.synth + aurora*.77;
    rim.intensity = (0.3 + 1.1 * awake + 3 * s.pressure + 3 * flare) * gain;
    fill.position.copy(camera.position);
    fill.intensity=awake*(.48+.38*spin);
    core.intensity = gain * (3 + 12 * awake + 42 * s.pressure + 22 * s.bass + 14 * s.kick + 45 * flare);
    scene.fog.density = 0.01 + 0.002 * s.air - .004*blast;
    const tear = smooth(197.64,198.54,t);
    glint.position.set(-7.77+.53*tear, 8.4 - tear * .84, 1.67);
    glint.intensity = 1.12 * Math.sin(Math.PI * tear);
    if(!s.fire){core.intensity=glint.intensity=0;key.intensity=1.5;hemi.intensity=.85;rim.intensity=.3;edge.intensity=.6;}
    terrain(t, s, cue); rocks(t,s);
    volcano.update(t, s);
    if (divas) {
      divas.actors[1].visible = t > 42.7;
      divas.actors[2].visible = t > 63.3;
      divas.actors[1].position.y=1-11*(1-smooth(42.7,45.1,t));
      divas.actors[2].position.y=3-12*(1-smooth(63.3,65.85,t));
      divas.update(Number(query.get('pose')??t), reduced?.matches?'off':mode);
    }
    if(stage){
      const dance=stage(t,s,gain);
      fill.intensity+=dance*.94;
      edge.intensity+=dance*.84;
      rim.intensity+=dance*1.6*gain;
    }
    optics.begin(t,s,reduced?.matches?'off':mode,gain);
    optics.render(scene,camera,summit,.48+.45*s.guitar+.48*flare);
    return s;
  }
  // Three can recreate these GPU buffers from the resident geometry if the
  // same track is selected again. Do not lose the shared canvas context.
  function releaseBuffers() {
    optics.dispose();
    divas?.dispose();
    const resources=new Set();
    scene.traverse(obj=>{
      if(obj.geometry)resources.add(obj.geometry);
      if(obj.isInstancedMesh)resources.add(obj);
      const mat=obj.material;
      if(!mat)return;
      resources.add(mat);
      for(const field of Object.values(mat.uniforms??{}))
        if(field.value?.isTexture)resources.add(field.value);
    });
    for(const entry of resources)entry.dispose();
    web.dispose();
  }
  return { web, scene, camera, score, paint, releaseBuffers };
}

// The game owns playback. Only draw the background here, at the same
// absolute timestamp as the orbs, including practice and short excerpts.
export async function backdrop(lite) {
  const film = document.getElementById('calderaScene');
  const { web, paint, releaseBuffers } = await makeWorld(film, lite);
  let last=-Infinity;
  function draw(ctx, w, h, t, mode, limited, monitor, turn) {
    const scale = Math.min(1.45, Math.sqrt((lite || limited ? 175000 : 500000) / (w * h)));
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    ctx.clearRect(0, 0, w, h);
    if (film.width !== width || film.height !== height) web.setSize(width, height, false);
    else if (!monitor && t >= last && t - last < (limited || lite ? 0.031 : 0.015)) return;

    last = t;
    paint(Math.max(0, Math.min(202.56, t)), mode, Number(localStorage.riftGlow100 || 85) / 85, w / h, turn);
    if (monitor) ctx.drawImage(film, 0, 0, w, h);
  };

  draw.dispose=releaseBuffers;
  return draw;
}
