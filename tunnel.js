import {prompts} from './final-flows.js';
import {barrelWorld,ribbonAngle as stageAngle} from './barrel.js';
import {instruments} from './accents.js';
import { pulseCity } from './boss-pulse.js';
import { ribbonLook, ribbonAngle } from './ribbon.js';
import { chapterAt, itinerary, hues } from './itinerary.js';
import { choreography, worlds } from './worlds.js';
import { prepareWorld, voyage } from './voyage.js';
import { band, palette } from './spectrum.js';
import { geometry, quadPad, rail, target, origin, priorities, incoming, directionAngle, cueState, releaseCue } from './orbs.js';
const canvas = document.getElementById('field'),
  c = canvas.getContext('2d', { alpha: true });
const orbInk = n => (n.resonant && !n.doubleSlice ? colors.pearl : colors[n.kind]);
const colors = { pearl: '#e6fcff', tap: '#23eaff', cut: '#ff3959', hold: '#ffb830', flow: '#b665ff' };
const tau = Math.PI * 2,
  clamp = x => Math.min(1, Math.max(0, x));
const bg = new Image(),
  orb = new Image(),
  textures = {};
bg.src = 'rift.png';
orb.src = 'orb.png';
const prism=new Image();
prism.src='prism116.webp';
const prismRows={tap:0,flow:1,pearl:2,cut:3,hold:4};
let polished=false;
function enamel(t,row,r,strength){
  if(!polished)return;
  c.save();
  c.globalAlpha*=strength;
  const phase=Math.floor(t*13)&15;
  c.drawImage(prism,phase*128,row*128,128,128,-r,-r,r*2,r*2);
  c.restore();
}
// Map consecutive spans of the baked optical field onto the existing centreline.
// Preserve the original stroke beneath it and leave the direction glyph on top.
function filaments(points,r,t,gain){
  if(!polished||!gain)return;
  const phase=(Math.floor(t*19)&15)*128;
  c.save();
  c.globalCompositeOperation='screen';
  for(let i=0;i<40;i+=2){
    const a=points[i],b=points[i+2];
    const d=Math.hypot(b.x-a.x,b.y-a.y);
    if(d<.1)continue;
    const h=r*1.72*(1-.016*i);
    c.save();
    c.translate(a.x,a.y);
    c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    c.globalAlpha=gain*(1-i/40);
    c.drawImage(prism,phase+1+i*3.15,641,6.3,126,0,-h/2,d+.4,h);
    c.restore();
  }
  c.restore();
}
const reflection = document.createElement('canvas');
reflection.width = 96;
reflection.height = 48;
const mirror = reflection.getContext('2d');
let reflectedAt = -Infinity,
  reflective = false;
let prepared = false;
let appearance = { skin: 'classic', trail: 'classic' };
export function equip(style) {
  appearance = style;
}
function trailInk(kind) {
  return (
    { comet: '#ffbd65', aurora: '#69ffe3', plasma: '#ff77ec' }[appearance.trail] ??
    (kind === 'flow' ? '#65ffed' : colors[kind])
  );
}
function ornament(x, y, r, t) {
  if (appearance.skin === 'classic') return;
  c.save();
  c.translate(x, y);
  const solar = appearance.skin === 'solar',
    nova = appearance.skin === 'nova';
  const ink = solar ? '#ffcd76' : nova ? '#ff91ef' : '#8cfff6';
  c.rotate(reduced ? 0 : t * 0.42);
  if (solar) {
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12);
      line(0.74 * r, 0, 0.91 * r, 0, ink, 0.047 * r);
    }
    ring(0, 0, r * 0.64, ink, r * 0.04);
  } else if (nova) {
    for (let i = 0; i < 3; i++) {
      c.rotate(tau / 3);
      c.beginPath();
      c.ellipse(0, 0, 0.89 * r, 0.35 * r, 0, 0, tau);
      c.strokeStyle = ink;
      c.lineWidth = 0.037 * r;
      c.stroke();
    }
  } else {
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6);
      c.beginPath();
      c.moveTo(0.86 * r, 0);
      c.lineTo(0.42 * r, 0.24 * r);
      c.lineTo(0.42 * r, -0.24 * r);
      c.fillStyle = i % 2 ? '#e4faffaa' : '#ae80ffbd';
      c.fill();
    }
  }
  c.restore();
}

let lastSongFrame,
  slowFrames = 0,
  panoramaOnly = false;
// Use actual playback intervals, not offline renders or the time spent paused.
// Keep the lighter scene until the next run to avoid quality oscillations.
export function paceFrame(t) {
  const dt = t - lastSongFrame;
  lastSongFrame = t;
  if (!(dt > 0) || dt > 1.5) return;
  slowFrames = Math.max(0, slowFrames + (dt > 0.17 ? 3 : dt > 0.068 ? 1 : -1));
  if (slowFrames >= 6) panoramaOnly = true;
}

export function prepareGame(resume = false, symphony = false, cosmos = false) {
  lastSongFrame = undefined;
  slowFrames = 0;
  if (!resume) panoramaOnly = false;
  if (!prepared && (cosmos || ((!reduced || immersive()) && document.getElementById('quality').value !== 'lite'))) {
    prepared = true;
    prepareWorld();
  }
  if(cosmos && prepared)
    voyage('attraction2',0,0,0,null,null,{prepare:true,energy:{cosmos:true}});
  if (symphony && prepared && document.getElementById('quality').value !== 'lite') {
    // Upload the articulated city before Web Audio schedules the countdown.
    voyage('boss1', 0, 0, 0, null, null, { prepare: true, energy: { symphony: true } });
  }
}
export const ready = Promise.all([bg.decode(), orb.decode()]).then(() => {
  // Bake small textures once, keeping the white specular detail.
  for (const kind of Object.keys(colors)) {
    const a = document.createElement('canvas');
    a.width = a.height = 384;
    const g = a.getContext('2d');
    g.drawImage(orb, 55, 50, 1130, 1130, 0, 0, 384, 384);
    const pixels = g.getImageData(0, 0, 384, 384),
      data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const [r, b, u] = [data[i], data[i + 1], data[i + 2]];
      if (kind === 'cut') {
        data[i] = u;
        data[i + 1] = r;
        data[i + 2] = 0.23 * b + 0.77 * r;
      }
      if (kind === 'flow') {
        data[i] = 0.65 * u + 0.35 * r;
        data[i + 1] = 0.32 * b + 0.68 * r;
      }
      if (kind === 'pearl') {
        data[i] = 0.8 * b + 0.2 * r;
        data[i + 1] = 0.9 * u + 0.1 * r;
      }
      if (kind === 'hold') {
        data[i] = u;
        data[i + 1] = 0.59 * b + 0.41 * r;
        data[i + 2] = r;
      }
    }
    g.putImageData(pixels, 0, 0);
    textures[kind] = a;
  }
});
let W, H, V, X, Y;
function line(x, y, a, b, color, width) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function ring(x, y, r, color, width = 1, part = 1) {
  c.beginPath();
  c.arc(x, y, r, -tau / 4, tau * (part - 0.25));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function glow(x, y, r, color, power) {
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + '00');
  c.save();
  c.globalAlpha *= power;
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
const durations = { drop: 5, rise: 1.5, halo: 1, silence: 0.7 };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const immersive=()=>document.getElementById('autoMotion')?.value==='immersive';
// Cues live on the song timeline. All envelopes are evaluated at t, including
// when auditioning a passage backwards. No frame counters or tempo fallback.
function music(t, beats, fx) {
  const m = { impact: 0, pulse: 0, bass: 0, kick: 0, snare: 0, intensity: 0, rise: 0, drop: 0, halo: 0, silence: 0 };
  if (beats?.length) {
    let l = 0,
      r = beats.length;
    while (l < r) {
      const mid = (l + r) >>> 1;
      if (beats[mid] <= t) l = mid + 1;
      else r = mid;
    }
    if (l) m.pulse = Math.exp(-9 * (t - beats[l - 1]));
  }
  for (const cue of fx) {
    if (cue.time > t) break;
    const age = t - cue.time,
      strength = clamp(cue.value ?? 1);
    const duration = cue.end > cue.time ? cue.end - cue.time : (durations[cue.type] ?? 1);
    const p = age / duration;
    switch (cue.type) {
      case 'intensity':
        m.intensity = cue.end > cue.time && cue.end < t ? 0 : strength;
        break;
      case 'kick':
        if (age < 0.36) {
          m.kick = strength * (1 - age / 0.36) ** 2;
          m.step = age / 0.36;
        }
        break;
      case 'snare':
        if (age < 0.18) {
          m.snare = strength * (1 - age / 0.18) ** 2;
          m.side = Math.round(cue.time * 10) % 2 ? 1 : -1;
        }
        break;
      case 'bass':
        if (cue.end > t || age < 1)
          m.bass = Math.max(m.bass, strength * Math.exp(-5 * age), cue.end > t ? strength * 0.48 : 0);
        break;
      case 'rise':
        if (p < 1) {
          m.rise = strength * Math.sin(Math.PI * p);
          m.climb = p;
        }
        break;
      case 'drop':
        if (p < 1) {
          m.drop = strength * clamp((1 - p) * 6);
          m.impact = m.drop * Math.exp(-3 * age);
        }
        break;
      case 'halo':
        if (p < 1) m.halo = Math.max(m.halo, strength * clamp((1 - p) * 8));
        break;
      case 'silence':
        if (p < 1) m.silence = Math.max(m.silence, strength);
        break;
    }
  }
  for (const k of ['impact', 'pulse', 'bass', 'kick', 'snare', 'rise', 'drop', 'intensity', 'halo']) m[k] *= 1 - m.silence;
  return m;
}

// Each pair of ribs samples a delayed copy of the same recording. The light
// travels out from the horizon. Its shape stays independent of frame rate.
function resonance(t, spectrum, walls, edge, bright) {
  if (!spectrum || !bright) return;
  for (let i = 0; i < 21; i++) {
    const z = (i / 20) ** 1.65;
    const time = t - z * 0.33;
    const low = band(spectrum, time, 0);
    const mid = band(spectrum, time, 1);
    const high = band(spectrum, time, 2);
    const dx = W * (0.075 + 0.435 * z);
    const base = Y + H * (0.018 + 0.156 * z);
    const height = H * (0.11 + 0.89 * z) * (0.055 + 0.23 * mid + 0.075 * high);
    const thick = V * (0.0025 + 0.012 * z);
    for (const sign of [-1, 1]) {
      const x = X + sign * dx;
      const top = x - sign * height * 0.38;
      c.globalAlpha = bright * (0.08 + 0.32 * mid);
      line(x, base, top, base - height, walls, thick * 3.3);
      c.globalAlpha = bright * (0.15 + 0.72 * mid);
      line(x, base, top, base - height, walls, thick);
      c.globalAlpha = bright * high * 0.92;
      line(top, base - height, top - sign * thick, base - height - thick * 2.7, edge, thick);
      c.globalAlpha = bright * low * 0.54;
      line(x, base, x - sign * height * 0.28, base + height * (0.15 + 0.63 * low), walls, thick * 0.82);
      c.globalAlpha = bright * low * 0.85;
      line(x, base, x + sign * dx * 0.047, base + H * 0.007 * z, '#dbfcff', thick);
    }
  }
}

// One track at a time. These panoramas are generated from the same
// landmark meshes by bake-scenes.cjs, including on WebGL-free devices.
import {compact,profile} from './spectra-quality.js';
let factory, loadingFactory, factoryProfile;
export function closeFactory(){
  factory?.dispose?.();
  factory=loadingFactory=null;
}
export function loadFactory(){
  const lite=compact();
  if(loadingFactory&&profile()!==factoryProfile)closeFactory();
  factoryProfile=profile();
  if(!loadingFactory){
    const pending=import('./factory110.js').then(m=>m.backdrop(lite))
     .then(draw=>{if(loadingFactory===pending)factory=draw;else draw.dispose()})
     .catch(error=>{if(loadingFactory===pending)loadingFactory=null;throw error});
    loadingFactory=pending;
  }
  return loadingFactory;
}
let caldera, loadingCaldera, calderaProfile, calderaGeneration=0;
export function closeCaldera(){
  calderaGeneration++;
  caldera?.dispose?.();
  caldera=loadingCaldera=null;
}
export function loadCaldera(){
  const lite=compact();
  if(loadingCaldera && profile()!==calderaProfile)closeCaldera();
  const generation=calderaGeneration;
  calderaProfile=profile();
  return loadingCaldera ??= import('./myboy-world.js')
    .then(m=>m.backdrop(lite))
    .then(draw=>{
      if(generation===calderaGeneration)caldera=draw;
      else draw.dispose();
    })
    .catch(async err=>{
      console.warn('Caldeira 3D indisponible',err);
      const cover=new Image();
      cover.src='tracks/myboy/cover.webp';
      await cover.decode().catch(()=>{});
      if(generation!==calderaGeneration)return;
      loadingCaldera=null;
      caldera=(ctx,w,h)=>{
        const d=Math.max(w,h);
        ctx.fillStyle='#151d34';ctx.fillRect(0,0,w,h);
        if(cover.naturalWidth)ctx.drawImage(cover,(w-d)/2,(h-d)/2,d,d);
      };
    });
}
let slides = [],
  loadedTrack;
export function preloadScenes(track) {
  if (!Object.hasOwn(worlds, track) || track === loadedTrack) return;
  loadedTrack = track;
  slides = itinerary(track).map((_, i) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = 'tracks/' + track + '/scenes/' + i + '.webp';
    return img;
  });
}
function panorama(track, chapter, width) {
  preloadScenes(track);
  const i = Math.floor(chapter);
  const draw = (slide, opacity) => {
    if (!slide?.naturalWidth) return false;
    c.save();
    const k = Math.max(W / slide.naturalWidth, H / slide.naturalHeight);
    const w = slide.naturalWidth * k,
      h = slide.naturalHeight * k;
    c.globalAlpha = opacity;
    c.drawImage(slide, (W - w) * 0.5, (H - h) * 0.366, w, h);
    c.restore();
    return true;
  };
  if (loadedTrack !== track || !draw(slides[i], 1)) c.drawImage(bg, (W - width) / 2, 0, width, H);
  if (loadedTrack === track && chapter > i) draw(slides[i + 1], chapter - i);
}
// Two low-rate RGB envelopes drive the city without decoding extra audio.
function skyline(lights, t, energy) {
  const upper = { step: .1, rgb: lights[1] };
  const strings = energy.live?.[4] ?? band({ step: .1, rgb: lights[0] }, t, 2);
  const synth = energy.live?.[2] ?? band(upper, t, 0), brass = energy.live?.[3] ?? band(upper, t, 1), choir = energy.live?.[5] ?? band(upper, t, 2);
  const phase = reduced || energy.fixed ? 0 : t * (energy.steady ? .22 : .54);
  const strength = reduced ? .32 : .74;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = strength;
  if (choir > .03) glow(X, Y, W * (.28 + choir * .28), '#89caff', choir * .32);
  if (brass > .03) {
    for (const sign of [-1, 1]) {
      const x = X + sign * W * .31;
      const beam = c.createLinearGradient(x, Y, x, 0);
      beam.addColorStop(0, '#ff884400');
      beam.addColorStop(.24, '#ff904155');
      beam.addColorStop(1, '#ffc26000');
      c.globalAlpha = strength * brass;
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(x, Y);
      c.lineTo(x - V * .085, 0);
      c.lineTo(x + V * .085, 0);
      c.fill();
    }
  }
  for (let i = 0; i < (limited ? 2 : 4); i++) {
    const y = H * (.16 + i * .028);
    const lift = V * (.05 + .10 * synth);
    const height = V * (.012 + .06 * strings);
    const g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#49cfff00');
    g.addColorStop(.32, '#76cfff');
    g.addColorStop(.68, '#f080ef');
    g.addColorStop(1, '#f080ef00');
    c.globalAlpha = strength * (.18 * strings + .07 * synth);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, y);
    const a = y + lift * Math.sin(phase + i * .43), b = y - lift * Math.cos(phase + i * .35);
    c.bezierCurveTo(.28 * W, a, .65 * W, b, W, y);
    c.bezierCurveTo(.65 * W, b - height, .28 * W, a + height, 0, y);
    c.fill();
  }
  c.restore();
}

