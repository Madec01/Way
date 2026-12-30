import numpy as np,subprocess as sp,json
def samples(f):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',f,'-ar','12000','-ac','1','-f','f32le','-']),dtype='<f4')
a=samples('tracks/finalbattle/music.mp3')
b=samples('docs/choir81/traversee.mp4')
result=[]
for t in [183.658,194.248,223.808,247.36]:
 start=round(t*12000)
 j=round((t-183.658)*12000)
 x=b[j:j+4800]
 y=a[start-1800:start+6600]
 delta=int(np.argmax(np.correlate(y,x,'valid')))-1800
 coeff=np.corrcoef(x,a[start+delta:start+delta+4800])[0,1]
 result.append(dict(master=t,delta_ms=delta/12,correlation=round(float(coeff),5)))
print(json.dumps(result,indent=2))
