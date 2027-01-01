const $ = id => document.getElementById(id);
// Track the mapping between the performance and audio timelines, never
// average the taps themselves. Shared by frame, calibration and pointer calls.
const mappings = new WeakMap();
export function outputTime(audio, timestamp, now = performance.now()) {
  if (!Number.isFinite(timestamp)) timestamp = now;
  // Some devices refresh performanceTime while contextTime stays frozen.
  // Compare both clocks at the same instant, independently of touch-event age.
  const head = audio.currentTime;
  if (audio.state && audio.state !== 'running') {
    mappings.delete(audio);
    return head;
  }
  const latency = audio.outputLatency;
  const delay = Number.isFinite(latency) && latency >= 0 && latency <= 1 ? latency : 0;
  let stamp;
  try {
    stamp = audio.getOutputTimestamp?.();
  } catch {
    // The output may be temporarily unavailable during a device change.
  }
  const previous = mappings.get(audio);
  const context = stamp?.contextTime;
  const changedAt = previous && previous.context === context ? previous.changedAt : now;
  let measured = head - delay;
  const age = now - stamp?.performanceTime;
  if (now - changedAt < 100 && stamp?.performanceTime > 0 && Math.abs(age) < 500 && Number.isFinite(stamp.contextTime)) {
    const output = stamp.contextTime + age / 1000;
    const lag = head - output;
    // Allow Bluetooth buffering and render-quantum jitter. A valid output
    // position cannot keep falling behind playback or lead it by seconds.
    if (!Number.isFinite(head) || (lag >= -0.08 && lag <= Math.max(0.35, delay + 0.15))) {
      measured = output;
    }
  }
  const elapsed = (now - previous?.now) / 1000;
  let position = measured;
  if (elapsed >= 0 && elapsed < 0.5 && Math.abs(head - previous.head - elapsed) < 0.12) {
    const predicted = previous.position + elapsed;
    const error = measured - predicted;
    // Keep a single anomalous sample from moving the whole frame. Even
    // persistent changes converge without a backwards jump during play.
    const limit = 0.08 * elapsed;
    position = predicted + Math.min(limit, Math.max(-limit, error * -Math.expm1(-elapsed / 0.14)));
  }
  mappings.set(audio, { now, head, position, context, changedAt });
  return position + (timestamp - now) / 1000;
}
export function settings(audio, clock) {
  const dialog = $('settings'),
    tuning = $('tuning'),
    anchor = tuning.nextElementSibling;
  const volume = $('volume'),
    delay = $('delay');
  const visual = $('visual');
  visual.value = localStorage.riftVisual ?? 0;
  visual.oninput = () => {
    localStorage.riftVisual = visual.value;
    $('visualMs').textContent = visual.value + ' ms';
  };
  visual.oninput();
  volume.value = localStorage.riftVolume ?? 85;
  volume.oninput = () => {
    localStorage.riftVolume = volume.value;
    clock.volume = Number(volume.value) / 100;
  };
  volume.oninput();
  let sources = [],
    timer,
    first,
    offsets,
    used,
    result;
  function stop() {
    clearTimeout(timer);
    for (const osc of sources) osc.stop();
    sources = [];
    $('tapPad').hidden = true;
  }
  function reset() {
    stop();
    $('apply').hidden = true;
    $('advice').textContent = 'Utilise le casque ou le haut-parleur prévu pour jouer.';
  }
  $('options').onclick = () => {
    $('settingsBody').append(tuning);
    tuning.hidden = false;
    reset();
    dialog.showModal();
  };
  dialog.onclose = () => {
    reset();
    anchor.before(tuning);
  };
  $('done').onclick = () => dialog.close();
  $('reset').onclick = () => {
    reset();
    delay.value = 0;
    delay.oninput();
    visual.value = 0;
    visual.oninput();
  };
  $('calibrate').onclick = async () => {
    reset();
    await audio.resume();
    if (!dialog.open) return;
    $('tapPad').scrollIntoView?.({ block: 'nearest' });
    first = audio.currentTime + 0.85;
    offsets = [];
    used = new Set();
    $('advice').textContent = 'Écoute deux clics, puis frappe huit fois au rythme du son.';
    $('tapPad').hidden = false;
    $('tapPad').scrollIntoView({ block: 'nearest' });
    for (let i = 0; i < 12; i++) {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        at = first + i * 0.65;
      osc.frequency.value = 960;
      gain.gain.setValueAtTime(0.14, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(at);
      osc.stop(at + 0.055);
      sources.push(osc);
    }
    timer = setTimeout(() => {
      stop();
      $('advice').textContent = 'Pas assez de frappes. Relance le test.';
    }, 8800);
  };
  $('tapPad').onpointerdown = e => {
    const elapsed = outputTime(audio, e.timeStamp) - first,
      i = Math.round(elapsed / 0.65);
    if (i < 2 || i > 11 || used.has(i)) return;
    used.add(i);
    offsets.push(1000 * (elapsed - i * 0.65));
    $('tapPad').textContent = offsets.length + ' / 8';
    if (offsets.length === 8) {
      stop();
      offsets.sort((a, b) => a - b);
      result = Math.max(-250, Math.min(350, Math.round((offsets[3] + offsets[4]) / 10) * 5));
      $('advice').textContent =
        'Décalage proposé • ' +
        result +
        ' ms' +
        (offsets[6] - offsets[1] > 100 ? ' · Frappes irrégulières, refais le test pour comparer.' : '');
      $('apply').hidden = false;
    }
  };
  $('apply').onclick = () => {
    delay.value = result;
    delay.oninput();
    reset();
    $('advice').textContent = 'Décalage enregistré.';
  };
  $('calibrate').addEventListener('click', () => {
    $('tapPad').textContent = 'Toucher à chaque clic';
  });
}

// Suggest only a repeatable bias. Each sample is relative to the calibration
// active at contact, so adjusting the slider never compounds an old correction.
export function suggestDelay(samples, current) {
  const values = samples.slice(-32).sort((a, b) => a - b);
  if (values.length < 8) return null;
  const median = list => (list[Math.floor(list.length / 2)] + list[Math.floor((list.length - 1) / 2)]) / 2;
  const center = median(values);
  const scatter = median(values.map(v => Math.abs(v - center)).sort((a, b) => a - b));
  const result = Math.max(-250, Math.min(350, Math.round(center / 5) * 5));
  if (scatter > 55 || Math.abs(result - current) < Math.max(20, scatter)) return null;
  return result;
}