function portal(t, beats, fx, preview, spectrum, track, energy, notes) {
  reflective = false;
  const m = music(t, beats, fx);
  if(track==="attraction2"&&!m.side)m.side=1;
  m.foreground=energy.cosmos||track==="finalbattle"||energy.symphony?notes:null;
  m.energy = energy;

  const chapter = energy.fixed ? (energy.fixedStage ?? 0) : chapterAt(track, t, beats, fx);
  m.chapter = chapter;
  const [primary, secondary] = Object.hasOwn(worlds, track)
    ? hues(track, chapter).map(
        col =>
          '#' +
          col
            .map(x =>
              Math.round(x * 255)
                .toString(16)
                .padStart(2, '0')
            )
            .join('')
      )
    : palette.boss1;
  let low = band(spectrum, t, 0),
    mid = band(spectrum, t, 1),
    high = band(spectrum, t, 2);
  if (spectrum) {
    m.silence *= 1 - Math.max(low, mid, high);
    m.bass = low;
    if (spectrum.lights) {
      const rhythm = { step: .1, rgb: spectrum.lights[0] };
      m.bass = .36 * low + .64 * band(rhythm, t, 0);
      m.kick = Math.max(m.kick, .76 * band(rhythm, t, 1));
    }
    m.intensity = 0.55 * mid + 0.45 * high;
  }
  if (spectrum?.battle && !energy.live) {
    const f = Math.max(0, t * 20), i = Math.floor(f);
    const [drums,bass,lead,brass,strings,voices] = spectrum.battle.map(row =>
      ((row[i] || 0)*(1-(f-i)) + (row[i+1] || 0)*(f-i))/255);
    m.bass = low = bass;
    mid = .48*strings + .52*lead;
    high = Math.max(voices,brass*.83);
    m.kick = Math.max(m.kick, drums*.85);
    m.halo = Math.max(m.halo, voices*.7);
    m.intensity = (bass+drums+mid+high)*.25;
    m.impact = Math.max(m.impact, brass*.32);
  }
  if (spectrum?.instruments && !energy.live) {
    const f = Math.max(0, t * 20), i = Math.floor(f);
    const [drums, bass, percussion, synth, air] = spectrum.instruments.map(row =>
      ((row[i] || 0) * (1 - (f-i)) + (row[i+1] || 0) * (f-i)) / 255);
    low = m.bass = low * .28 + bass * .72;
    m.kick = Math.max(m.kick * .5, drums * .8);
    m.snare = Math.max(m.snare * .45, percussion * .76);
    mid = mid * .4 + synth * .6;
    high = high * .6 + .4 * Math.max(air, percussion);
    m.halo = Math.max(m.halo, synth * .46);
    m.impact = Math.max(m.impact, air * .33);
    m.intensity = .55 * mid + .45 * high;
  }
  if (energy.live) {
    const [drums,bass,lead,keys,strings,air] = energy.live;
    low = m.bass = bass;
    mid = Math.max(lead, keys, strings);
    high = Math.max(air, drums);
    m.intensity = (low + mid + high) / 3;
    m.pulse *= drums;
    m.kick *= drums;
    m.snare *= drums;
    m.halo *= strings;
    m.impact *= Math.max(drums, air);
    m.drop *= m.intensity;
    m.silence = 0;
  }
  // Retain perspective on slow devices, dropping ornamental meshes first.
  if(energy.cosmos){
    m.energy.stillTheatre = reduced && !energy.fullTurn;
    if(!prepared&&!preview)prepareGame(false,false,true);
  }
  m.compact = energy.cosmos && (reduced || energy.fixed || document.getElementById('quality')?.value==='lite') || panoramaOnly && (energy.cosmos || track === 'finalbattle' || track === 'boss1') && !energy.fixed;
  if (
    !preview &&
    (energy.cosmos || ((!panoramaOnly || m.compact) &&
    document.getElementById('quality')?.value !== 'lite' &&
    (!reduced || energy.fullTurn))) &&
    voyage(track, t, W, H, beats, fx, m, mid, high)
  ) {
    reflective = true;
    if (!limited && Math.abs(t - reflectedAt) > 0.16) {
      mirror.drawImage(document.getElementById('voyage'), 0, 0, 96, 48);
      reflectedAt = t;
    }
    c.clearRect(0, 0, W, H);
    if(energy.cosmos)return;
    const tint = c.createLinearGradient(0, 0, 0, H);
    tint.addColorStop(0, '#000419c4');
    tint.addColorStop(0.33, '#01051a0a');
    tint.addColorStop(0.72, '#0207205c');
    tint.addColorStop(1, '#010418ca');
    c.fillStyle = tint;
    c.fillRect(0, 0, W, H);
    if (m.silence) {
      c.fillStyle = 'rgba(1,4,24,' + 0.52 * m.silence + ')';
      c.fillRect(0, 0, W, H);
    }
    const veil = energy.symphony ? .075 : track === 'finalbattle' && !energy.fixed
      ? .19 * Number(document.getElementById('sacredLight')?.value ?? 85) / 100 : 1;
    if (m.impact) glow(X, Y, V * 0.91, secondary, m.impact * 0.63*veil);
    if (m.snare) glow(X + m.side * W * 0.4, H * 0.3, V * 0.42, secondary, m.snare * 0.64*veil);
    if (m.halo) glow(X, Y, V * 0.37, primary, m.halo * 0.44*veil);
    return;
  }
  // The flat fallback banks through turns without the full 3D barrel roll.
  c.save();
  if (!preview && (!reduced||energy.fullTurn)) {
    const a = energy.roll + (energy.fullTurn ? energy.spin : 0.22 * Math.sin(energy.spin));
    const k = Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * Math.max(W / H, H / W) + Math.abs(energy.dive) * 0.3;
    c.translate(W / 2, H * (0.5 - energy.dive * 0.12));
    c.rotate(-a);
    c.scale(k * (1 + energy.opening * 0.38), k);
    c.translate(-W / 2, -H / 2);
  }
  const width = Math.max(W, H * 1.35);
  const pulse = m.pulse * 0.36 + m.bass * 0.56 + m.kick * 0.18;
  c.save();
  if (!reduced && !energy.steady) {
    // Scale only the backdrop around its vanishing point, never touch cues.
    const k = 1 + 0.043 * m.bass + 0.016 * m.kick + 0.062 * m.impact;
    c.translate(X, Y);
    c.scale(k, k);
    c.translate(-X, -Y);
  }
  panorama(track, chapter, width);
  c.restore();
  if (energy.symphony && !preview && !energy.fixed && spectrum?.lights) {
    const peaks=instruments(t);
    const live=energy.live ?? peaks.map((v,i)=>Math.max(v,band({step:.1,rgb:spectrum.lights[i<2||i===4?0:1]},t,[0,1,0,1,2,2][i])));
    skyline(spectrum.lights,t,{...energy,live});
  }

  const shade = c.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, '#00091ad9');
  shade.addColorStop(0.37, '#00061926');
  shade.addColorStop(1, '#01051aaf');
  c.fillStyle = shade;
  c.fillRect(0, 0, W, H);
  if (m.drop) {
    // Warm horizon and violet architecture switch the passage's palette.
    c.save();
    const wash = c.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, '#5f1489');
    wash.addColorStop(0.37, '#ff5734');
    wash.addColorStop(0.55, '#be2eff');
    wash.addColorStop(1, '#202379');
    c.globalCompositeOperation = 'color';
    c.globalAlpha = m.drop * 0.79;
    c.fillStyle = wash;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  if (m.silence) {
    c.save();
    c.globalAlpha = 0.38 * m.silence;
    c.fillStyle = '#060c20';
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  if (m.halo) glow(X, Y, V * 0.62, '#ac66ff', 0.52 * m.halo);
  if (reduced) {
    c.restore();
    return;
  }

  const walls = m.drop > 0.45 ? secondary : primary;
  const edge = m.drop > 0.45 ? primary : secondary;
  glow(X, Y, V * (0.41 + m.bass * 0.19), walls, pulse * 0.75 + 0.29 * m.drop);
  // Continuous travel is in seconds. Beat and analysis data drive accents.
  const travel = energy.fixed ? 0 : t * (energy.steady ? 0.085 : 0.24);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const bright = 1 - m.silence;
  if (chapter < 1) resonance(t, spectrum, walls, edge, bright * (1 - chapter));
  if (spectrum) {
    c.globalAlpha = bright;
    glow(X, Y, V * (0.25 + low * 0.49), walls, low * 0.47);
    for (const sign of [-1, 1]) {
      glow(X + sign * W * 0.44, H * 0.29, V * 0.54, edge, 0.46 * high);
      c.globalAlpha = bright * low * 0.7;
      line(X, Y, X + sign * W * 0.63, H * 0.94, walls, V * (0.002 + low * 0.009));
      c.globalAlpha = bright;
    }
  }
  if (chapter < 1)
    for (let i = 0; i < 5; i++) {
      const z = ((i + 5 - (((travel % 1) + 1) % 1)) % 5) + 0.16;
      const k = 0.19 / z;
      const rx = k * width,
        ry = k * H * 1.38;
      const a = [
        [X - rx * 0.82, Y],
        [X - rx * 0.44, Y - ry],
        [X + rx * 0.44, Y - ry],
        [X + rx * 0.82, Y],
      ];
      for (let j = 0; j < 3; j++) {
        const col = j === 1 ? edge : walls;
        c.globalAlpha = (1 - chapter) * bright * (0.12 + 0.18 * pulse);
        line(...a[j], ...a[j + 1], col, k * V * 0.042);
        c.globalAlpha = (1 - chapter) * bright * (0.45 + 0.27 * m.drop);
        line(...a[j], ...a[j + 1], col, Math.max(1, k * V * 0.006));
      }
    }

  if (m.kick && m.step !== undefined) {
    // A floor reflection fans out towards the player on each kick.
    const step = Math.sqrt(m.step);
    c.save();
    c.translate(X, Y + step * (H - Y));
    c.scale(1, 0.135);
    c.globalAlpha = 0.82 * m.kick;
    glow(0, 0, V * (0.35 + step), walls, 0.9);
    for (const s of [-1, 1]) {
      line(0, 0, s * W * 0.62 * step, 0, '#e3fcff', V * 0.036);
      line(0, -V * 0.12, s * W * 0.53 * step, -V * 0.12, walls, V * 0.024);
    }
    c.restore();
  }
  if (m.snare) {
    c.globalAlpha = m.snare;
    const x = X + m.side * W * 0.345,
      y = 0.29 * H;
    glow(x, y, V * 0.21, edge, 0.91);
    line(x, y, x - 0.072 * V * m.side, y - 0.129 * V, '#ffe5f2', V * 0.009);
    line(x, y, x + 0.03 * V * m.side, y + 0.053 * V, edge, V * 0.016);
  }
  if (m.rise) {
    c.globalAlpha = m.rise;
    for (const s of [-1, 1]) {
      const x = X + s * W * (0.155 + 0.18 * m.climb);
      const y = H * (0.68 - 0.62 * m.climb);
      glow(x, y, 0.16 * V, '#81eaff', 0.6);
      for (let j = 0; j < 6; j++)
        line(x + j * s * V * 0.028, y, x + j * s * V * 0.028, y + (0.05 + j * 0.032) * V, walls, 2);
    }
  }
  const density = preview ? 0.49 : m.intensity;
  const count = bright * (24 + 85 * density + 37 * m.drop);
  for (let i = 0; i < count; i++) {
    const p = (((i * 0.618 + travel * 0.7) % 1) + 1) % 1,
      angle = i * 4.12;
    const dx = Math.cos(angle) * W * 0.72,
      dy = Math.sin(angle) * H * 0.8;
    const tip = p + p * p * (0.035 + 0.035 * density + 0.09 * m.drop);
    c.globalAlpha = p * 0.78 * Math.min(1, count - i) * bright;
    line(X + dx * p, Y + dy * p, X + dx * tip, Y + dy * tip, i % 3 ? walls : edge, 1 + p);
  }
  c.restore();
  if (energy.tint) {
    c.globalCompositeOperation = 'color';
    c.globalAlpha = energy.tint * 0.52;
    c.fillStyle = 'rgb(' + energy.palette[0].map(v => Math.round(v * 255)).join(',') + ')';
    c.fillRect(0, 0, W, H);
  }
  c.restore();
}
// A slice is drawn in the very same screen-space direction the judge tests.
function arrow(x, y, r, direction, side) {
  c.save();
  c.translate(x, y);
  c.rotate(directionAngle(direction ?? (side < 0 ? 'up-left' : 'up-right')));
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-r * 0.48, 0);
  c.lineTo(r * 0.48, 0);
  c.moveTo(r * 0.086, -r * 0.394);
  c.lineTo(r * 0.48, 0);
  c.lineTo(r * 0.086, r * 0.394);
  c.strokeStyle = '#570423b0';
  c.lineWidth = r * 0.24;
  c.stroke();
  c.strokeStyle = 'white';
  c.lineWidth = r * 0.146;
  c.stroke();
  c.restore();
}

