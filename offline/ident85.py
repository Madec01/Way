"""Original stereo air, pressure and fracture effects. No input samples."""
import numpy as np
from scipy.signal import butter,sosfilt
import subprocess
sr=44100
rng=np.random.default_rng(85)
t=np.arange(round(8.6*sr))/sr
def wind(lo,hi):
    f=butter(3,[lo,hi],fs=sr,btype='bandpass',output='sos')
    x=sosfilt(f,rng.standard_normal(t.size))
    return x/x.std()
def cloud(at,width):
    return np.exp(-((t-at)/width)**2)
def strike(at,decay):
    x=np.maximum(t-at,0)
    return (1-np.exp(-x/.004))*np.exp(-x/decay)
# A single pressure front, common to both channels.
core=wind(36,88)*(.033+.11*cloud(3.9,.76)+.07*cloud(6,1.3))
for at,gain in [(1.08,.38),(5.24,.82)]:
    x=np.maximum(t-at,0)
    core+=gain*strike(at,.53)*(.68*np.sin(2*np.pi*(39*x+4.4*(1-np.exp(-23*x))))+.25*wind(68,194))
channels=[]
for side in [-1,1]:
    sweep=wind(280,1900)*(.042*cloud(.88+side*.13,.47)+.095*cloud(4.79-side*.14,.42))
    dust=wind(3500,10400)*(.018*cloud(2.4,.95)+.034*cloud(5.11,.12)+.035*strike(5.24,1.35))
    for at in rng.uniform(5.27,6.18,26):
        dust+=wind(2100,8400)*strike(at,.013)*rng.uniform(.012,.065)
    air=wind(95,460)*(.06*cloud(1.13,.37)+.087*cloud(4.54+side*.18,.49)+.11*strike(5.24,1.12))
    x=core+sweep+dust+air
    for lag in [.083,.193,.322]:
        n=int((lag+side*.012)*sr)
        x[n:]+=x[:-n]*.16
    channels.append(x)
audio=np.array(channels).T*np.minimum(1,np.minimum(t/.43,(8.6-t)/1.2))[:,None]
audio*=.76/np.abs(audio).max()
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','192k','rift-pressure.mp3'],input=audio.astype('<f4').tobytes(),check=True)
