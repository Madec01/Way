import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Session, target, directionAngle } from './orbs.js';
import { validateNotes } from './atelier.js';
import { band } from './spectrum.js';
import { outputTime, suggestDelay } from './sync.js';
for (const track of ['boss1', 'boss3', 'mywork', '28012022', 'desert3', 'attraction2', 'evi6', 'zen']) {
  const read = name => readFileSync('tracks/' + track + '/' + name);
  const sha = createHash('sha256').update(read('music.mp3')).digest('hex');
  const analysis = JSON.parse(read('analysis.json'));
  const refs = new Map([...analysis.notes, ...analysis.accents, ...analysis.phrases].map(n => [n.id, n]));
  test(track + ' • V30 difficulty increases with and without assistance', () => {
    const charts = ['accessible', 'normal', 'expert', 'rift'].map(key => {
      const chart = JSON.parse(read('v30/' + key + '.rift.json'));
      assert.equal(chart.difficulty, key);
      assert.equal(chart.edition, 30);
      if (key !== 'rift') assert.ok(chart.notes.length > JSON.parse(read(key + '.rift.json')).notes.length);
      return chart;
    });
    for (const [solo, hand] of [[false, 'quad'], [true, 'quad'], [true, 1]]) {
      let count = 0;
      for (const chart of charts) {
        const run = new Session(chart.notes, undefined, chart.difficulty, solo, null, hand);
        assert.ok(run.notes.length > count);
        count = run.notes.length;
      }
    }
    const notes = charts.at(-1).notes;
    assert.ok(notes.some((n, i) => n.time === notes[i-1]?.time));
    assert.ok(notes.some(n => n.kind === 'flow' && notes.some(m => m.time > n.time && m.time < n.end && m.side !== n.side)));
  });
  for (const key of ['accessible', 'normal', 'expert', 'rift', 'reference','solo/accessible','solo/normal','solo/expert','solo/rift']) {
    if (key === 'reference' && track !== 'boss1') continue;
    const solo=key.startsWith('solo/');
    const chart = JSON.parse(read((key === 'reference' || solo ? '' : 'v30/') + key + '.rift.json'));
    if(solo)test(track+' '+key+' • dedicated Solo retains authored notes and isolated ribbons',()=>{
      const original=JSON.parse(read('v30/'+chart.difficulty+'.rift.json'));
      const prior=new Session(original.notes,undefined,chart.difficulty,true);
      assert.equal(chart.arrangement,'solo');
      assert.ok(chart.notes.length>=prior.notes.length);
      assert.equal(new Session(chart.notes,undefined,chart.difficulty,true).notes.length,chart.notes.length);
    });
    test(track + " " + key + ' • identity, provenance, independent hands and spatial limits', () => {
      assert.equal(chart.audio.sha256, sha);
      assert.equal(chart.track, track);
      if(!solo){assert.equal(chart.spectrum.rgb.length % 3, 0);
      assert.ok(Math.abs(chart.spectrum.rgb.length / 3 * chart.spectrum.step - chart.audio.duration) < .03);}
      assert.equal(validateNotes(chart.notes, chart.audio.duration, chart.difficulty, chart.bpm), '');
      for (const n of chart.notes) {
        const e = refs.get(n.sourceId);
        assert.ok(e);
        assert.ok(n.time === e.time || e.segments?.some(s => s.time === n.time));
        if (n.kind === 'flow') {
          for (const [i, p] of n.path.entries()) {
            assert.ok(p.x > 0.08 && p.x < 0.92 && p.y > 0.15 && p.y < 0.89 && (p.x - 0.5) * n.side > 0.08);
            if (i) {
              const a = n.path[i - 1];
              assert.ok(Math.hypot(p.x - a.x, p.y - a.y) / (p.time - a.time) < 0.56);
            }
          }
        }
      }
    });
    test(track + ' ' + key + ' • Flow solo reserves both thumbs and separates the next arrival', () => {
      const {notes} = new Session(chart.notes, undefined, chart.difficulty, true);
      const flows = notes.filter(n => n.kind === 'flow');
      assert.ok(flows.length);
      for (const f of flows) {
        for (const n of notes) {
          if (n === f) continue;
          const gap = n.side === f.side ? .8 : .55;
          assert.ok(n.end <= f.time - gap || n.time >= f.end + gap);
          if (n.time > f.end) assert.ok(n.time - n.approach >= f.end - .0001);
        }
      }
    });
    for (const fps of [30, 60, 120])
      test(track + " " + key + ' • ' + fps + ' fps, complete chart', () => {
        simulate(chart, fps, solo, 0, chart.notes.length);
      });
  }
}
test('Output timestamps and latency fallback, start / middle / end', () => {
  for (const t of [0, 73.7, 147.45]) {
    const now = performance.now() + 1;
    assert.ok(Math.abs(outputTime({ getOutputTimestamp: () => ({ contextTime: t, performanceTime: now }) }, now + 30) - t - 0.03) < 1e-8);
    assert.ok(Math.abs(outputTime({ currentTime: t + 0.08, outputLatency: 0.08 }, performance.now()) - t) < 0.003);
  }
});
test('Tunnel • absolute playback, independent low/mid/high channels and decay', () => {
  const spectrum = {step: .025, rgb: [0,0,0,255,0,0,0,128,255]};
  assert.equal(band(spectrum, .025, 0), 1);
  assert.equal(band(spectrum, .025, 2), 0);
  assert.equal(band(spectrum, .05, 2), 1);
  assert.equal(band(spectrum, .05, 1), 128 / 255);
  assert.equal(band(spectrum, .05, 0), .81);
  assert.equal(band(spectrum, 1, 0), 0);
  assert.equal(band(spectrum, .025, 0), 1);
});