function label(x, y, r, text, ink, lit = false, path) {
  c.save();
  const size = Math.max(12, Math.min(20, r * 0.282));
  c.font = 'italic 700 ' + size + 'px Barlow, sans-serif';
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  const width = c.measureText(text).width + size * 1.5;
  // Keep prompts outside the gesture and below the HUD when a ribbon ends high.
  if (path) {
    const shift = width * 0.5 + r * (text === 'POSE' ? 1.25 : 0.86);
    const dx = x < X ? shift : -shift;
    const dy = 1.05 * r;
    const placements = [
      [x, y - dy],
      [x + dx, y],
      [x - dx, y],
      [x, y + dy],
    ];
    const clear = placements.find(
      ([a, b]) =>
        a > width / 2 &&
        a < W - width / 2 &&
        b > Math.max(0.135 * H, 60) &&
        b < H - size &&
        !path.some(p => Math.abs(p.x - a) < width / 2 + r * 0.49 && Math.abs(p.y - b) < r * 0.49 + size * 0.76)
    );
    [x, y] = clear ?? placements[1];
  }
  x = Math.max(width / 2 + 4, Math.min(W - width / 2 - 4, x));
  y = Math.max(size, Math.min(H - size, y));
  c.beginPath();
  c.roundRect(x - width / 2, y - size * 0.765, width, size * 1.53, size * 0.28);
  c.fillStyle = lit ? ink : '#06081eec';
  c.fill();
  c.lineWidth = 1.35;
  c.strokeStyle = ink;
  c.stroke();
  c.fillStyle = lit ? '#161432' : 'white';
  c.fillText(text, x, y);
  c.restore();
}

// Keep the gauge anchored above the entire stroke, clear of the moving thumb.
function exitGauge(n,t,x,y,r,ink){
  const {ready,remaining,fill,gate}=releaseCue(n,t);
  const lost=n.outside!=null,lit=ready&&!lost;
  const tone=lost?'#ff9867':lit?'#85ffdc':ink;
  const width=Math.min(W*.37,Math.max(106,2.4*r)),size=Math.max(12,Math.min(17,r*.29));
  const cx=Math.max(width/2+6,Math.min(W-width/2-6,x));
  const cy=Math.max(62+size,H*.17,y-Math.max(58,r*1.78));
  const left=cx-width/2+10,len=width-20,base=cy+size*.59;
  c.save();
  c.beginPath();c.roundRect(cx-width/2,cy-size*1.15,width,size*2.35,10);
  c.fillStyle=lit?tone:'#080a20ed';c.fill();
  c.fillStyle=lit?'#07212a':tone;
  c.font='italic 800 '+size+'px Barlow,sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  const action=n.freeEnd?'BONUS +100':n.finishDirection?'TRANCHE':n.duet==='pass'?'PASSE':'RELÂCHE';
  const count=(Math.ceil(remaining*10)/10).toFixed(1).replace('.',',')+' s';
  c.fillText(lost?'REVIENS':n.freeEnd && n.kind==='flow' && !n.directed?'GLISSE':ready?action:count,cx,cy-size*.33);
  c.lineCap='round';
  line(left,base,left+len,base,lit?'#4cae9a':'#434566',4);
  line(left+len*gate,base,left+len,base,lit?'#fff':'#74feda',4);
  line(left,base,left+len*fill,base,lit?'#08342d':tone,4);
  line(left+len*gate,base-4,left+len*gate,base+4,lit?'#08342d':'white',2);
  c.restore();
}

function sustain(n, t, p, u, v, R) {
  const active = n.id != null;
  const total = n.end - n.time;
  const progress = clamp((t - n.time) / total);
  const release = active && releaseCue(n,t).ready;
  const amber = orbInk(n);
  if (active) {
    c.beginPath();
    c.arc(u, v, R * 0.69 * Math.sqrt(progress), 0, tau);
    c.fillStyle = release ? 'white' : amber;
    c.fill();
  }
  ring(u, v, R * 0.35, 'white', R * 0.098);
  ring(u, v, R * 0.145, 'white', R * 0.074);
  if (active) {
    if (!reduced) {
      glow(u, v, R * (0.66 + progress), amber, 0.35 + progress * 0.48);
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4 + t * 2.6,
          dist = R * (n.resonant ? 2.3 : 1.42) * (1.72 - 1.28 * ((i * 0.36 + t * 1.37) % 1));
        line(
          u + Math.cos(a) * dist,
          v + Math.sin(a) * dist,
          u + Math.cos(a + 0.12) * dist * 0.94,
          v + Math.sin(a + 0.12) * dist * 0.94,
          amber,
          R * (0.02 + 0.039 * progress)
        );
      }
    }
    // Let the circumference finish exactly at the release beat.
    ring(u, v, R * 1.21, '#190b29', R * 0.175);
    ring(u, v, R * 1.21, amber + '80', R * 0.109);
    ring(u, v, R * 1.21, release ? '#8affe4' : amber, R * 0.127, progress);
    ring(u, v, R * 1.21, 'white', R * 0.046, progress);
    line(u, v - R * 1.35, u, v - R * 1.06, 'white', R * 0.065);
    if (release) ring(u, v, R * 1.36, '#bbfff6', R * 0.049);
  }
  if(active) exitGauge(n,t,u,v,R,amber);
  else if (p > 0.29) {
    const seconds = total;
    const text = seconds.toFixed(1).replace('.', ',') + ' s';
    label(u, v - R * 1.49 - Math.max(9, R * 0.2), R, text, release ? '#94ffe7' : amber, release);
  }
}

