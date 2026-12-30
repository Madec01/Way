import os,json,numpy as np
from PIL import Image,ImageDraw
from math import *
models=json.load(open('tracks/boss1/city.json'))
b=open('tracks/boss1/city.bin','rb').read()
d=models['director']
k=d['count']
data=np.frombuffer(b,dtype=[('p','3<i2'),('n','3i1'),('m','u1'),('g','u1'),('a','u1')],count=k,offset=d['start'])
p=np.c_[data['p']*.001,np.ones(k)]
groups=data['g']
indices=np.frombuffer(b,dtype='<u2',count=d['length'],offset=d['start']+12*k).reshape(-1,3)
palette=np.array([list(bytes.fromhex(c)) for c in '273449 eb8547 ffbf6c 0c1222 bb303a 61edff 617991 ebdbb3 ff3248 588d9e'.split()])
m=palette[data['m'][indices[:,0]]]
def pose(s):
    out=[]
    for r in d['rigs']:
        f=r['frames']
        u=s.get(r['channel'],0)*(len(f)-1)
        l=floor(u)
        a=np.array(f[l])
        z=np.array(f[min(len(f)-1,l+1)])
        mat=np.r_[a+(z-a)*(u-l),[0,0,0,1]].reshape(4,4)
        if r['parent']>=0:mat=out[r['parent']]@mat
        out.append(mat)
    return np.einsum('ijk,ik->ij',np.array(out)[groups],p)[:,:3]

from itertools import product
lo=np.ones(3)*100;hi=-lo
miny=100;minaxis=100
def height(P,edge):
 q=P[indices]
 a=q[:,:,0]
 inside=(np.abs(a)<=edge)
 vert=q[:,:,1][inside].min()
 prev=np.roll(q,1,1)
 for x in (-edge,edge):
  crossing=(a<x)!=(prev[:,:,0]<x)
  v1,v2=q[crossing],prev[crossing]
  interp=(v2[:,1]-v1[:,1])*(x-v1[:,0])/(v2[:,0]-v1[:,0])+v1[:,1]
  vert=min(vert,interp.min())
 return vert
steps=0
for spread,conduct,call,pre,co in product((0,.5,1),[0,.62,.8,1],(0,1),(0,1),(0,1)):
 s=dict(spread=spread,conduct=conduct,call=call,prepare=pre,coda=co,head=co,fan=call,chest=pre,bass=spread,gaze=conduct)
 w=pose(s)
 lower,upper=w.min(0),w.max(0)
 lo=np.minimum(lo,lower);hi=np.maximum(hi,upper)
 miny=min(miny,height(w,2.6));minaxis=min(minaxis,height(w,0))
 steps+=1
print('Director • independent pose test',steps)
print('Spread [0, .5, 1], conduct [0,.62,.8,1], call [0,1], prepare [0,1], coda [0,1]')
print('Head follows coda, fan follows call, chest follows prepare, bass follows spread, gaze follows conduct')
print('sampled bounds',lo,hi,'min axial clearance',minaxis,'min throughout 5.2m wide corridor',miny)
assert miny>2.5