test('One-touch calibration • require a consistent offset, ignore outliers', () => {
  const taps = [75, 82, 80, 85, 270, 73, 79, 81];
  assert.equal(suggestDelay(taps.slice(1), 0), null);
  assert.equal(suggestDelay(taps, 0), 80);
  assert.equal(suggestDelay(taps, 80), null);
  assert.equal(suggestDelay([-80, 210, 230, -160, 190, 160, -130, -120], 0), null);
});

test('A stalled, invalid or missing output clock cannot trap the preroll', () => {
  for (const contextTime of [0, 3, 500, NaN, undefined]) {
    const now = performance.now();
    const audio = { currentTime: 6, outputLatency: .15, getOutputTimestamp: () => ({contextTime, performanceTime: now}) };
    assert.ok(Math.abs(outputTime(audio, now - 40) - 5.81) < .005);
  }
  for(const outputLatency of [-1, 200, Infinity, NaN]) {
    const audio = {currentTime: 4, outputLatency, getOutputTimestamp(){ throw Error('route change'); }};
    assert.ok(Math.abs(outputTime(audio) - 4) < .005);
  }
});
test('Use a consistent Bluetooth timestamp even for delayed input', () => {
  const now = performance.now();
  const audio = {currentTime: 5.46, outputLatency: .42, getOutputTimestamp: () => ({contextTime: 5, performanceTime: now})};
  assert.ok(Math.abs(outputTime(audio, now - 180) - 4.82) < 1e-8);
});

import {lesson, instruction} from './lesson.js';
import {markResonance} from './performance.js';
test('Boss 1 • guided Duo uses real attacks and a musical resonance',()=>{
 const chart=JSON.parse(readFileSync('tracks/boss1/v30/normal.rift.json'));
 const tutorial=lesson(chart);
 const s=new Session(tutorial.notes,undefined,tutorial.difficulty);
 markResonance(s.notes,chart.fx);
 assert.equal(tutorial.end,45);
 assert.equal(s.notes.length,18);
 assert.equal(s.notes.filter(n=>n.time===30.54).length,2);
 assert.equal(s.notes.find(n=>n.resonant).time,20.934);
 for(const n of s.notes)assert.ok(instruction(n.time)&&n.end<45);
});