// The trail unfolds from the caught orb back into the tunnel.
// The two pads remain independent. Indicate the next thumb before the
// transfer, while keeping the middle of the playfield clear of guide lines.
function duetHint(notes, t) {
  const figureCue=notes.find(n=>n.figure && !n.done && t>=n.time-1.45 && t<=n.time+.5 && n.figure!=='relay');
  if(figureCue){
    label(X,Math.max(72,H*.24),V*.13,prompts[figureCue.figure],'#f0ceff',false);
    return;
  }
  const cue = notes.find(n => n.duet && !n.done && n.duet !== 'single' &&
    t >= n.time - 1.45 && t <= n.time + .22);
  if (!cue) return;
  const receive = cue.duet === 'receive';
  const twin = cue.duet === 'twin';
  const left = cue.side < 0;
  const text = twin ? 'DEUX POUCES' : receive
    ? left ? '←  RELAIS À GAUCHE' : 'RELAIS À DROITE  →'
    : left ? 'DÉPART À GAUCHE' : 'DÉPART À DROITE';
  c.save();
  c.globalAlpha = clamp((t - cue.time + 1.45) * 5) * clamp((cue.time + .22 - t) * 6);
  label(X, Math.max(72,H*.24), V*.13, text, receive ? '#8effdd' : '#dfaaff', Math.abs(t-cue.time)<.1);
  c.restore();
}

// Fixed contour, lit wake and a directional crest ahead of the thumb.
function figure(n,t) {
  const active=n.id!=null, span=n.end-n.time, progress=clamp((t-n.time)/span);
  const at=f=>target(W,H,n,n.time+span*clamp(f));
  const head=at(progress), r=head.r;
  const ink=n.outside!=null?'#ff875a':n.figure==='fusion'?'#ff87eb':'#b989ff';
  c.save();
  c.lineCap=c.lineJoin='round';
  c.globalAlpha=clamp((t-n.time+1.65)*3.2);
  const segment=(lo,hi,width,color)=>{
    if(hi<=lo)return;
    const steps=n.straight?1:Math.ceil(56*(hi-lo));
    c.beginPath();
    for(let i=0;i<=steps;i++){
      const p=at(lo+(hi-lo)*i/steps);
      c.lineTo(p.x,p.y);
    }
    c.strokeStyle=color;
    c.lineWidth=r*width;
    c.stroke();
  };
  segment(0,1,.62,'#17072bbd');
  segment(0,1,.5,ink+'96');
  segment(0,1,.36,'#361268');
  segment(0,1,.055,'#f1d4ffba');
  if(active){
    segment(0,progress,.46,ink);
    segment(0,progress,.24,'#b9f4ff');
    segment(0,progress,.085,'#ffffff');
    segment(Math.max(0,progress-.1),Math.min(1,progress+.12),.76,ink+'70');
    glow(head.x,head.y,r*1.52,ink,.5);
  }
  for(const a of n.straight?[]:n.accents){
    const f=(a-n.time)/span,p=at(f);
    if(active && !reduced && Math.abs(t-a)<.24) glow(p.x,p.y,1.5*r,'#52ffff',.7*(1-Math.abs(t-a)/.24));
    segment(f-.014,f+.014,.32,t<a?'#ffd89c':'#ffffff');
  }
  const f=n.straight ? .98 : Math.min(.99,progress+(n.figure==='orbit'?.21:.28));
  const q=at(f), from=at(f-.035);
  c.save();
  c.translate(q.x,q.y);
  c.rotate(Math.atan2(q.y-from.y,q.x-from.x));
  c.beginPath();
  c.moveTo(-.21*r,-.23*r);c.lineTo(.1*r,0);c.lineTo(-.21*r,.23*r);
  c.strokeStyle='#280737';c.lineWidth=.25*r;c.stroke();
  c.strokeStyle='#fff';c.lineWidth=.12*r;c.stroke();
  c.restore();
  if(n.figure==='fusion' && active){
    // Leave space for both hands and let the light travel the last gap.
    const tip=X+(head.x-X)*(1-progress)**2;
    const joinY=H*.68;
    const beam=c.createLinearGradient(head.x,head.y,tip,joinY);
    beam.addColorStop(0,'#ff57db');
    beam.addColorStop(1,'#a6ffff');
    for(const sign of [-1,1]){
      const arc=r*sign*(.26+.26*Math.sin(Math.PI*progress));
      c.beginPath();c.moveTo(head.x,head.y);
      c.bezierCurveTo(head.x,head.y+arc,tip,joinY-arc,tip,joinY);
      c.strokeStyle=beam;c.lineWidth=r*.095;c.stroke();
    }
    glow(tip,joinY,r*(.42+.7*progress),'#93fcff',.62);
  }
  if(n.straight && active){
    const start=at(0),end=at(1);
    exitGauge(n,t,(start.x+end.x)/2,Math.min(start.y,end.y),r,ink);
  }
  if(!active)ring(head.x,head.y,r*.87,ink,r*.07);
  c.restore();
}
function culmination(b,t){
  const n=b.note;
  if(!b.hit||(!n.merged&&!n.launched))return;
  const f=clamp((t-b.time)/.45);
  const p=n.merged?{x:X,y:H*.68}:target(W,H,n,n.end);
  c.save();
  c.globalAlpha=(1-f)*(reduced?.35:.85);
  glow(p.x,p.y,V*.35,'#f481ff',.6);
  if(!reduced){
    ring(p.x,p.y,(.03+f*.42)*V,'#fff0fd',V*.009);
    for(let i=0;i<12;i++){
      const a=n.merged?tau*i/12:-tau/4+(i-5.5)*.09;
      c.beginPath();
      for(const d of [.12,.24])c.lineTo(p.x+V*(d+f*.35)*Math.cos(a),p.y+V*(d+f*.35)*Math.sin(a));
      c.strokeStyle=i%2?'#ff9bfb':'#77fdff';c.lineWidth=2;c.stroke();
    }
  }
  c.restore();
}

function flow(n, t, power) {
  const age = Math.max(0, t - n.down);
  const open = reduced ? 1 : 1 - Math.pow(1 - clamp(age / 0.32), 3);
  const now = Math.max(n.time, Math.min(n.end, t));
  const head = target(W, H, n, now);
  const { r } = head;
  const lost = n.outside != null;
  const ink = lost ? '#ff8049' : trailInk('flow');
  const look = ribbonLook(n, now);
  const release = releaseCue(n,t).ready;
  const points = [];
  const length = clamp((n.end - now) / 0.66);
  const tail = new Path2D();
  const stripes = [new Path2D(), new Path2D()];
  // The bright seam is the actual trajectory. Continue its tangent
  // into a fading tail without turning back towards the vanishing point.
  const u = head.x, v = head.y;
  let cue;
  const tip = target(W, H, n, now + look);
  const back = target(W, H, n, now + look * .76);
  const dx = tip.x - back.x, dy = tip.y - back.y;
  const norm = Math.max(.001, Math.hypot(dx, dy));
  const tx = dx / norm, ty = dy / norm;
  for (let i = 0; i <= 40; i++) {
    const f = i / 40;
    const ahead = i < 16 ? target(W, H, n, now + look * i / 16) : tip;
    const far = Math.max(0, (i - 16) / 24);
    const extension = far * r * 2.25 * length;
    const x = u + (ahead.x - u + tx * extension * (1 - .5 * far)) * open;
    const y = v + (ahead.y - v + ty * extension) * open;
    // Keep the chevron on the strand, clear of the finger, even when
    // the stroke crosses the middle of the display.
    if (!cue && i > 0 && Math.hypot(x - u, y - v) >= r * 1.38) {
      const prev = points[i - 1];
      const d = Math.hypot(prev.x - u, prev.y - v);
      const f = (r * 1.38 - d) / (Math.hypot(x - u, y - v) - d);
      cue = {
        x: prev.x + f * (x - prev.x),
        y: prev.y + f * (y - prev.y),
        angle: Math.atan2(y - prev.y, x - prev.x),
      };
    }
    points.push({ x, y });
    tail.lineTo(x, y);
    const spread = r * (reduced ? .32 : .32 + .045 * Math.sin(f * 7 - t * 3)) * (1 - f) * open;
    stripes[0].lineTo(x - ty * spread, y + tx * spread);
    stripes[1].lineTo(x + ty * spread, y - tx * spread);
  }
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Expressive envelope affects only the ink. The contact radius is unchanged.
  let expression = 0;
  if (!reduced && Array.isArray(n.ribbonAccents)) {
    const j = n.path.findIndex(p => p.time >= now);
    const a = n.path[Math.max(0, j - 1)], b = n.path[Math.max(0, j)];
    const force = (a.force ?? 0) + ((b.force ?? 0) - (a.force ?? 0)) * (now - a.time) / (b.time - a.time || 1);
    const accent = n.ribbonAccents.some(f => {
      const age = now - n.time - f * (n.end - n.time);
      return age >= 0 && age < .11;
    });
    expression = clamp(force + (accent ? .45 : 0));
  }
  function paint(path, width, color) {
    c.strokeStyle = color;
    c.lineWidth = r * width * (1 + expression * .23);
    c.stroke(path);
  }
  const end = points.at(-1);
  const gradient = (color, fade) => {
    const g = c.createLinearGradient(u, v, end.x, end.y);
    g.addColorStop(0, color);
    g.addColorStop(0.52, fade);
    g.addColorStop(1, '#9635ff00');
    return g;
  };
  paint(tail, 1.03, gradient('#b849ff73', '#7329f84d'));
  paint(tail, 0.69, gradient('#3a107c', '#401899b0'));
  if(!lost)filaments(points,r,age,open*(.81+.19*expression));
  paint(tail, 0.49, gradient('#f5baff', '#a340ffbd'));
  paint(tail, 0.22, gradient('#fffaff', '#eca7ffca'));
  // The receding tail is visual depth. Its luminous leading edge follows
  // the exact future positions used by the touch judge, even on a bend.
  const seam = new Path2D();
  seam.moveTo(u, v);
  for (let i = 1; i <= 16; i++) seam.lineTo(points[i].x, points[i].y);
  paint(seam, 0.44, '#39137db0');
  paint(seam, 0.29, '#c986ff');
  paint(seam, 0.105 + .11 * expression, 'white');
  if (cue && !release) {
    c.save();
    c.translate(cue.x, cue.y);
    c.rotate(cue.angle);
    const glyph = new Path2D();
    glyph.moveTo(-0.15 * r, -0.23 * r);
    glyph.lineTo(0.12 * r, 0);
    glyph.lineTo(-0.15 * r, 0.23 * r);
    paint(glyph, 0.26, '#16062ec9');
    paint(glyph, 0.15, ink);
    paint(glyph, 0.068, 'white');
    c.restore();
  }
  for (const strand of stripes) paint(strand, 0.045, gradient('#fffaff', '#d289ff9c'));

  if (!reduced && !lost) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const f = (i / 16 + age * 0.68) % 1;
      const j = Math.floor(f * 40), mix = f * 40 - j;
      const a = points[j], b = points[j + 1];
      const offset = Math.sin(i * 2.4 + age * 5) * r * 0.58 * (1 - f);
      c.globalAlpha = open * (1 - f);
      glow(a.x + (b.x - a.x) * mix - ty * offset, a.y + (b.y - a.y) * mix + tx * offset, r * 0.16, i % 2 ? '#9cfaff' : '#f6caff', 0.95);
    }
    c.restore();
  }
  // The wide, illuminated seam is centred on the absolute judgement point.
  const wake = new Path2D();
  for (let i = 0; i <= 16; i++) {
    const p = target(W, H, n, now - (16 - i) * 0.03);
    wake.lineTo(p.x, p.y);
  }
  wake.lineTo(u, v);
  if (!lost && !reduced) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(n.px, n.py, r * 0.9, ink, 0.68);
    for (let i = 0; i < 20; i++) {
      const phase = (i * 0.381 + t * 1.63) % 1;
      const p = target(W, H, n, now - phase * 0.56);
      const a = i * 2.4 + phase * 3;
      c.globalAlpha = 1 - phase;
      const dx = Math.cos(a) * phase * r * 0.82,
        dy = Math.sin(a) * phase * r * 0.82;
      line(p.x + dx, p.y + dy, p.x + dx * 1.19, p.y + dy * 1.19, ink, r * 0.063);
    }
    c.restore();
  }
  if (!lost) {
    paint(wake, 0.46, '#29ffc967');
    paint(wake, 0.14, '#aaffef');
  }
  const a = points[5];
  const angle = Math.atan2(a.y - v, a.x - u);
  c.save();
  c.translate(u, v);
  c.rotate(angle);
  c.lineCap = 'butt';
  glow(0, 0, r * 1.65, ink, 0.64);
  line(0, -r * 0.53, 0, r * 0.53, ink, r * 0.26);
  line(0, -r * 0.53, 0, r * 0.53, 'white', r * 0.075);
  for (const side of [-1, 1]) {
    const edge = new Path2D();
    edge.moveTo(-r * 0.46, r * side * 0.45);
    edge.quadraticCurveTo(0, r * side * 0.76, r * 0.62, r * side * 0.38);
    paint(edge, 0.14, ink);
    paint(edge, 0.055, 'white');
  }
  c.restore();
  if (n.finishDirection && n.end - t < 0.55) {
    arrow(head.x, head.y, r, n.finishDirection, n.side);
  }
  if(!n.finishDirection){
    exitGauge(n,t,u,v,r,ink);
    return;
  }
  const prompt = !lost && n.duet === 'pass' && n.end - t < .7
    ? (n.side < 0 ? 'PASSE →' : '← PASSE')
    : lost
    ? 'REVIENS'
    : release
      ? n.solo
        ? 'FIN'
        : n.finishDirection
          ? 'TRANCHE'
          : 'RELÂCHE'
      : Math.max(0, n.end - now)
          .toFixed(1)
          .replace('.', ',') + ' s';
  label(u, v, r, prompt, ink, lost || release, points.concat(cue ? [cue] : []));
  c.restore();
}
// Keep the beat reference in screen space, independent of orb growth and camera roll.
function cue(n, t) {
  const { remaining, radius, perfect, alpha } = cueState(n, t);
  if (!alpha) return;
  const { x, y, r } = target(W, H, n, n.time);
  const late = remaining < 0 && !perfect;
  const ink = perfect && remaining <= 0 ? '#ffffff' : orbInk(n);
  c.save();
  c.globalAlpha = alpha * (late ? 0.48 : 1);
  c.lineCap = 'round';
  const base = r * 1.12;
  ring(x, y, base, '#03081eca', r * 0.13);
  ring(x, y, base, ink, r * (perfect ? 0.11 : 0.056));
  if (!late) {
    if (remaining > 0) {
      const size = r * radius;
      ring(x, y, size, '#040a20bd', r * 0.108);
      ring(x, y, size, '#fff', r * 0.054);
    }
    if (perfect) {
      const peak = 1 - Math.abs(remaining) / (n.cueWindow ?? 0.055);
      ring(x, y, base, ink, r * (0.09 + 0.085 * peak));
      ring(x, y, r * 1.24, orbInk(n), r * 0.05);
    }
  }
  c.restore();
}
function orderBadge(n, rank, repeat) {
  const { x, y, r } = target(W, H, n, n.time);
  const a = Math.max(10, Math.min(18, r * 0.37)),
    cy = y + r * 1.14;
  c.save();
  c.translate(x, cy);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 ' + Math.round(a * 1.4) + 'px system-ui';
  const w = repeat ? a * 2.35 : a * 1.14;
  c.beginPath();
  c.roundRect(-w, -a, 2 * w, 2 * a, a * 0.68);
  c.fillStyle = rank === 1 ? 'white' : '#071126';
  c.fill();
  c.strokeStyle = rank === 1 ? '#050d23' : '#b0c1db';
  c.lineWidth = rank === 1 ? 2.5 : 1.5;
  c.stroke();
  c.fillStyle = rank === 1 ? '#050d23' : '#d7eaff';
  c.fillText(repeat ? '1 › 2' : String(rank), 0, 0.02 * a);
  c.restore();
}

