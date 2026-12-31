"""Private source check. Run with the directory holding both ZIPs as argument.
Requires FFmpeg, NumPy and SciPy. Reads the archives in memory, writes no files.
"""
from pathlib import Path
import hashlib, json, subprocess, sys
from zipfile import ZipFile
import numpy as np
from scipy.signal import correlate

root = Path(__file__).resolve().parents[1] / 'tracks/myboy'
data = json.loads((root / 'sync.json').read_text())
master = (root / 'music.mp3').read_bytes()
assert hashlib.sha256(master).hexdigest() == data['master']['sha256']
source = Path(sys.argv[1])
archives = {}
for name, sha in data['sources'].items():
    path, = source.rglob(name)
    assert hashlib.sha256(path.read_bytes()).hexdigest() == sha
    archives[name] = path

with ZipFile(archives['My Boy MIDI.zip']) as z:
    assert len(z.namelist()) == len(data['midi'])
    for name in z.namelist():
        raw = z.read(name)
        # 0xff 0x51 0x03 is the file's literal tempo meta-event prefix.
        assert raw[:4] == b'MThd'
        assert int.from_bytes(raw[12:14], 'big') == data['alignment']['ppq']
        assert raw.count(bytes.fromhex('ff5103')) == data['alignment']['tempoEventsPerFile']

rate = 12000
def decode(encoded):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-vn', '-ac', '1',
                          '-ar', str(rate), '-f', 'f32le', '-'],
                         check=True, input=encoded, stdout=subprocess.PIPE)
    return np.frombuffer(out.stdout, '<f4')

ref = decode(master)
mix = np.zeros_like(ref)
with ZipFile(archives['My Boy Stems.zip']) as z:
    assert len(z.namelist()) == 10
    for name in z.namelist():
        pcm = decode(z.read(name))
        n = min(len(ref), len(pcm))
        mix[:n] += pcm[:n]

print('Window start (s) | summed stem lag (ms) | normalized correlation')
for start in (8, 30, 55, 74, 106, 128, 161, 179):
    a = start * rate
    b = a + rate * 5
    corr = correlate(mix[a-rate:b+rate], ref[a:b], mode='valid')
    offset = int(np.argmax(corr)) - rate
    scale = np.linalg.norm(ref[a:b]) * np.linalg.norm(mix[a+offset:b+offset])
    lag = offset * 1000 / rate
    print(f'{start:16d} | {lag:20.3f} | {corr.max()/scale:.4f}')
    assert abs(lag + data['alignment']['audioStemShiftMs']) < 1