function simulate(chart, fps, solo, hand, expected) {
  const size = { width: 844, height: 390 };
  const run = new Session(chart.notes, () => {}, chart.difficulty, solo, null, hand);
  if ([49,51,66,69,80,101].includes(chart.edition)) fitThumbs(run.notes, .87);
  const actions = [];
  for (const n of run.notes) {
    const point = t => target(size.width, size.height, n, t);
    const press = n.time - (n.kind === 'cut' ? 0.025 : 0);
    actions.push([
      press,
      () => {
        const { x, y, r } = point(n.time);
        run.press(n.side, press, n.side, x, y, r, size);
      },
    ]);
    if (n.kind === 'flow') {
      for (let t = n.time; t < n.end; t += 1 / fps) {
        const { x, y } = point(t);
        actions.push([t, () => run.move(n.side, t, x, y, 16)]);
      }
    }
    actions.push([
      n.end,
      () => {
        const { x, y } = point(n.end);
        if (n.kind === 'flow') run.move(n.side, n.end, x, y, 16);
        if (n.direction || n.finishDirection) {
          const a = directionAngle(n.direction || n.finishDirection);
          run.move(n.side, n.end, x + 40 * Math.cos(a), y + 40 * Math.sin(a), 16);
        }
        run.release(n.side, n.end);
      },
    ]);
  }
  actions.sort((a, b) => a[0] - b[0]);
  let j = 0;
  for (let f = 0; f <= Math.ceil((chart.clipEnd ?? chart.audio.duration) * fps); f++) {
    while (j < actions.length && actions[j][0] <= f / fps) actions[j++][1]();
    run.tick(f / fps);
  }
  assert.deepEqual(
    run.notes.filter(n => n.reason !== 'hit').map(n => [n.time, n.kind, n.reason]),
    []
  );
  assert.equal(run.best, expected);
}

const voyage = JSON.parse(readFileSync('tracks/boss1/voyage.rift.json'));
test('Boss 1 Voyage • private sources excluded, lighting covers the master', () => {
  assert.equal(voyage.audio.sha256, createHash('sha256').update(readFileSync('tracks/boss1/music.mp3')).digest('hex'));
  assert.equal(validateNotes(voyage.notes, voyage.audio.duration, 'normal', voyage.bpm), '');
  assert.equal(voyage.notes.length, 298);
  assert.equal(voyage.spectrum.lights.length, 2);
  for (const rgb of voyage.spectrum.lights) {
    assert.equal(rgb.length, Math.ceil(voyage.audio.duration * 10) * 3);
    assert.ok(rgb.every(v => Number.isInteger(v) && v >= 0 && v <= 255));
  }
  assert.doesNotMatch(JSON.stringify(voyage), /studio|sourceId|stemId|\.mid\b|\.mp3\b/);
});
for (const hand of ['quad', 0, -1, 1]) {
  for (const fps of [30, 60, 120]) {
    test('Boss 1 Voyage • ' + hand + ' • ' + fps + ' fps', () => {
      simulate(voyage, fps, true, hand, Number(hand) ? 216 : 298);
    });
  }
}

