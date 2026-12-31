"""Measure dialogue on the original master and optional local stems, without storing audio."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import numpy as np


def decode(path):
    pcm = subprocess.check_output([
        'ffmpeg', '-loglevel', 'error', '-i', str(path), '-vn', '-f', 'f32le', '-'
    ])
    return np.frombuffer(pcm, '<f4').reshape(-1, 2)


def level(samples):
    return f'{10 * np.log10(1e-12 + np.mean(samples * samples)):.2f}'


def verify(path, expected):
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Empreinte inconnue pour {path.name}')


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('stems', type=Path)
parser.add_argument('midi', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1] / 'tracks' / 'roboticdancebattle'
score = json.loads((root / 'sync.json').read_text())
master = root / 'music.mp3'
verify(master, score['master']['sha256'])
verify(args.stems, score['sources']['Robotic Dance Battle Stems.zip'])
verify(args.midi, score['sources']['Robotic Dance Battle MIDI.zip'])
audio = decode(master)
if audio.shape != (9062400, 2):
    raise ValueError('Longueur du master inattendue')
print('Décodage stéréo', audio.shape)
# Only raw MP3 stems need this trim. The 40 Hz envelopes are already aligned.
trim = -score['alignment']['stemShiftSamplesAt48000']
with TemporaryDirectory() as temp, ZipFile(args.stems) as archive:
    tracks = []
    for name in ['0 Lead Vocals.mp3', '3 Bass.mp3', '2 Drums.mp3']:
        path = archive.extract(name, temp)
        tracks.append(decode(path)[trim:].mean(axis=1))

print('ms début,fin,L,R,mono,Lead Vocals,Bass,Drums (RMS dBFS)')
for start, end in [
    (72775, 73425), (73575, 74250), (74262, 74362), (74730, 74830),
    (111000, 111450), (111450, 111950), (139560, 141630), (156025, 156480),
    (170850, 171300), (185675, 186195)
]:
    window = slice(start * 48, end * 48)
    left, right = audio[window].T
    print(start, end, level(left), level(right), level((left + right) * .5),
          *(level(t[window]) for t in tracks), sep=',')