function crystal(r) {
  const verts = [
    [-1.09, 0],
    [-0.55, -0.81],
    [0.47, -0.81],
    [1.16, 0],
    [0.47, 0.81],
    [-0.55, 0.81],
  ];
  c.save();
  c.scale(r, r);
  const body = new Path2D();
  for (const [x, y] of verts) body.lineTo(x, y);
  body.closePath();
  c.fillStyle = '#be083d';
  c.fill(body);
  const facets = ['#ff7892', '#ffd2d4', '#ff385b', '#970530', '#ff3058', '#fb1246'];
  for (let i = 0; i < 6; i++) {
    const a = verts[i],
      b = verts[(i + 1) % 6];
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    for (const [x, y] of [b, a]) c.lineTo(0.65 * x, 0.6 * y);
    c.closePath();
    c.fillStyle = facets[i];
    c.fill();
  }
  c.lineWidth = 0.035;
  c.strokeStyle = '#ffdadb';
  c.stroke(body);
  c.restore();
}
// The two strands share the notes' projection. After the outward stroke,
// the light runs back up the braid and the tether retracts into the reply.
function sliceWake(n,t) {
  const reply=n.back;
  if (!reply || reply.done || (n.done && !n.value) || t<reply.time-(reply.approach??1.65)) return;
  const hit=n.done ? n.crossing : null;
  const phase=hit==null ? 0 : clamp((t-hit)/Math.max(.12,reply.time-hit));
  if (phase>=.86) return;
  const a=hit==null ? incoming(W,H,n,t,n.id!=null) : target(W,H,n,n.time);
  const b=incoming(W,H,reply,t,reply.id!=null);
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len<2)return;
  const alpha=clamp(b.p*6)*clamp((.86-phase)*4);
  // On wide screens, protect both glyphs and fit the braid in the short
  // exposed gap, above the crystals’ dark halos.
  const inset=hit==null ? a.r*.88 : 0;
  const gap=len-inset-b.r*.88;
  if(gap<=0)return;
  const width=Math.max(1.5,Math.min(gap*.12,7,(a.r+b.r)*.09));
  const lead=reduced?0:phase*phase;
  c.save();
  c.translate(a.x,a.y);
  c.rotate(Math.atan2(dy,dx));
  c.translate(inset,0);
  c.lineCap='round';
  const braid=new Path2D();
  for(const sign of [-1,1]){
    for(let i=0;i<=24;i++){
      const u=i/24;
      const x=gap*(lead+u*(1-lead));
      const y=sign*width*1.35*Math.sin(2*Math.PI*u);
      if(!i)braid.moveTo(x,y);
      else braid.lineTo(x,y);
    }
  }
  // Stroke in layers instead of using a full-canvas blur on phones.
  function paint(size,ink,opacity){
    c.globalAlpha=alpha*opacity;
    c.lineWidth=size;c.strokeStyle=ink;c.stroke(braid);
  }
  paint(width*2.7,'#420523',.46);
  paint(width*1.85,'#ff154a',.58);
  paint(width*.85,'#ff6459',.94);
  paint(Math.max(1,width*.34),'#fff2cd',1);
  if(!reduced){
    const u=hit==null ? .5 : clamp(.5+phase*.85);
    const x=gap*(lead+u*(1-lead));
    c.globalAlpha=alpha;
    glow(x,0,width*4,'#ff4635',.86);
    c.fillStyle='#fff4dc';
    c.beginPath();c.ellipse(x,0,width*1.55,width*.68,0,0,tau);c.fill();
  }
  c.restore();
}