import { bossArrangement } from './boss1.js';
const book = JSON.parse(readFileSync('tracks/boss1/arrangements.json'));
test('V42 • private data, mismatched masters and incomplete books', () => {
  assert.doesNotMatch(JSON.stringify(book), /studio|sourceId|stemId|pitch|instrument|\.mid\b|\.mp3\b/);
  assert.throws(() => bossArrangement(voyage, {...book, sha256:'other'}, 'normal'));
  assert.throws(() => bossArrangement(voyage, book, 'unknown'));
});
test('V42 • guided hits and resonance follow the new timeline', () => {
  const guide=lesson(bossArrangement(voyage, book, 'normal'));
  const run = new Session(guide.notes,undefined,'accessible');
  markResonance(run.notes,guide.fx);
  assert.equal(run.notes.length,22);
  assert.equal(run.notes.filter(n=>n.time===22.489).length,2);
  assert.equal(run.notes.find(n=>n.resonant)?.time,31.735);
  assert.ok(instruction(31.735,42).includes('Perle'));
  simulate(guide,60,false,0,22);
});
for (const difficulty of ['accessible','normal','expert','rift']) {
  const level=bossArrangement(voyage,book,difficulty);
  for (const solo of [false,true]) {
    const notes=solo?level.soloNotes:level.notes;
    const label='V42 '+difficulty+(solo?' solo':' duo');
    test(label+' • hands, release and phrase spacing',()=>{
      assert.equal(validateNotes(notes,level.audio.duration,difficulty,level.bpm),'');
      assert.ok(notes.some(n=>n.kind==='flow'));
      if(solo)assert.equal(new Session(notes,undefined,difficulty,true).notes.length,notes.length);
      if(difficulty==='accessible')assert.ok(notes.every((n,i)=>!i||n.time>notes[i-1].end));
      if(difficulty==='rift')assert.ok(notes.some((n,i)=>n.kind==='cut'&&notes[i-1]?.kind==='cut'&&notes[i-1].time===n.time));
    });
    for(const hand of solo?[0,'quad',-1,1]:[0,'quad']){
      for(const fps of [30,60,120])test(label+' • '+hand+' • '+fps+' fps',()=>{
        const expected=Number(hand)?new Session(notes,undefined,difficulty,true,null,hand).notes.length:notes.length;
        simulate({...level,notes},fps,solo,hand,expected);
      });
    }
  }
}

import {withLongFlows} from './long-flows.js';
const lines=JSON.parse(readFileSync('flow-lines.json'));
for(const [id,score] of Object.entries(lines)){
 const source=key=>JSON.parse(readFileSync('tracks/'+id+'/'+key+'.rift.json'));
 test('V43 • '+id+' • identical movement, both relays and continuous paths',()=>{
  assert.equal(score.sha,JSON.parse(readFileSync('tracks/'+id+'/analysis.json')).audio.sha256);
  for(const mode of ['left','twin','relayLeft','relayRight'])assert.ok(score.lines.some(l=>l.mode===mode));
  for(const l of score.lines){
   assert.ok(l.path.at(-1)[0]-l.path[0][0]>3);
   for(const [i,[t,x,y]] of l.path.entries()){
    assert.ok(x>=.15&&x<=.35&&y>.3&&y<.85);
    if(i){
     const [a,b,c]=l.path[i-1];
     assert.ok(t>a&&Math.hypot(x-b,y-c)/(t-a)<.47);
    }
   }
  }
 });
 for(const difficulty of ['accessible','normal','expert','rift',...(id==='boss1'?['voyage']:[])]){
  const level=id==='boss1'?difficulty==='voyage'?voyage:bossArrangement(voyage,book,difficulty):source('v30/'+difficulty);
  const extended=withLongFlows({...level,soloNotes:level.soloNotes??(difficulty==='voyage'?level.notes:source('solo/'+difficulty).notes)},lines);
  test('V43 • '+id+' '+difficulty+' • independent hands and solo',()=>{
   for (const notes of [extended.notes,extended.soloNotes])
     assert.equal(validateNotes(notes,level.audio.duration,level.difficulty,level.bpm),'');
   assert.ok(extended.soloNotes.every(n=>!n.duet||n.duet==='single'));
   assert.equal(new Session(extended.soloNotes,undefined,level.difficulty,true).notes.length,extended.soloNotes.length);
   for(const n of extended.notes.filter(n=>n.duet==='pass')){
    const next=extended.notes.find(x=>x.time===n.end&&x.side!==n.side);
    assert.equal(next.duet,'receive');
    assert.equal(next.path[0].y,n.path.at(-1).y);
   }
   for(const n of extended.notes.filter(n=>n.side<0&&n.duet==='twin')){
    const right=extended.notes.find(x=>x.side>0&&x.time===n.time);
    assert.equal(right.end,n.end);
    n.path.forEach((p,i)=>assert.deepEqual(right.path[i],{...p,x:p.x+.5}));
   }
  });
  if(id==='boss1')for(const hand of [0,'quad'])for(const fps of [30,60,120])
   test('V43 • '+difficulty+' '+hand+' '+fps+' fps',()=>simulate(extended,fps,false,hand,extended.notes.length));
 }
}

