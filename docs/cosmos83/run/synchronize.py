from pathlib import Path
import numpy as np,subprocess as sp,json
def samples(f):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',f,'-ar','12000','-ac','1','-f','f32le','-']),dtype='<f4')
a=samples('tracks/attraction2/music.mp3')
for name,begin,times in [('pilot',96.9585,[97.86262,103.864,108.452]),('full',0,[1,56.076,103.864,147.968,164.282]),('conjunction',48,[48.5,56.076,72]),('rupture',88,[90,103.864,120]),('bloom',134,[137,147.968,164.282])]:
 p='docs/cosmos83/'+name+'.mp4'
 if not Path(p).exists():continue
 b=samples(p)
 result=[]
 for t in times:
  start=round(t*12000)
  j=round((t-begin)*12000)
  x=b[j:j+4800]
  y=a[start-1800:start+6600]
  delta=int(np.argmax(np.correlate(y,x,'valid')))-1800
  coeff=np.corrcoef(x,a[start+delta:start+delta+4800])[0,1]
  result.append(dict(master=t,delta_ms=delta/12,correlation=round(float(coeff),5)))
  assert abs(delta)<120 and coeff>.9,(name,t,delta,coeff)
 print(name,json.dumps(result,indent=2))
