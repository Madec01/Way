import os,json,numpy as np
from pathlib import Path
src=Path(__file__).parent/'bases'
sk=json.loads((src/'default.mhskel').read_text())
wt=json.loads((src/'default_weights.mhw').read_text())['weights']
V=[];groups={}; UV=[];Fuv=[]
for l in open(src/'base.obj'):
 p=l.split()
 if not p:continue
 if p[0]=='v':V.append(list(map(float,p[1:])))
 if p[0]=='vt':UV.append(list(map(float,p[1:])))
 if p[0]=='g':group=groups.setdefault(p[1],[])
 if p[0]=='f':
  group.append([int(i.split('/')[0])-1 for i in p[1:]])
  if group is groups['body']:Fuv.append([int(i.split('/')[1])-1 for i in p[1:]])
V=np.array(V)
def delta(name):
 d=np.zeros_like(V)
 a=np.loadtxt(src/(name+'.target'));d[a[:,0].astype(int)]=a[:,1:];return d
def get(i):
 p=V.copy()
 for typ,v in zip(['caucasian','african','asian'],[(.78,.07,.15),(.12,.83,.05),(.17,.05,.78)][i]):
  p+=delta(typ+'-female-young')*v
 m=(.27,.64,.14)[i]
 p+=delta('universal-female-young-maxmuscle-averageweight')*m
 return p
if __name__=='__main__':
 p=get(0)
 print(p[:13380].min(0),p[:13380].max(0),len(p))
 for k in ['root','head','jaw','neck01','neck03','shoulder01.L','eye.L','wrist.L','upperarm01.L','lowerarm01.L','spine01','spine05','oris01','oris02','oris05','upperleg01.L','foot.L']:
  b=sk['bones'][k];print(k,b['parent'],*[p[sk['joints'][b[a]]].mean(0).round(3) for a in ('head','tail')])
 print([(k,len(v))for k,v in groups.items() if not k.startswith('joint')])
 for n in ('mouth-open','eye-left-closure'):
  d=delta(n);print(n,d.min(0),d.max(0))
 print('body',max(max(f)for f in groups['body']),list(wt.items())[0][1][:2])
def setup(i):
 p=get(i)
 def j(b):return p[sk['joints'][sk['bones'][b]['head']]].mean(0)
 sy=4.46-j('upperarm01.L')[1]
 p[:,1]=(p[:,1]+8.2)*(12.66/(12.66-sy))-8.2
 p[:,0]*= [1,1.005,1.01][i]
 return p