test('V43 • a relay allows overlapping thumbs and a late lift without a second score',()=>{
 const level=withLongFlows(bossArrangement(voyage,book,'normal'),lines);
 const pair=level.notes.filter(n=>n.duet==='pass'||n.duet==='receive').slice(0,2);
 const run=new Session(pair,undefined,'normal',false,null,'quad');
 const [a,b]=run.notes;
 const size={width:844,height:390};
 const touch=(n,t)=>{
   const p=target(844,390,n,t);
   run.press(n.side,t,n.side,p.x,p.y,p.r,size);
 };
 touch(a,a.time);
 for(const p of a.path)run.move(a.side,p.time,p.x*844,p.y*390);
 touch(b,b.time);
 run.tick(b.time+.01);
 assert.equal(a.reason,'hit');
 run.release(a.side,b.time+.3);
 for(const p of b.path)run.move(b.side,p.time,p.x*844,p.y*390);
 run.release(b.side,b.end);
 assert.equal(run.best,2);
 assert.equal(new Session([pair[0]]).notes[0].duet,'single');
});

test('Flow • smooth forward sweep on every built-in song, without altering timing or authored points', () => {
  for (const [track, score] of Object.entries(lines)) {
    const chart = JSON.parse(readFileSync('tracks/' + track + '/v30/normal.rift.json'));
    const snapshot = JSON.stringify(chart.notes);
    const { notes } = withLongFlows({ ...chart, soloNotes: chart.notes }, lines);
    assert.equal(JSON.stringify(chart.notes), snapshot);
    for (const { path } of score.lines) {
      assert.ok(notes.some(n => n.kind === 'flow' && n.time === path[0][0]));
      assert.ok(notes.some(n => n.kind === 'flow' && n.end === path.at(-1)[0]));
    }
    for (const n of notes.filter(n => n.kind === 'flow')) {
      const direction = Math.sign(n.path.at(-1).y - n.path[0].y);
      let lastSlope;
      for (let i = 1; i < n.path.length; i++) {
        const a = n.path[i-1], b = n.path[i];
        assert.ok((b.y - a.y) * direction > 0);
        const slope = (b.x - a.x) / (b.y - a.y);
        assert.ok(Math.abs(slope) <= .361);
        if (i > 1) assert.ok(Math.abs(slope - lastSlope) <= .421 * (b.time - n.path[i-2].time));
        lastSlope = slope;
      }
    }
  }
});