function ball(n, t, preview, power = 0, rank = 1, depth = 0) {
  const { x: u, y: v, r: R, p } = incoming(W, H, n, t, preview || n.id != null);
  const color = orbInk(n);

  c.save();
  const start = origin(W, H, n);
  c.globalAlpha = clamp(p * (n.kind === 'cut' ? 10 : 6)) * (rank === 1 ? 1 : rank === 2 ? 0.61 : 0.28);
  // A short wake stays with the orb and never reaches across the playfield.
  if (!reduced && n.id == null && p < 1) {
    const dx = start.x - u,
      dy = start.y - v;
    const length = Math.hypot(dx, dy);
    const reach = Math.min(length, (2.8 + 1.6 * clamp(depth * 5)) * R);
    if (reach > R) {
      c.save();
      c.translate(u, v);
      c.rotate(Math.atan2(dy, dx));
      c.scale(1, 0.38);
      glow(
        reach * 0.46,
        0,
        reach * 0.78,
        appearance.trail === 'classic' ? color : trailInk(n.kind),
        0.52 * clamp((1 - p) * 5)
      );
      c.restore();
    }
  }
  if (!preview) {
    const shadow = c.createRadialGradient(u, v, R * 0.7, u, v, R * 1.65);
    shadow.addColorStop(0, '#00031ecc');
    shadow.addColorStop(1, '#00031e00');
    c.fillStyle = shadow;
    c.fillRect(u - 2 * R, v - 2 * R, 4 * R, 4 * R);
  }
  glow(u, v, R * 1.65, color, 0.85);
  c.save();
  c.translate(u, v + R * 1.09);
  c.scale(1, 0.26);
  glow(0, 0, R * 1.6, color, 0.65);
  c.restore();
  c.save();
  c.translate(u, v);
  if (n.kind === 'cut') {
    c.rotate(directionAngle(n.direction));
    crystal(R);
    enamel(t,3,R*.76,.56);
  } else if (n.kind === 'hold' && !n.resonant) {
    const gold = c.createConicGradient(-0.6, 0, 0);
    ['#fff8ce', '#ff9500', '#ffe580', '#ea6600', '#fff8ce'].forEach((col, i) => gold.addColorStop(i / 4, col));
    c.fillStyle = '#311624';
    c.beginPath();
    c.arc(0, 0, 0.86 * R, 0, tau);
    c.fill();
    ring(0, 0, 0.84 * R, gold, 0.32 * R);
    enamel(t,4,R,.48);
    ring(0, 0, 0.68 * R, '#fff9b2', 0.04 * R);
  } else {
    c.rotate(reduced ? 0 : t * n.side * 0.58);
    c.beginPath();
    c.arc(0, 0, R, 0, tau);
    c.clip();
    c.globalAlpha *= 0.88;
    c.drawImage(textures[n.resonant ? 'pearl' : n.kind], -R, -R, 2 * R, 2 * R);
    if (!reduced) {
      c.rotate(-t * n.side * 0.58);
      const charge=clamp(1-Math.abs(t-n.time)/.38);
      enamel(t,prismRows[n.resonant?'pearl':n.kind],R,.76);
      if(polished&&charge>0)glow(0,0,R*(.28+charge*.55),color,charge*.44);
      c.globalCompositeOperation = 'screen';
      c.save();
      c.scale(-1, 1);
      c.globalAlpha *= 0.38;
      c.drawImage(reflective ? reflection : bg, -R, -R, 2 * R, 2 * R);
      c.restore();
      const shimmer = clamp(1 - Math.abs(t - n.time) / 0.22);
      glow(
        R * (-0.32 + 0.045 * shimmer * Math.cos(52 * t)),
        R * (-0.46 + 0.06 * Math.sin(t * 4)),
        0.32 * R,
        '#ffffff',
        0.72
      );
    }
  }
  if (!preview && n.id == null && rank === 1) {
    const delta = n.time - t;
    const wave = clamp(delta / 0.78);
    if (delta >= 0 && !reduced) ring(0, 0, R * (0.17 + 0.8 * wave), '#ffffffba', Math.max(1, R * 0.065) * (1 - wave));
    glow(0, 0, R * 0.98, '#ffffff', 0.84 * clamp(1 - Math.abs(delta) / 0.085));
  }
  c.restore();
  if (power && !reduced && n.kind === 'tap') {
    c.save();
    c.globalAlpha *= power;
    const iridescent = c.createConicGradient(t * 2, u, v);
    ['#ff89ff', '#a2fffe', '#fff092', '#ba9bff', '#ff89ff'].forEach((col, i) => iridescent.addColorStop(i / 4, col));
    ring(u, v, R * 1.04, iridescent, R * 0.115);
    c.restore();
  }
  if (n.kind === 'tap' || n.kind === 'flow') ornament(u, v, R, t);
  if (n.kind === 'tap' || n.kind === 'hold') ring(u, v, R, '#ffffffcc', Math.max(1, R * 0.022));
  if (n.kind === 'cut' && n.id != null) {
    ring(u, v, R * 1.13, '#ffbbd6', R * 0.11);
  }
  c.fillStyle = '#fff';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (n.kind === 'tap') {
    c.beginPath();
    const core = reduced ? 0.205 : 0.18 + 0.17 * clamp((n.time - t) / 0.8);
    c.arc(u, v, R * core, 0, tau);
    c.fill();
  }

  if (n.kind === 'flow' && n.flowAxis) {
    // A round-ended arrow sits above the moving reflection, even at impact.
    c.save();
    c.translate(u,v);
    if(n.figure){
      const a=target(W,H,n,n.time), b=target(W,H,n,n.time+.09*(n.end-n.time));
      c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    }else c.rotate(ribbonAngle(W,H,n));
    c.scale(Math.max(R,10),Math.max(R,10));
    c.beginPath();
    c.moveTo(-.56,0);
    c.lineTo(.51,0);
    c.moveTo(.07,-.44);
    c.lineTo(.53,0);
    c.lineTo(.07,.44);
    c.strokeStyle='#270945';
    c.lineWidth=.32;
    c.stroke();
    c.strokeStyle='#ffffff';
    c.lineWidth=.17;
    c.stroke();
    c.restore();
  } else if (n.kind === 'flow') {
    c.beginPath();
    c.moveTo(u - 0.62 * R, v + 0.2 * R);
    c.bezierCurveTo(u - 0.25 * R, v - 1.1 * R, u + 0.25 * R, v + 1.1 * R, u + 0.62 * R, v - 0.2 * R);
    c.strokeStyle = 'white';
    c.lineWidth = 0.14 * R;
    c.stroke();
  }
  if (n.kind === 'cut') {
    arrow(u, v, Math.max(R * 1.21, 12), n.direction, n.side);
  }
  if (n.kind === 'hold') sustain(n, t, p, u, v, R);
  c.restore();
}
function ribbons(trails, power) {
  if (reduced || !trails) return;
  const now = performance.now();
  c.save();
  c.lineCap = 'round';
  c.globalCompositeOperation = 'lighter';
  for (const trail of trails.values()) {
    const points = trail.points;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const life = clamp(1 - (now - b.t) / (180 + power * 90));
      if (!life || b.t - a.t > 130) continue;
      const speed = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, b.t - a.t);
      const width = V * (0.011 + 0.014 * clamp(speed)) * life * (1 + power * 0.6);
      c.globalAlpha = life * 0.43;
      line(a.x, a.y, b.x, b.y, trailInk(trail.kind), width * 2.7);
      c.globalAlpha = life * 0.82;
      line(a.x, a.y, b.x, b.y, trailInk(trail.kind), width);
      line(a.x, a.y, b.x, b.y, 'white', width * 0.29);
      if (power > 0.3 && i % 2 === 0) {
        const d = V * 0.07 * (1 - life);
        ring(b.x + d * Math.cos(i * 3.8), b.y + d * Math.sin(i * 3.8), 1.2 * power, '#dbfeff', 1.8);
      }
    }
  }
  c.restore();
}
function linkHits(bursts, t) {
  if (reduced) return;
  for (let i = 1; i < bursts.length; i++) {
    const a = bursts[i - 1],
      b = bursts[i];
    if (!a.hit || !b.hit || a.note.side === b.note.side || Math.abs(a.note.time - b.note.time) > 0.035) continue;
    const left = a.note.contact,
      right = b.note.contact;
    const p = (t - b.time) / 0.38;
    if (!left || !right || p < 0 || p >= 1) continue;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const x = (left.x + right.x) / 2,
      y = (left.y + right.y) / 2;
    const distance = Math.hypot(left.x - x, left.y - y);
    c.globalAlpha = 0.55 * (1 - p);
    for (const source of [left, right]) ring(source.x, source.y, distance * p * 2, '#acffff', V * 0.009);
    if (p > 0.5) {
      glow(x, y, V * 0.29, '#cdfbff', 1 - p);
      ring(x, y, V * (p - 0.5) * 0.57, 'white', V * 0.013);
    }
    c.restore();
  }
}
function rush(t, power) {
  if (reduced || !power) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 56; i++) {
    const a = i * 2.39996,
      f = (i * 0.382 + t * 1.65) % 1;
    const dx = Math.cos(a) * W * 0.72,
      dy = Math.sin(a) * H * 0.88;
    c.globalAlpha = power * 0.65 * Math.sin(Math.PI * f);
    const k = 0.23 + f * 0.79;
    line(X + dx * k, Y + dy * k, X + dx * (k + 0.12 * f), Y + dy * (k + 0.12 * f), i % 2 ? '#ff8ade' : '#5fffee', 1 + 2 * f);
  }
  c.restore();
}
function burst({ note: n, time, hit }, t) {
  const p = (t - time) / 0.43;
  if (p < 0 || p > 1) return;
  const { x, y, r } =
      n.contact && (n.kind === 'tap' || n.kind === 'cut')
        ? n.contact
        : target(W, H, n, n.kind === 'flow' && hit ? n.end : time),
    color = hit ? (n.kind === 'flow' ? '#72ffea' : orbInk(n)) : '#ff633a';
  c.save();
  c.globalAlpha = 1 - p;
  glow(x, y, r * 1.7, color, 0.65);
  if (n.kind !== 'flow') ring(x, y, r * (1 + p * 0.8), color, r * 0.07 * (1 - p));
  if (hit && !reduced) {
    c.globalCompositeOperation = 'lighter';
    const strength = 0.55 + 0.45 * n.value;
    if (n.kind === 'hold' || n.kind === 'tap') {
      ring(x, y, r * (0.4 + p * 2.25), color, r * 0.07 * (1 - p) * strength);
      if (n.kind === 'hold') ring(x, y, r * (0.5 + p * 1.8), '#fffbb0', r * 0.045);
    }
    for (let i = 0; i < Math.min(42, Math.round((n.multiplier === 2 ? 40 : 24) * strength)); i++) {
      const a = i * 2.4,
        k = r * (0.65 + (1 - (1 - p) ** 3) * (1 + (i % 6) * 0.3)),
        dx = Math.cos(a) * k,
        dy = Math.sin(a) * k;
      if (n.kind === 'tap') {
        c.save();
        c.translate(x + dx * strength, y + dy * strength + p * p * r * 0.72);
        c.rotate(a + p * (i % 2 ? 4 : -4));
        const l = r * (0.13 + 0.044 * (i % 5)) * (1 - p);
        c.beginPath();
        c.moveTo(l, 0);
        c.lineTo(-l * 0.6, l * 0.39);
        c.lineTo(-l, -l * 0.18);
        c.closePath();
        c.fillStyle = i % 4 ? color : '#eaffff';
        c.fill();
        c.restore();
      } else if (n.kind === 'flow') {
        const theta = a + 2.6 * p;
        glow(x + Math.cos(theta) * k, y + Math.sin(theta) * k, 0.19 * r, i % 2 ? color : '#d2aaff', 0.9);
      } else if (n.kind === 'hold') {
        const h = y + dy * 0.62 - 1.6 * r * p;
        line(x + dx * 0.7, h, x + dx * 0.7, h + r * 0.3 * (1 - p), i % 3 ? color : '#fffbea', 2);
      } else if (n.kind === 'cut') {
        const sx = Math.cos(n.angle) * r,
          sy = Math.sin(n.angle) * r;
        line(x + dx + sx * 2 * p, y + dy + sy * 2 * p, x + dx + sx * 3 * p, y + dy + sy * 3 * p, i % 3 ? color : 'white', 2);
      } else line(x + dx, y + dy, x + dx * 1.16, y + dy * 1.16, i % 3 ? color : 'white', 2 + (i % 3));
    }
    if (n.kind === 'cut' || n.sliced) {
      c.translate(x, y);
      c.rotate(n.angle);
      if (!n.sliced)
        for (const sign of [-1, 1]) {
          c.save();
          c.translate(0, sign * p * r * 1.6);
          c.rotate(sign * p * 0.65);
          c.beginPath();
          c.rect(-1.5 * r, sign > 0 ? 0 : -1.5 * r, 3 * r, 1.5 * r);
          c.clip();
          c.rotate(directionAngle(n.direction) - n.angle);
          crystal(r);
          c.rotate(n.angle - directionAngle(n.direction));
          line(-r, 0, r, 0, '#ffe9ee', r * 0.07);
          c.restore();
        }
      line(-r * 1.75, 0, r * 1.75, 0, 'white', r * 0.12);
    }
  }
  c.restore();
}
// Polar waveforms at the fingertips, with a stereo bridge between them.
function touchWaves(m, t, spectrum) {
  const low = band(spectrum, t, 0),
    high = band(spectrum, t, 2);
  const pts = m.points;
  c.save();
  c.globalCompositeOperation = 'lighter';
  if (m.power > 0) {
    glow(W * 0.05, H * 0.5, V * 0.75, '#1aaaff', m.power * (1 - m.pan) * 0.34);
    glow(W * 0.95, H * 0.5, V * 0.75, '#b144ff', m.power * (1 + m.pan) * 0.34);
  }
  if (pts.length === 2) {
    const [a, b] = pts;
    const gradient = c.createLinearGradient(a.x * V, a.y * V, b.x * V, b.y * V);
    gradient.addColorStop(0, '#2cf3ff');
    gradient.addColorStop(0.5, '#fff');
    gradient.addColorStop(1, '#c45aff');
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      for (let i = 0; i <= 100; i++) {
        const f = i / 100,
          wave = Math.sin(f * Math.PI) * Math.sin(f * 13 + j * 0.75 + (reduced ? 0 : t * 5));
        const strength = (0.025 + 0.055 * low) * m.motion;
        c.lineTo(
          (a.x + (b.x - a.x) * f - (b.y - a.y) * wave * strength) * V,
          (a.y + (b.y - a.y) * f + (b.x - a.x) * wave * strength) * V
        );
      }
      c.strokeStyle = gradient;
      c.globalAlpha = (m.fusion ? 0.38 : 1) * (1 - 0.85 * m.spread) * (j ? 0.45 : 0.9);
      c.lineWidth = j ? 1.5 : 3;
      c.stroke();
    }
  }
  c.globalAlpha = m.fusion ? 0.38 : 1;
  pts.forEach((p, i) => {
    const x = p.x * V,
      y = p.y * V,
      r = V * (0.095 + low * 0.024 * m.motion);
    if (p.orb?.kind === 'tap') {
      c.save();
      c.globalAlpha = 0.92;
      glow(x, y, r * 1.8, colors.tap, 0.8);
      c.save();
      c.translate(x, y);
      c.rotate(reduced ? 0 : p.orb.angle);
      c.beginPath();
      c.arc(0, 0, r * 0.87, 0, tau);
      c.clip();
      c.drawImage(textures.tap, -r * 0.87, -r * 0.87, r * 1.74, r * 1.74);
      c.restore();
      ring(x, y, r * 0.89, 'white', 2);
      c.restore();
    }
    const color = (pts.length > 1 ? i : x > W / 2) ? '#b562ff' : '#16dfff';
    glow(x, y, r * 2, color, 0.65);
    ring(x, y, r, '#ffffffaa', 1.5);
    for (let k = 0; k < 64; k++) {
      const a = (k * tau) / 64,
        dx = Math.cos(a),
        dy = Math.sin(a);
      const pulse = reduced ? 0 : Math.sin(7 * a + t * 6);
      const d = r * (1.17 + m.motion * (0.18 + pulse * 0.13 + high * 0.32) * (0.35 + (k % 4) / 4));
      line(x + r * 1.08 * dx, y + r * 1.08 * dy, x + d * dx, y + d * dy, k % 4 ? color : '#e4ffff', 2);
    }
  });
  c.restore();
}

