"""Rebuild visual envelopes from the unmodified master. Run at repository root."""
import hashlib, json, subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter,sosfilt

folder=Path('assets/entrance')
source=folder/'first-pulse.mp3'
sha=hashlib.sha256(source.read_bytes()).hexdigest()
assert sha=='b1477555f36a61edf2db53944032457aedee647f333ef856345897a6cf1e86a3'
pcm=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(source),'-ar','24000','-ac','1','-f','f32le','-']),'<f4')
def energy(lo,hi):
    y=sosfilt(butter(3,[lo,hi],fs=24000,btype='bandpass',output='sos'),pcm)
    y=np.pad(y*y,(60,120-len(y)%120+60))
    return np.sqrt(y.reshape(-1,120).mean(axis=1))
bands=[energy(a,b) for a,b in [(32,120),(120,500),(500,2500),(2500,10000)]]
t=np.arange(0,len(pcm)/24000,.05)
def scale(a):
    return np.clip(a/np.percentile(a,99.7),0,1)
def rises(x):
    delta=np.maximum(0,x-gaussian_filter1d(x,14))
    pulse=np.zeros_like(delta)
    for i in range(1,len(x)):
        pulse[i]=max(delta[i],pulse[i-1]*.945)
    return scale(pulse)
signals=[scale(gaussian_filter1d(x,w)) for x,w in zip(bands,[7,15,6,4])]
signals.extend([rises(bands[0]),rises(bands[-1])])
frames=np.rint(np.array([a[::10][:len(t)] for a in signals]).T*255).astype(int)
assert frames.shape==(7197,6)
cues=dict(edges=0,turn=2.56,approach=5.53,lock=7.55,echoes=[7.68,7.79],tunnel=11.36,rush=17.79,letters=[18.63,18.75,18.86,18.98],title=18.98,answers=[26.59,26.95,27.31,34.21],build=41.83,trance=49.44)
data=dict(sha256=sha,duration=len(pcm)/24000,hz=20,cuesSec=cues,channels=['low32_120Hz','body120_500Hz','mid500_2500Hz','high2500_10000Hz','lowRise','brightRise'],frames=frames.tolist())
(folder/'first-pulse-motion.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print(data['duration'],frames.shape)
for s in [7.55,*cues['letters'],26.59,34.21,41.83,49.44]:
    print(s,'strongest rise ±60ms',*[round((np.argmax(np.diff(x[round(s*200)-12:round(s*200)+13]))-11)/200+s,3) for x in bands])
for s in [95,110,156,171,217,240,346]:
    print(s,'low rise means',frames[(s-6)*20:(s+6)*20,4].reshape(6,40).mean(axis=1).round())
