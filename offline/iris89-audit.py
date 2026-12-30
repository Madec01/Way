"""Diagnostic local, sans transfert du stem. L'argument est le MP3 Drums aligné."""
import subprocess
import sys
import numpy as np
from scipy.signal import butter, sosfilt

rate = 8000
audio = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1],
                                 '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'])
bass = sosfilt(butter(4, [35, 130], fs=rate, btype='bandpass', output='sos'),
               np.frombuffer(audio, '<f4'))
for t in [83.638, 84.07783, 84.11996, 89., 97.86463, 103.38175, 104.776]:
    power = np.mean(bass[int(t*rate):int((t+.1)*rate)]**2)
    print(f'{t:9.5f} s  {10*np.log10(1e-10 + power):5.1f} dBFS')
