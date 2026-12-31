"""Add absolute-time performance alongside the original 12s Blender étude."""
from pathlib import Path
import struct,json,sys
D=Path(__file__).parent.resolve()
sys.path.insert(0,str(D))
import animate as a
from animate import m
import numpy as np
from mathutils import Quaternion
def generate(i):
 data=json.loads((D/('performance%d.json'%i)).read_text())
 def dance(t,i):
  x=max(0,t*100);k=int(x);r=data[k];s=data[min(len(data)-1,k+1)]
  u=x-k
  return (r[0] if r[1] and not s[1] else s[0] if not r[1] else r[0]+u*(s[0]-r[0])),r[1]+u*(s[1]-r[1])
 dance.signals=lambda t:data[round(t*100)][6:9]
 m.init(i);a.setup()
 # 25 Hz, with 50 Hz sampling on the fastest passages.
 ts=list(range(0,20257,4))
 ts.extend(k for k in range(2,20256,4) if data[k][1]>.05 and abs(data[k+1][0]-data[k-1][0])>.17)
 ts.sort()
 frames={};moves=[]
 rest={k:a.axes[a.parents[k]].inverted()@v for k,v in a.axes.items() if a.parents[k]}
 rest['root']=Quaternion((1,0,0),-a.pi/2)@a.axes['root']
 for n,k in enumerate(ts):
  for key,val in a.calc(k/100,i,dance).items():
   if n==0:frames[key]=np.empty((len(ts),4),'f')
   q=rest[key]@val
   frames[key][n]=(q.x,q.y,q.z,q.w)
  pos=a.rest['root']+a.dr;moves.append((pos.x,pos.z,-pos.y))
  if n%1000==0:print(n,len(ts),flush=True)
 for key,r in frames.items():
  signs=np.cumprod(np.where((r[1:]*r[:-1]).sum(axis=1)<0,-1,1))
  r[1:]*=signs[:,None]
  if key.startswith('Hair'):
   # Remove single-sample shoulder contact impulses without filtering the head.
   seconds=np.array(ts)/100
   u=((seconds[1:-1]-seconds[:-2])/(seconds[2:]-seconds[:-2]))[:,None]
   for _ in range(2):
    middle=(1-u)*r[:-2]+u*r[2:]
    r[1:-1]=.69*r[1:-1]+.31*middle
    r/=np.maximum(1e-6,np.linalg.norm(r,axis=1,keepdims=True))
  assert np.all(np.abs(np.linalg.norm(r,axis=1)-1)<1e-4)
 for suffix in ('','-Lite'):
  tag=m.names[i]+suffix
  raw=(D/'out'/(tag+'.glb')).read_bytes()
  size=struct.unpack_from('<I',raw,12)[0]
  g=json.loads(raw[20:20+size])
  g['nodes'][g['scenes'][g['scene']]['nodes'][0]]['name']=m.names[i]
  b=bytearray(raw[28+size:])
  def store(x,kind,typ):
   while len(b)%4:b.append(0)
   v={'buffer':0,'byteLength':x.nbytes,'byteOffset':len(b)}
   b.extend(x.tobytes());ix=len(g['bufferViews']);g['bufferViews'].append(v)
   acc={'componentType':typ,'bufferView':ix,'count':len(x),'type':kind}
   if typ==5122:acc['normalized']=True
   if x.ndim==1:acc.update(min=[float(x.min())],max=[float(x.max())])
   g['accessors'].append(acc);return len(g['accessors'])-1
  times=store(np.array(ts,'<f')/100,'SCALAR',5126)
  anim={'name':'MyBoy','samplers':[],'channels':[]}
  def channel(j,path,d):
   anim['channels'].append({'sampler':len(anim['samplers']),'target':{'node':j,'path':path}})
   anim['samplers'].append({'input':times,'output':d,'interpolation':'LINEAR'})
  for j,node in enumerate(g['nodes']):
   key=node['name']
   if key=='root':channel(j,'translation',store(np.array(moves,'<f'),'VEC3',5126))
   if key in frames:
    r=frames[key]
    channel(j,'rotation',store(np.rint(r*32767).astype('<i2'),'VEC4',5122))
   if 'mesh' in node and g['meshes'][node['mesh']].get('extras',{}).get('targetNames'):
    assert g['meshes'][node['mesh']]['extras']['targetNames']==['Sing','Round','Blink','Fierce']
    channel(j,'weights',store(np.array([data[k][2:6]for k in ts],'<f').ravel(),'SCALAR',5126))
  assert len(anim['channels'])==len(frames)+2
  g['animations'][0]['name']='Scene_99s'
  g['animations'].insert(0,anim)
  root=g['scenes'][g['scene']]['nodes'][0]
  for child in list(g['nodes'][root]['children']):
   if 'mesh' in g['nodes'][child]:
    g['nodes'][root]['children'].remove(child)
    g['scenes'][g['scene']]['nodes'].append(child)
  g['buffers'][0]['byteLength']=len(b)
  js=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode()
  js+=b' '*(-len(js)%4)
  buf=struct.pack('<4sIII4s',b'glTF',2,len(js)+len(b)+28,len(js),b'JSON')+js+struct.pack('<I4s',len(b),b'BIN\0')+b
  (D/'models').mkdir(exist_ok=True)
  (D/'models'/(tag+'.glb')).write_bytes(buf)
  print(tag,len(buf))
if __name__=='__main__':
 for i in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else range(3)):generate(int(i))
