"""Generate Boss 1 LIVE from the ten approved local exports, not their analysis."""
import hashlib
import json
import subprocess as sp
import sys
from pathlib import Path

import numpy as np
from scipy.signal import correlate

RATE = 48000
GROUPS = [
    ('drums', 'Rythme', [2, 5]),
    ('bass', 'Basse', [3]),
    ('lead', 'Synthé', [7]),
    ('keys', 'Cuivres', [4, 9]),
    ('strings', 'Cordes', [6]),
    ('air', 'Voix & FX', [0, 1, 8]),
]
NAMES = ['Lead Vocals', 'Backing Vocals', 'Drums', 'Bass', 'Keyboard',
         'Percussion', 'Strings', 'Synth', 'Other', 'Brass']
ROOT = Path(__file__).resolve().parents[1] / 'tracks/boss1'
OUT = ROOT / 'live'
MASTER = ROOT / 'music.mp3'
# Measured common encoder delay. Preserve the relative phase of all ten files.
TRIM = 1105


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def decode(path):
    raw = sp.check_output(['ffmpeg', '-v', 'error', '-i', path, '-ar', str(RATE),
                           '-ac', '2', '-f', 'f32le', '-'])
    return np.frombuffer(raw, '<f4').reshape(-1, 2)


def spans(audio):
    # Skip only long near-silences. Keep the absolute number of the first frame.
    hop = RATE // 10
    x = np.pad(audio, ((0, -len(audio) % hop), (0, 0)))
    hits = np.where(np.max(abs(x.reshape(-1, hop * 2)), axis=1) > .00025)[0]
    for part in np.split(hits, np.where(np.diff(hits) > 60)[0] + 1):
        if len(part):
            yield max(0, int(part[0] - 3) * hop), min(len(audio), int(part[-1] + 4) * hop)


def export(path, x):
    sp.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(RATE),
            '-i', '-', '-map_metadata', '-1', '-bitexact', '-c:a', 'libopus',
            '-b:a', '128k', '-vbr', 'on', '-application', 'audio', path],
           input=x.astype('<f4').tobytes(), check=True)
    y = decode(path)
    if len(x) != len(y):
        raise ValueError(f'Length mismatch: {path}')
    return y


def main(directory):
    OUT.mkdir(exist_ok=True)
    master = decode(MASTER)
    frames = len(master)
    groups = []
    mix = np.zeros_like(master)
    pos = np.zeros_like(master)
    neg = np.zeros_like(master)
    for key, name, indices in GROUPS:
        group = np.zeros_like(master)
        for i in indices:
            y = decode(directory / f'{i} {NAMES[i]}.mp3')
            if not TRIM <= len(y) - frames < RATE // 20:
                raise ValueError(f'Unexpected length for source {i}')
            group += y[TRIM:TRIM + frames]
        clips = []
        rendered = np.zeros_like(group)
        for start, end in spans(group):
            path = OUT / f'{key}-{len(clips)}.ogg'
            segment = group[start:end]
            ramp = np.linspace(0, 1, RATE // 100)[:, None]
            segment[:len(ramp)] *= ramp
            segment[-len(ramp):] *= ramp[::-1]
            rendered[start:end] = export(path, segment)
            clips.append(dict(file=path.name, start=start, frames=end-start, sha256=digest(path)))
        print(key, len(clips), round(float(np.max(abs(rendered))), 3), flush=True)
        if not clips:
            raise ValueError(f'Silent group: {key}')
        groups.append(dict(id=key, name=name, clips=clips))
        mix += rendered
        pos += np.maximum(rendered, 0)
        neg -= np.minimum(rendered, 0)
    # Worst independent gain combination at each sample and channel.
    bound = float(max(pos.max(), neg.max())) * 1.35
    gain = min(float(np.std(master) / np.std(mix)), .94 / bound)
    print('gain', gain, 'bound', bound * gain, 'peak', abs(mix).max() * gain)
    print('RMS', np.std(master), np.std(mix * gain))
    for a, b in zip(np.array_split(master, 3), np.array_split(mix, 3)):
        l, r = a.mean(axis=1), b.mean(axis=1)
        offset = int(correlate(l, r, method='fft').argmax()) - len(r) + 1
        print('lag in frames', offset, 'correlation', np.corrcoef(l, r)[0, 1])
        if abs(offset) > 8:
            raise ValueError('Check master and export origin')
    report = dict(version=1, master=digest(MASTER), sampleRate=RATE, frames=frames,
                  gain=round(gain, 6), groups=groups)
    (OUT / 'manifest.json').write_text(json.dumps(report, indent=2, ensure_ascii=False)+'\n')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