// V49 is already orchestrated. Replay the actual phone targets at every difficulty.
import { fitThumbs } from './boss-pulse.js';
const voices = JSON.parse(readFileSync('tracks/boss1/polyphony.json'));
for (const difficulty of Object.keys(voices.charts)) {
  const level = bossArrangement(voyage,voices,difficulty);
  for (const solo of [false,true]) {
    const notes = solo ? level.soloNotes : level.notes;
    const label='V49 '+difficulty+(solo?' Solo':' Duo');
    test(label+' • intro, sources, drops and independent voices',()=>{
      assert.equal(validateNotes(notes,level.audio.duration,difficulty,level.bpm),'');
      assert.equal(withLongFlows(level,lines)[solo?'soloNotes':'notes'],notes);
      assert.ok(notes.every(n=>n.instrument && n.sourceId && n.stemId));
      const intro=ns=>ns.find(n=>n.time===4.4685);
      const old=withLongFlows(bossArrangement(voyage,book,difficulty),lines);
      const first=intro(notes);
      assert.equal(first.side,-1);
      assert.equal(first.end,8.3756);
      assert.deepEqual(first.path.map(({time,x,y})=>({time,x,y})),intro(solo?old.soloNotes:old.notes).path);
      for(const time of [22.49,122.15]){
        const count=notes.filter(n=>n.kind==='tap'&&n.time===time).length;
        assert.equal(count,difficulty==='accessible'||(!solo&&time===22.49)?1:2);
      }
      const flows=notes.filter(n=>n.duet);
      const accompaniments=notes.filter(n=>!n.duet&&flows.some(f=>n.time>f.time&&n.time<f.end));
      if (solo || difficulty==='accessible')assert.equal(accompaniments.length,0);
      else assert.ok(accompaniments.length>=({normal:15,expert:24,rift:35})[difficulty]);
      const finale=flows.at(-1).path.map(p=>p.x);
      assert.ok(Math.max(...finale)-Math.min(...finale)>.047);
      for(const n of flows){
        const dir=Math.sign(n.path.at(-1).y-n.path[0].y);
        for(let i=1;i<n.path.length;i++){
          const a=n.path[i-1],b=n.path[i];
          assert.ok((b.y-a.y)*dir>0);
          assert.ok(Math.abs(b.x-a.x)<.09*(b.time-a.time));
        }
      }
    });
    for(const hand of solo?[0,'quad',-1,1]:[0,'quad']){
      for(const fps of [30,60,120]) test(label+' • '+hand+' • '+fps+' fps',()=>{
        const expected=Number(hand)?new Session(notes,undefined,difficulty,true,null,hand).notes.length:notes.length;
        simulate({...level,notes},fps,solo,hand,expected);
      });
    }
  }
}

import { ribbonAngle } from './ribbon.js';
const relaxed = JSON.parse(readFileSync('tracks/boss1/flow51.json'));
for (const difficulty of Object.keys(relaxed.charts)) {
  const level = bossArrangement(voyage, relaxed, difficulty);
  for (const solo of [false,true]) {
    const notes = solo ? level.soloNotes : level.notes;
    const label='V51 '+difficulty+(solo?' Solo':' Duo');
    test(label+' • clear hands, matched twins, continuous transfers',()=>{
      assert.equal(validateNotes(notes,level.audio.duration,difficulty,level.bpm),'');
      const flows=notes.filter(n=>n.kind==='flow');
      const original=voices.charts[difficulty][solo?'soloNotes':'notes'];
      assert.deepEqual(flows[0].path,original.find(n=>n.kind==='flow').path);
      assert.ok(notes.some(n=>n.time===122.15 && n.kind==='tap'));
      for(const f of flows) {
        assert.ok(!notes.some(n=>n.kind!=='flow' && n.end>f.time-.55 && n.time<f.end+.55));
      }
      const both=!solo && difficulty!=='accessible';
      const twins=flows.filter(n=>n.duet==='twin');
      assert.equal(twins.length,both?6:0);
      for(const a of twins){
        const b=twins.find(n=>n.time===a.time && n.side===-a.side);
        assert.equal(a.end,b.end);
        assert.deepEqual(a.path.map(p=>[p.time,p.y]),b.path.map(p=>[p.time,p.y]));
        assert.ok(a.path.every((p,i)=>Math.abs(Math.abs(b.path[i].x-p.x)-.5)<1e-5));
      }
      const passes=flows.filter(n=>n.duet==='pass');
      assert.equal(passes.length,both?2:0);
      for(const a of passes){
        const b=flows.find(n=>n.time===a.end && n.duet==='receive');
        assert.equal(b.side,-a.side);
        assert.equal(b.flowAxis,a.flowAxis);
        assert.equal(b.path[0].y,a.path.at(-1).y);
      }
    });
    for(const hand of solo?[0,'quad',-1,1]:[0,'quad']){
      const run=new Session(notes,undefined,difficulty,solo,null,hand);
      fitThumbs(run.notes,.87);
      test(label+' • arrows '+hand,()=>{
        for(const n of run.notes.filter(n=>n.kind==='flow')){
          for(const [w,h] of [[844,390],[390,844]]){
            const angle=ribbonAngle(w,h,n);
            if(!Number(hand)) assert.equal(angle,{left:Math.PI,right:0,up:-Math.PI/2,down:Math.PI/2}[n.flowAxis]);
            let p=target(w,h,n,n.time);
            for(const knot of n.path.slice(1)){
              const q=target(w,h,n,knot.time);
              assert.ok((q.x-p.x)*Math.cos(angle)+(q.y-p.y)*Math.sin(angle)>0);
              p=q;
            }
          }
        }
      });
      for(const fps of [30,60,120]) test(label+' • '+hand+' • '+fps+' fps',()=>{
        simulate({...level,notes},fps,solo,hand,Number(hand)?run.notes.length:notes.length);
      });
    }
  }
}

