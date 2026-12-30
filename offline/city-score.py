"""Boss 1 • python offline/city-score.py STEM_DIRECTORY Boss1-stems-midi.analysis.json

Compile the instrumental signals missing from V75. Never package the source
recordings, the transcription or the private analysis as part of this score.
"""
import base64
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.ndimage import gaussian_filter1d

ROOT = Path(__file__).resolve().parents[1] / 'tracks/boss1'
FOLDER = Path(sys.argv[1])
INDEX = json.loads(Path(sys.argv[2]).read_text())
SOURCES = {s['id']: s for s in INDEX['sources']}
MASTER = json.loads((ROOT / 'normal.rift.json').read_text())['audio']
HZ = 100
T = np.arange(int(np.ceil(MASTER['duration'] * HZ))) / HZ


def verify(path, expected):
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Incompatible audio file {path.name}')


def notes(part, kind='note'):
    return [e for e in SOURCES[part]['events'] if e['type'] == kind]


def stem(part):
    s = SOURCES['mp3-' + ('lead-vocals' if part == 'vocals' else part)]
    path, = FOLDER.glob('* ' + s['instrument'] + '.mp3')
    verify(path, s['sha256'])
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                   '-ar', '12000', '-ac', '1', '-f', 'f32le', '-'])
    audio = np.frombuffer(raw, '<f4')
    rms = np.sqrt(np.mean(np.pad(audio, (0, -len(audio) % 120)).reshape(-1, 120)**2, axis=1))
    # Apply the MP3 trim in the analysis (−23 ms) exactly once.
    amp = np.interp((T - s['offset']) * HZ, np.arange(len(rms)), rms, left=0, right=0)
    ceiling = max(.001, np.percentile(amp, 99.8))
    return np.clip((amp/ceiling - .019) * 1.1, 0, 1)**.68


def performance(part, smoothing):
    amp = stem(part)
    events = notes(part)
    offset = SOURCES[part]['offset']
    low, high = np.percentile([n['pitch'] for n in events], [8, 92])
    attack, weights, contours = np.zeros((3, len(T)))
    for n in events:
        start = max(0, round((n['time'] + offset) * HZ))
        if start >= len(T):
            continue
        end = max(start + 6, round((n['end'] + offset) * HZ))
        strength = (.45 + .55*n['intensity']) * max(amp[max(0,start-3):start+10])
        attack[start] = max(attack[start], strength)
        weights[start:end] += strength
        contours[start:end] += strength * np.clip((n['pitch'] - low) / max(1, high - low), 0, 1)

    # A short preparation before a note, followed by a longer mechanical decay.
    a = np.arange(-34, 35)
    transient = np.convolve(attack, np.exp(-.5 * (a / np.where(a<0, 2, 8))**2), mode='same')
    mix = .7 if part == 'keyboard' else .25
    energy = gaussian_filter1d((1-mix)*amp + mix*np.minimum(1, transient * 1.5), smoothing)
    pitch = (gaussian_filter1d(contours, 17) + .015) / (gaussian_filter1d(weights, 17) + .03)
    return energy, pitch


def compile_score():
    verify(ROOT / 'music.mp3', INDEX['audio']['sha256'])
    if MASTER['sha256'] != INDEX['audio']['sha256']:
        raise ValueError('Master mismatch')
    strings, contour = performance('strings', 7)
    synth, lead = performance('synth', 5)
    keys, _ = performance('keyboard', 2)
    lead_voice, _ = performance('vocals', 7)
    choir, _ = performance('backing-vocals', 10)
    # The harp opens as the strings climb, then relaxes at phrase boundaries.
    deploy = np.zeros_like(T)
    for phrase in notes('strings', 'phrase'):
        a, b = phrase['time'], phrase['end']
        u = np.clip((T-a+.14)/min(1.3, (b-a)*.48), 0, 1)
        v = np.clip((b+.51-T)/.85, 0, 1)
        deploy = np.maximum(deploy, u*v)
    deploy = gaussian_filter1d(deploy*(.4 + contour*.46 + strings*.25), 13)
    # The two streets trade the active brass phrase, crossing gently at the join.
    answer = np.zeros_like(T)
    for i, phrase in enumerate(notes('brass', 'phrase')):
        answer[T>=phrase['time']] = i%2
    channels = dict(strings=strings, pitch=contour, keyboard=keys, synth=synth,
                    voice=np.maximum(lead_voice, choir), deploy=deploy,
                    answer=gaussian_filter1d(answer, 9), leadPitch=lead)
    packed = {k: base64.b64encode(np.rint(255*np.clip(v[::4], 0, 1)).astype('uint8')).decode()
              for k,v in channels.items()}
    result = dict(version=1, master=MASTER['sha256'], duration=MASTER['duration'],
                  hz=25, channels=packed)
    (ROOT / 'city-motion.json').write_text(json.dumps(result, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    compile_score()