function quadPads(notes, t) {
  c.save();
  for (const side of [-1, 1]) {
    const next = notes.find(n => n.side === side && !n.done);
    if (next?.path && (next.id != null || next.time - t < 0.85)) continue;
    const from = notes.find(
      n => n.side === side && n.value && n.link && !n.link.done && t >= n.time && t < n.link.time && notes.includes(n.link)
    );
    for (const lane of [0, 1]) {
      const { x, y, r } = quadPad(W, H, side, lane);
      c.beginPath();
      c.arc(x, y, r * 1.07, 0, tau);
      c.fillStyle = '#06112744';
      c.fill();
      ring(x, y, r * 1.07, '#b3edff65', 1.4);
      if (from?.link.lane === lane) {
        const f = (t - from.time) / (from.link.time - from.time);
        glow(x, y, r * 1.4, colors.tap, 0.22 + 0.28 * f);
      }
    }
  }
  c.restore();
}

// The rift opens along the measured stroke. Its light travels outwards
// in the scenery layer only, leaving pads and camera coordinates untouched.
function fracture(x, y, r, angle, p) {
  if (p >= 1) return;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const reach = r * (1.9 + 5.6 * (1 - (1 - p) ** 3));
  const width = r * (0.05 + 0.28 * Math.sin(Math.PI * p));
  const start = -reach * 0.57;
  const core = c.createLinearGradient(start, 0, reach, 0);
  core.addColorStop(0, '#ff315900');
  core.addColorStop(0.24, '#ff3679');
  core.addColorStop(0.55, '#fff0ea');
  core.addColorStop(0.84, '#ff5965');
  core.addColorStop(1, '#ff194400');
  c.globalAlpha *= 1 - p * p;
  c.globalCompositeOperation = 'source-over';
  c.beginPath();
  c.moveTo(start, 0);
  c.quadraticCurveTo(0, -width * 1.9, reach, 0);
  c.quadraticCurveTo(0, width * 1.9, start, 0);
  c.fillStyle = '#240021da';
  c.fill();
  c.globalCompositeOperation = 'lighter';
  for (const sign of [-1, 1]) {
    c.beginPath();
    c.moveTo(start, 0);
    c.quadraticCurveTo(0, sign * width * 1.9, reach, 0);
    c.strokeStyle = core;
    c.lineWidth = r * 0.11;
    c.stroke();
    c.save();
    c.globalAlpha *= 0.25;
    c.lineWidth = r * 0.38;
    c.stroke();
    c.restore();
    for (let i = 1; i <= 9; i++) {
      const u = (i * 0.618) % 1,
        px = start + (reach - start) * u;
      const py = sign * (width + r * p * (1 + (i % 4)) * 0.58) * Math.sin(u * Math.PI);
      line(px, py, px + r * 0.3, py + sign * r * 0.08, i % 3 ? '#ff4774' : '#fff4d4', r * 0.04);
    }
  }
  glow(reach * 0.76, 0, r * 0.86, '#ff4360', 0.85);
  c.restore();
}

// Send impacts into the world before drawing the notes so the hit plane stays legible.
function echoes(bursts, t, depth) {
  if (reduced) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const b of bursts) {
    if (!b.hit || b.accompaniment) continue;
    const p = (t - b.time) / 0.45;
    if (p < 0 || p >= 1) continue;
    const n = b.note;
    const { x, y, r } =
      n.kind === 'hold' || n.kind === 'flow' ? target(W, H, n, n.end) : (n.contact ?? target(W, H, n, n.time));
    c.globalAlpha = (1 - p) ** 2 * (0.64 + 0.35 * depth);
    if (n.resonant) {
      const radius = r + W * 0.74 * (1 - (1 - p) ** 2);
      ring(x, y, radius, '#aeecff60', r * 0.44);
      ring(x, y, radius, '#ffffffaa', r * 0.07);
    }
    if (n.kind === 'cut' || n.sliced) {
      fracture(x, y, r, n.angle, p * 1.5);
    } else {
      const k = 1 - (1 - p) ** 3;
      const u = x + (X - x) * k,
        v = y + (Y - y) * k;
      const ink = orbInk(n);
      if (n.kind === 'tap') {
        ring(x, y, r * (1 + 4 * k), '#5bf5ff66', r * 0.22 * (1 - p));
        ring(x, y, r * (1 + 4 * k), '#9affff', r * 0.036);
      }
      if (n.kind === 'hold') {
        line(x, y, u, v, ink, r * 0.55 * (1 - p));
        line(x, y, u, v, '#fff2bb', r * 0.12);
        glow(u, v, r * 3, ink, 0.86);
      }
      c.beginPath();
      c.ellipse(u, v, r * (1 + 5 * p), r * (1 + 2 * p), 0, 0, tau);
      c.strokeStyle = ink;
      c.lineWidth = r * 0.11 * (1 - p);
      c.stroke();
    }
  }
  c.restore();
}

function aurora(t, level) {
  if (reduced || level <= 0.6) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const power = clamp((level - 0.6) / 0.2);
  for (let i = 0; i < 4; i++) {
    const ink = ['#47ebff', '#728eff', '#d275ff', '#8efadd'][i];
    const g = c.createLinearGradient(0, 0, 0, H * 0.48);
    g.addColorStop(0, ink + '00');
    g.addColorStop(0.55, ink);
    g.addColorStop(1, ink + '00');
    c.fillStyle = g;
    for (let k = 0; k < 88; k++) {
      const u = k / 88;
      const y = H * (0.19 + 0.08 * Math.sin(u * 8 + t * 0.75 + i * 0.48) + 0.05 * Math.cos(u * 14 - t * 0.4 + i * 0.7));
      c.globalAlpha = power * (0.08 + 0.085 * Math.sin(Math.PI * u)) * (0.85 + 0.15 * Math.sin(k * 17 + t));
      c.fillRect(u * W, -5, W / 88 + 1, y + 5);
    }
  }
  c.restore();
}

// On slow devices shed pixel work before it can delay touch processing.
// The field stays in CSS coordinates, including when the backing store shrinks.
let lastPaint = 0,
  pressure = 0,
  limited = false;

