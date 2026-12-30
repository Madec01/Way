"""Final Battle Drop. Run from repo root with the private stems directory as argument."""
import json, sys, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, find_peaks
from scipy.ndimage import gaussian_filter1d

def envelope(role, band):
    source = Path(sys.argv[1]) / ('Final Battle Drop ('+role+').mp3')
    raw = subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(source),'-ac','1','-ar','12000','-f','f32le','-'])
    samples = np.frombuffer(raw,'<f')
    filtered = sosfilt(butter(3,band,'bandpass',fs=12000,output='sos'),samples)
    return np.sqrt(np.mean(filtered[:len(samples)//120*120].reshape(-1,120)**2,axis=1))

def voice(role):
    rms = envelope(role, (160,3600))
    db = 20*np.log10(1e-8 + rms/np.percentile(rms,99.5))
    # Suppress bleed while keeping quiet syllables within a sung phrase.
    shape = np.clip((db+27)/26,0,1)**1.55
    return np.rint(gaussian_filter1d(shape,2.2)[::4]*255).astype('uint8').tolist()

low = envelope('Drums',(36,122))
low /= np.percentile(low,99.8)
rise = gaussian_filter1d(low,1.3,order=1)
hits = find_peaks(rise, distance=17, height=.036, prominence=.05)[0]
kicks = [[int(i),int(min(1,low[i:i+8].max())*255)] for i in hits if low[i:i+8].max()>.17]
score = dict(kicks=kicks, lead=voice('Vocals'),choir=voice('Backing Vocals'))
print(len(kicks),kicks[:12])
for start in range(0,248,8):
    print(start,sum(start<=i/100<start+8 for i,v in kicks),*[round(np.mean(score[k][start*25:(start+8)*25])) for k in ('lead','choir')])
Path('tracks/finalbattle/choir.json').write_text(json.dumps(score,separators=(',',':'))+'\n')