for (const mode of ['accessible', 'normal', 'expert', 'rift', 'voyage','orbit']) {
  const title = mode === 'voyage' ? mode : 'v30/' + mode;
  const level = JSON.parse(readFileSync(mode==='orbit'?'tracks/attraction2/voyage.rift.json':'tracks/finalbattle/' + title + '.rift.json'));
  for (const [label, notes] of [['solo', level.soloNotes], ['duo', level.notes]]) {
    test('Voyages V66 • ' + mode + ' • ' + label, () => {
      assert.equal(validateNotes(notes, level.audio.duration, level.difficulty, level.bpm), '');
      for (const f of level.fx.filter(f => f.type === 'drop')) assert.ok(notes.some(n => n.time === f.time));
      for (const [fps, hand] of [[30, 0], [60, 'quad'], [120, 0]])
        simulate({ ...level, notes }, fps, label === 'solo', hand, notes.length);
    });
  }
}

import { instrumentalArrangement } from './boss1.js';
for (const id of ['boss1','attraction2','finalbattle']) {
  const read = name => JSON.parse(readFileSync('tracks/'+id+'/'+name+'.json'));
  const world = read('voyage.rift'), book = read('voices');
  for (const key of ['notes','soloNotes']) {
    let count = 0;
    for (const mode of ['accessible','normal','expert','rift','voyage']) {
      const level = instrumentalArrangement(world,book,mode);
      const notes = level[key];
      const previous = count;
      count = notes.length;
      test('V'+book.edition+' '+id+' '+key+' '+mode, () => {
        if(mode!=='voyage')assert.ok(notes.length>previous);
        assert.equal(validateNotes(notes,level.audio.duration,level.difficulty,level.bpm),'');
        for(const f of level.fx.filter(f=>f.type==='drop'))
          assert.ok(notes.some(n=>Math.abs(f.time-n.time)<.04));
        if(id==='boss1') assert.equal(notes.find(n=>n.kind==='flow').time,4.4685);
        const short=notes.filter(n=>['tap','cut'].includes(n.kind));
        assert.ok(short.filter(n=>n.midiId).length>short.length*.6);
        const start={boss1:43,attraction2:125,finalbattle:183}[id];
        assert.ok(short.filter(n=>n.time>=start&&n.time<start+8&&n.motif).length>=4);
        for(const [fps,hand] of [[30,'0'],[60,'quad'],[120,'0']])
          simulate({...level,notes},fps,key==='soloNotes',hand,notes.length);
      });
    }
  }
}

const calderaBook = JSON.parse(readFileSync('tracks/myboy/voices.json'));
const calderaWorld = JSON.parse(readFileSync('tracks/myboy/voyage.rift.json'));
for (const mode of ['accessible','normal','expert','rift','voyage']) {
  const level = instrumentalArrangement(calderaWorld,calderaBook,mode);
  for (const solo of [true,false]) {
    const notes = solo ? level.soloNotes : level.notes;
    test('My Boy • '+mode+' • '+(solo?'solo':'duo')+' • performance intégrale',()=>{
      assert.equal(validateNotes(notes,level.audio.duration,level.difficulty,level.bpm),'');
      for(const drop of level.fx.filter(f=>f.type==='drop')) assert.ok(notes.some(n=>n.time===drop.time));
      for(const [fps,hand] of [[30,0],[60,'quad'],[120,0]])
        simulate({...level,notes},fps,solo,hand,notes.length);
    });
  }
}