// A window into the actual incoming district opens behind the playable layer.
function gateway({ gate, age, hybrid }, still) {
  const progress = clamp(1 + age / 1.6);
  const alpha = clamp((age + 1.6) * 3) * clamp(1 - age / 0.65);
  const image = gate.view;
  const size = Math.hypot(X, H * 0.57);
  const radius = still ? size : V * 0.1 + size * progress ** 3;
  c.save();
  c.translate(X, H * 0.43);
  // The destination seeps through the outgoing landscape before the cut.
  if (hybrid && image?.naturalWidth && age < 0) {
    const scale = Math.max(W / image.naturalWidth, H / image.naturalHeight);
    c.save();
    c.globalAlpha = alpha * 0.48 * Math.sin(progress * Math.PI);
    c.globalCompositeOperation = 'screen';
    c.drawImage(
      image,
      (-image.naturalWidth * scale) / 2,
      -image.naturalHeight * scale * 0.43,
      image.naturalWidth * scale,
      image.naturalHeight * scale
    );
    c.restore();
  }
  c.globalAlpha = alpha;
  c.save();
  c.beginPath();
  c.arc(0, 0, radius, 0, tau);
  c.clip();
  if (image?.naturalWidth) {
    const scale = Math.max(W / image.naturalWidth, H / image.naturalHeight) * (still ? 1 : 1.18 - 0.18 * progress);
    c.drawImage(
      image,
      (-image.naturalWidth * scale) / 2,
      -image.naturalHeight * scale * 0.43,
      image.naturalWidth * scale,
      image.naturalHeight * scale
    );
  } else glow(0, 0, radius, '#57dfff', 0.78);
  c.restore();
  if (!still) {
    const rim = c.createConicGradient(progress * 2, 0, 0);
    ['#7dfcff', '#375cff', '#ff7cf6', '#fff6ae', '#7dfcff'].forEach((col, i) => rim.addColorStop(i / 4, col));
    c.globalCompositeOperation = 'lighter';
    if (age < 0) {
      c.save();
      for (let i = 0; i < 32; i++) {
        const f = (i * 0.618 - progress * 1.25 + 2) % 1;
        const far = radius + size * f * f;
        const len = size * 0.14 * f * (1 - f);
        c.rotate(2.4);
        c.beginPath();
        c.moveTo(far, 0);
        c.quadraticCurveTo(far + len, len * 0.31, far + len * 2, len * 1.9);
        c.lineWidth = V * 0.005 * (1 - f);
        c.strokeStyle = i % 2 ? '#92edff' : '#fe96ff';
        c.globalAlpha = alpha * (1 - f) * 0.63;
        c.stroke();
      }
      c.restore();
    }
    for (const [w, a] of [
      [0.13, 0.09],
      [0.064, 0.24],
      [0.019, 0.94],
    ]) {
      c.globalAlpha = alpha * a;
      ring(0, 0, radius, rim, V * w);
    }
    c.globalAlpha = alpha;
    ring(0, 0, radius, 'white', V * 0.005);
    for (let i = 0; i < 36; i++) {
      const a = (i * tau) / 36 + progress * 0.27;
      c.beginPath();
      c.arc(0, 0, radius + V * (i % 3 ? 0.025 : 0.043), a, a + (i % 3 ? 0.038 : 0.13));
      c.strokeStyle = rim;
      c.lineWidth = V * (i % 3 ? 0.004 : 0.01);
      c.stroke();
    }
  }
  c.restore();
}
export function render(
  t,
  notes,
  bursts,
  preview = false,
  beats,
  fx = [],
  spectrum,
  track,
  energy = { power: 0, extra: 0 },
  trails
) {
  W = energy.viewportWidth || innerWidth;
  H = energy.viewportHeight || innerHeight;
  X = W / 2;
  Y = 0.366 * H;
  V = Math.min(W, H);
  // A direct Atelier launch has no countdown to initialise the 3D context.
  if (!prepared && energy.viewportWidth && (energy.cosmos || energy.symphony)) prepareGame(false,false,!!energy.cosmos);
  polished=!reduced && prism.complete && prism.naturalWidth===2048 && document.getElementById('quality').value!=='lite';
  const local = energy.scene?.local ?? t;
  const wall = performance.now();
  const elapsed = wall - lastPaint;
  lastPaint = wall;
  if (!preview && elapsed < 1000) {
    pressure = Math.min(24, Math.max(0, pressure + (elapsed > 55 ? 3 : elapsed < 28 ? -1 : 0)));
    if (pressure >= 18) limited = true;
    if (pressure === 0) limited = false;
  }
  const scale = Math.min(limited ? 1 : 1.7, devicePixelRatio, (limited ? 920 : 1800) / Math.max(W, H));
  if (canvas.width !== Math.round(W * scale) || canvas.height !== Math.round(H * scale)) {
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
  }
  c.setTransform(scale, 0, 0, scale, 0, 0);
  const fullTurn=!preview && !energy.pilot && barrelWorld(track) && (immersive() || energy.boss?.mode==='immersive');
  if (!preview && reduced && !fullTurn) energy = { ...energy, fixed: document.getElementById('autoMotion').value === 'off' };
  if (!preview && (!reduced||fullTurn)) {
    const mode = fullTurn ? 'immersive' : energy.pilot ? 'stable' : energy.boss?.mode ?? document.getElementById('autoMotion').value;
    const automatic = choreography(local, beats, energy.boss?.motionFx ?? fx, track, mode);
    const steady = mode === 'stable' || mode === 'off';
    const gestureScale = mode === 'soft' ? 0.05 : 1;
    energy = {
      ...energy,
      ...automatic,
      fullTurn,
      steady,
      fixed: mode === 'off',
      roll: steady ? 0 : automatic.bank + (fullTurn
        ? stageAngle(notes,t) + .18*Math.tanh(energy.roll ?? 0)
        : gestureScale * (energy.roll ?? 0) + (energy.boss?.roll ?? 0)),
      dive: steady ? 0 : automatic.dive + gestureScale * (energy.dive ?? 0) + (energy.boss?.dive ?? 0),
      opening: steady ? 0 : Math.max(automatic.opening, energy.opening ?? 0),
    };
  }
  if (!preview && !reduced) {
    let impact = 0,
      resonance = -1;
    for (const b of bursts) {
      const age = t - b.time;
      if (!b.hit || age < 0 || age > 0.45) continue;
      if (b.note.resonant) resonance = age;
      if (!b.accompaniment && b.note.value === 1) impact = Math.max(impact, clamp(1 - age / 0.28) ** 2);
    }
    energy = { ...energy, impact, resonance };
  }
  if (energy.scene?.gate && energy.scene.age < 0 && !reduced && !energy.steady) {
    energy.pull = clamp(1 + energy.scene.age / 1.6) ** 2;
  }
  document.getElementById('calderaScene').hidden = track!=='myboy' || !caldera || !!energy.viewportWidth;
  const robots=track==='roboticdancebattle' && factory;
  document.getElementById('factoryScene').hidden=!robots || !!energy.viewportWidth;
  if(robots || (track==='myboy' && caldera)){
    const mode = fullTurn ? 'immersive' : reduced ? 'off' : energy.boss?.mode ?? document.getElementById('autoMotion').value;
    const turn = fullTurn ? (energy.spin ?? 0) + energy.roll : mode==='soft' ? energy.roll : 0;
    (robots||caldera)(c,W,H,local,mode,limited,energy.viewportWidth,turn,energy.rift);
    const shade=c.createLinearGradient(0,0,0,H);
    shade.addColorStop(0,'#06092135');
    shade.addColorStop(.33,'#06092118');
    shade.addColorStop(.68,'#06092193');
    shade.addColorStop(1,'#06092180');
    c.fillStyle=shade;c.fillRect(0,0,W,H);
  } else portal(local, beats, fx, preview, spectrum, track, energy, notes);
  if (!preview && !energy.symphony && spectrum?.lights && !energy.fixed && !energy.pilot) skyline(spectrum.lights, local, energy);
  if (energy.pilot || energy.live) return;
  if(!robots&&track!=="myboy"&&energy.boss)pulseCity(c,W,H,t,energy.boss,energy.trance,reduced);
  if (energy.scene?.gate) gateway(energy.scene, energy.fixed || reduced);
  else {
    const cue=fx.find(e=>e.type==='portal'&&t>=e.time-1.6&&t<e.time+.65);
    if(cue)gateway({gate:{},age:t-cue.time},energy.fixed||reduced);
  }
  if (!energy.steady) rush(t, Math.max(energy.power, clamp(((energy.trance ?? 0) - 0.66) * 3)));
  if (preview) {
    c.save();
    c.translate(0, H * (W < H ? -0.24 : W / H < 1.6 ? -0.29 : -0.075));
    for (const side of [-1, 1]) ball({ time: t, side, kind: side < 0 ? 'tap' : 'cut' }, t, true);
    c.restore();
    return;
  }
  if (energy.points) {
    c.save();

    touchWaves(energy, local, spectrum);
    c.restore();
    if (!energy.fusion) return;
  }
  const depth = energy.trance ?? 0;
  if (!reduced && depth > 0.2) {
    const high = band(spectrum, local, 2);
    c.save();
    c.globalAlpha = clamp((depth - 0.2) * 5) * (0.36 + 0.52 * high);
    for (let i = 0; i < 36; i++) {
      const offset = ((i * 0.61803) % 1) * W * 0.24;
      const y = H * (1 - ((i * 0.371 + t * 0.089) % 1));
      glow(
        i % 2 ? offset : W - offset,
        y,
        (2 + high * 5) * (1 + 0.5 * clamp((depth - 0.8) * 5)),
        i % 3 ? '#aafaff' : '#ffc4ff',
        0.92
      );
    }
    c.restore();
  }
  aurora(t, depth);
  if (!reduced) {
    const held = notes.find(n => n.resonant && !n.done && n.id != null);
    if (held) {
      const { x, y, r } = target(W, H, held, t);
      c.save();
      c.globalAlpha = 0.44 * clamp((t - held.time) / 0.32);
      const shade = c.createRadialGradient(x, y, r, x, y, 5 * r);
      shade.addColorStop(0, '#02052500');
      shade.addColorStop(1, '#020525');
      c.fillStyle = shade;
      c.fillRect(0, 0, W, H);
      c.restore();
    }
  }
  echoes(bursts, t, depth);
  linkHits(bursts, t);
  const density = notes.reduce((sum, n) => sum + clamp((0.88 - Math.abs(n.time - t - 0.25)) * 4), 0);
  if (density > 2) {
    for (const n of notes) {
      const fade = clamp((0.91 - Math.abs(n.time - t - 0.26)) * 4);
      if (!fade) continue;
      const { x, y, r } = target(W, H, n, t);
      c.save();
      c.globalAlpha = 0.66 * fade * clamp(density - 2);
      const shade = c.createRadialGradient(x, y, r * 0.85, x, y, r * 2.7);
      shade.addColorStop(0, '#00031e');
      shade.addColorStop(1, '#00031e00');
      c.fillStyle = shade;
      c.fillRect(x - 3 * r, y - 3 * r, r * 6, r * 6);
      c.restore();
    }
  }
  const assistance = document.getElementById('guidance').value;
  if (assistance !== 'pulse') {
    const hand = notes[0]?.hand;
    if (notes[0]?.quad) quadPads(notes, t);
    else if (hand) {
      const next = notes.find(n => !n.done);
      if (!next?.path || next.time - t >= 0.85)
        for (const lane of [0, 1, 2]) {
          const { x, y, r } = rail(W, H, hand, lane);
          ring(x, y, r * 1.07, '#b1ebff70', 1.5);
        }
    } else
      for (const side of [-1, 1]) {
        const next = notes.find(n => n.side === side && !n.done);
        if (next?.kind === 'flow' && next.id != null) continue;
        const { x, y, r } =
          next?.kind === 'flow' && next.time - t < (next.approach ?? 1.65)
            ? target(W, H, next, next.time)
            : geometry(W, H, side);
        ring(x, y, r * 1.07, '#b1ebff60', 1.5);
      }
  }
  const queue = priorities(notes, t);
  const pads = new Map();
  if (assistance !== 'pulse')
    for (const [n, rank] of queue) {
      const dest = target(W, H, n, n.time);
      const key = Math.round(dest.x) + ',' + Math.round(dest.y);
      if (pads.has(key)) {
        pads.get(key).repeat = true;
        continue;
      }
      pads.set(key, { n, rank });
      const ink = orbInk(n);
      const active = rank === 1;
      const { x, y, r } = dest;
      c.save();
      const approach = clamp(1 - (n.time - t) / (n.approach ?? 1.65));
      c.globalAlpha = clamp(approach * 6) * (active ? 1 : 0.55);
      if (active) glow(x, y, r * 1.5, ink, 0.14 + 0.22 * approach);
      // The timing circle takes over the rim as it closes.
      c.globalAlpha *= active ? 1 - cueState(n, t).alpha : 1;
      ring(x, y, r * 1.12, '#03081eb0', 4);
      ring(x, y, r * 1.12, ink, active ? 2.5 : 1.5);
      c.restore();
    }
  // Draw the closing ring behind the gesture glyph, especially for slices.
  for (const { n, rank } of pads.values()) if (rank === 1) cue(n, t);
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    if (n.done || n.time - t > (n.approach ?? 1.65)) continue;
    if(n.straight || n.figure) figure(n,t);
    else if (n.kind === 'flow' && n.id != null) flow(n, t, energy.power);
    if (n.kind !== 'flow' || n.id == null) ball(n, t, false, energy.power, n.id != null ? 1 : (queue.get(n) ?? 0), depth);
  }
  for (const n of notes) if (n.back && t <= n.back.time) sliceWake(n,t);
  duetHint(notes, t);
  ribbons(trails, Math.max(energy.power, depth * 2));

  for (const b of bursts) {burst(b, t);culmination(b,t);}
  if (assistance === 'numbers') for (const { n, rank, repeat } of pads.values()) orderBadge(n, rank, repeat);
}

export function previewWorld({track,beats,fx,spectrum}, t) {
  if(track==='myboy'||track==='roboticdancebattle')return false;
  if (reduced || document.getElementById('quality').value === 'lite') return false;
  if (!prepared) prepareGame();
  const m = music(t, beats, fx);
  m.menu = true;
  m.energy = {steady:true,power:0,extra:0};
  m.chapter = chapterAt(track,t,beats,fx);
  m.bass = band(spectrum,t,0);
  return voyage(track,t,innerWidth,innerHeight,beats,fx,m,band(spectrum,t,1),band(spectrum,t,2));
}
