"""Boss 1 • python offline/orchestra.py STEM_DIRECTORY Boss1-stems-midi.analysis.json"""
import json, sys, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, find_peaks
from scipy.ndimage import gaussian_filter1d

def envelope(role, band):
    source = Path(sys.argv[1]) / (role+'.mp3')
    raw = subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(source),'-ac','1','-ar','12000','-f','f32le','-'])
    samples = np.frombuffer(raw,"<f")[276:1769676]
    filtered = sosfilt(butter(3,band,'bandpass',fs=12000,output='sos'),samples)
    return np.sqrt(np.mean(filtered[:len(samples)//120*120].reshape(-1,120)**2,axis=1))

# Same encoder trim as live-boss1.py, resampled from 48 to 12 kHz.
root = Path('tracks/boss1')
analysis = json.loads(Path(sys.argv[2]).read_text())
assert analysis['audio']['sha256']==json.loads((root/'analysis.json').read_text())['audio']['sha256']
notes = {s['id']:[e for e in s['events'] if e['type']=='note'] for s in analysis['sources']}
def norm(x):
    return np.clip(x/np.percentile(x,99.9),0,1)
def curve(x):
    return np.rint(255*gaussian_filter1d(norm(x),2)[::4]).astype(int).tolist()

low = norm(envelope('2 Drums',(36,110)))
hits = find_peaks(gaussian_filter1d(low,1.3,order=1),distance=16,height=.035)[0]
kicks=[]
for i in hits:
    force=low[i:i+9].max()
    if force<.18:continue
    attack=i
    while attack>i-6 and low[attack-1]>.08:attack-=1
    kicks.append([int(attack),round(255*force)])

# Coalesce layered MIDI notes; reserve low transients for the cones.
strikes=[]
for part,name in [('drums','2 Drums'),('percussion','5 Percussion')]:
    mid=norm(envelope(name,(155,4750)))
    for e in notes[part]:
        i=round(e['time']*100)
        power=mid[i:i+7].max()
        if e['pitch'] in (35,36) or power<.009 or any(abs(i-k)<7 for k,_ in kicks):continue
        strikes.append([i,round(255*min(1,power**.5+e['intensity']))])
drums=[]
for i,p in sorted(strikes):
    if drums and i-drums[-1][0]<11:drums[-1][1]=max(p,drums[-1][1])
    else:drums.append([i,p])
score=dict(master=analysis['audio']['sha256'],kicks=kicks,drums=drums,
           brass=curve(envelope('9 Brass',(105,4200))),bass=curve(envelope('3 Bass',(36,175))),
           valves=[[round(n['time']*100),round(n['end']*100),int(n['pitch'])] for n in notes['brass']])
for i in range(0,148,5):
    print(i,*[sum(i<=k/100<i+5 for k,_ in a) for a in [kicks,drums]],max(score['brass'][25*i:25*i+125]))
(root/'orchestra.json').write_text(json.dumps(score,separators=(',',':'))+'\n')
