import {createVault} from './vault123.js';
import {mantle} from './mantle123.js';
import * as T from './three.js';
import {spectra} from './spectra.js';
import {createScore} from './score100.js';
import {route,band,smooth} from './flight119.js';
import {landscape,v} from './horizon119.js';
import {myth} from './myth119.js';
import {createPhoenix} from './phoenix119.js';
import {createStrata} from './strata119.js';

export async function makeWorld(film,lite,query=new URLSearchParams()){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.08,230);
  const [data,bird,rocks,land]=await Promise.all([
    fetch('tracks/myboy/sync.json').then(r=>r.json()),createPhoenix(lite),createStrata(lite),landscape(scene,lite)
  ]);
  const web=new T.WebGLRenderer({canvas:film,antialias:false,powerPreference:'high-performance'});
  const score=createScore(data),optics=spectra(web,true,lite);
  rocks.bindStone?.(land.basalt);
  const [lining,vault]=await Promise.all([mantle(scene,lite,land.basalt),createVault(scene,lite)]);
  const story=myth(scene,camera,land,bird,rocks,lite);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const hemi=new T.HemisphereLight(0xffddd8,0xf87555,1.35);
  const key=new T.DirectionalLight(0xffe6d3,1.92);
  const edge=new T.DirectionalLight(0xc092ff,1.16);
  key.position.set(-5,9,7);edge.position.set(6,5,-7);
  scene.add(hemi,key,edge);
  const raw=query.has('noFire');
  const source=v();
  function paint(t,mode,gain,aspect,turn=0,rift,duo){
    const s=score(t);s.rift=rift;
    const fixed=reduced?.matches||mode==='off';
    const motion=fixed?0:mode==='soft'?.34:1;
    const [x,y,z,heading,tilt]=route(t);
    const pitch=tilt*(fixed?0:.45+.55*motion)*Math.PI/180;
    // Reduced motion follows the translation past the wing, looking
    // downstream instead of turning to face the prison a second time.
    const calmBearing=heading*(1-smooth(77,83,t))+(heading+360)*smooth(90,95,t);
    const yaw=(motion<.5?calmBearing:heading)*Math.PI/180;
    camera.userData.width=film.width;
    camera.position.set(x,y,z);
    camera.fov=61+(duo?.depth??0)*8+Math.max(0,1-aspect)*31+motion*(s.pressure*4+5*band(161,164,166,170,t));
    camera.aspect=aspect;
    camera.updateProjectionMatrix();
    camera.rotation.set(pitch+(duo?.lift??0)*.115,-yaw,(mode==='immersive'||(duo&&mode==='soft'))&&!fixed?turn:0,'YXZ');
    camera.updateMatrixWorld(true);
    film.style.filter=gain===1?'none':'brightness('+(0.5+0.5*gain)+')';
    const sun=land.update(t,s,camera,motion,raw?0:gain);
    lining(t,s,motion,raw?0:gain,land.haze);
    vault(t,s,camera,motion,raw?0:gain);
    const focal=story(t,s,motion,raw?0:gain,aspect);
    source.copy(focal);
    if((t>43&&t<61)||t>164)source.copy(sun).multiplyScalar(110).add(camera.position);
    key.intensity=1.86+gain*.47*s.lead;
    edge.intensity=1.22+gain*(s.guitar+s.back+(rift?.light??0));
    optics.begin(t,s,fixed?'off':mode,raw?0:gain);
    if(raw)web.render(scene,camera);
    else optics.render(scene,camera,source,gain*(.26+.26*s.fine+.46*band(145.45,146,149,151,t)));
    return s;
  }
  let released=false;
  function releaseBuffers(){
    if(released)return;
    released=true;
    optics.dispose();bird.dispose();rocks.dispose();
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
    scene.clear();web.dispose();
  }
  return {web,scene,camera,score,paint,releaseBuffers};
}

// The game owns playback. Only draw the background here, at the same
// absolute timestamp as the orbs, including practice and short excerpts.
export async function backdrop(lite) {
  const film = document.getElementById('calderaScene');
  const workers=navigator.serviceWorker;
  if(workers && !workers.controller){
    // A cold deep link starts loading before the app shell takes control.
    // Reuse HTTP responses through the verified worker on first activation.
    workers.addEventListener('controllerchange',()=>{
      warmPhoenix(lite,true).then(()=>{film.dataset.warmed='yes'}).catch(console.warn);
    },{once:true});
  }
  const { web, paint, releaseBuffers } = await makeWorld(film, lite);
  let last=-Infinity;
  function draw(ctx, w, h, t, mode, limited, monitor, turn, rift, duo) {
    const scale = Math.min(1.45, Math.sqrt((lite || limited ? 175000 : 500000) / (w * h)));
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    ctx.clearRect(0, 0, w, h);
    if (film.width !== width || film.height !== height) web.setSize(width, height, false);
    else if (!monitor && t >= last && t - last < (limited || lite ? 0.031 : 0.015)) return;

    last = t;
    paint(Math.max(0, Math.min(202.56, t)), mode, Number(localStorage.riftGlow100 || 85) / 85, w / h, turn, rift, duo);
    if (monitor) ctx.drawImage(film, 0, 0, w, h);
  };

  draw.dispose=releaseBuffers;
  return draw;
}

export async function warmPhoenix(lite,game=false){
  const suffix=lite?'-lite.bin':'.bin';
  const files=['sync.json','basalt.webp','melt.webp','embers.webp','basin119.bin',
    ...['phoenix123','strata119','mantle123','vault123'].map(name=>name+suffix),
    ...(game?['voices.json','voyage.rift.json']:[]),'music.mp3'];
  for(const name of files){
    const res=await fetch('tracks/myboy/'+name,{cache:'force-cache'});
    if(!res.ok)throw Error('My Boy • '+name);
    await res.blob();
  }
}
