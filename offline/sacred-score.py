"""Final Battle Drop • python offline/sacred-score.py /private/extracted-stems

Uses the project's aligned MIDI index from offline/finalbattle.py. Only
interpolable 25 Hz actuator controls are exported; no audio or MIDI files.
"""
import base64
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d

ROOT = Path(__file__).resolve().parents[1] / 'tracks/finalbattle'
INDEX = json.loads((ROOT / 'instruments.json').read_text())
SOURCES = {s['id']: s for s in INDEX['sources']}
MASTER = INDEX['audio']
HZ = 100
N = round(HZ * MASTER['duration'])


def verify(path, expected):
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Incompatible source: {path.name}')


def layer(name):
    """Align amplitude and note motions in the time reference of the master."""
    source = SOURCES[name]
    path = Path(sys.argv[1]) / ('Final Battle Drop (' + source['instrument'] + ').mp3')
    verify(path, source['sha256'])
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                   '-ac', '1', '-ar', '12000', '-f', 'f32le', '-'])
    y = np.frombuffer(raw, '<f4')
    rms = np.sqrt(np.mean(np.pad(y, (0, -len(y) % 120)).reshape(-1, 120)**2, axis=1))
    # Avoid amplifying near-silence on the sparse Keyboard and Woodwinds tracks.
    peak = max(.002, np.percentile(rms[rms > .001], 95))
    amp = np.clip((rms / peak - .035) * 1.15, 0, 1)**.65
    amp = np.interp(np.arange(N) - HZ * source['offset'], np.arange(len(amp)), amp, left=0, right=0)

    strike, weight, heights = np.zeros((3, N))
    midi = SOURCES[name + '-midi']
    for e in midi['events']:
        if name == 'drums' and e['pitch'] in (35, 36):
            continue  # Kicks belong to choir.json.
        i = max(0, round(HZ * (e['time'] + midi['offset'])))
        if i >= N:
            continue
        j = min(N, max(i + 6, round(HZ * (e['end'] + midi['offset']))))
        power = (.4 + .6 * e['importance']) * max(amp[max(i - 3, 0):i + 9])
        strike[i] = max(strike[i], power)
        weight[i:j] += power
        heights[i:j] += power * np.clip((e['pitch'] - 35) / 45, 0, 1)
    # A short anticipatory wind-up, followed by a slower mechanical release.
    x = np.arange(-38, 39)
    profile = np.exp(-.5 * (x / np.where(x < 0, 2.4, 10.5))**2)
    attack = np.minimum(1, np.convolve(strike, profile, mode='same') * 1.5)
    return amp, attack, weight, heights


def generate():
    verify(ROOT / 'music.mp3', MASTER['sha256'])
    rows = {}
    weights, contours = np.zeros((2, N))
    for role, name, blur in [('bass', 'bass', 12), ('brass', 'brass', 7),
                             ('strings', 'strings', 14), ('piano', 'keyboard', 3),
                             ('synth', 'synth', 6), ('air', 'fx', 25),
                             ('woodwind', 'woodwinds', 8)]:
        amp, attack, weight, heights = layer(name)
        mix = .65 if role == 'piano' else .23
        rows[role] = gaussian_filter1d((1 - mix) * amp + mix * attack, blur)
        if role in ('synth', 'strings', 'woodwind'):
            # Balance dense synth chords against solo instrumental voices.
            strength = amp / np.maximum(1, weight)
            weights += strength * weight
            contours += strength * heights
    rows['melody'] = (gaussian_filter1d(contours, 16) + .025) / (gaussian_filter1d(weights, 16) + .05)
    aux, strikes, _, _ = layer('percussion')
    _, snare, _, _ = layer('drums')
    # Mechanical escapement has a small deadband against stem bleed.
    pulse = np.maximum(.4 * aux + .6 * strikes, .72 * snare)
    rows['percussion'] = gaussian_filter1d(np.maximum(0, pulse - .03) / .97, 3)
    packed = {key: base64.b64encode(np.rint(values[::4] * 255).astype('uint8')).decode()
              for key, values in rows.items()}
    score = dict(version=1, master=MASTER['sha256'], duration=MASTER['duration'],
                 hz=HZ // 4, channels=packed)
    (ROOT / 'sacred.json').write_text(json.dumps(score, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    generate()
