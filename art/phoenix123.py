"""Blender 4.3.2 • blender -b -t 2 -P art/phoenix123.py
Rebuild only V123 assets. Pose coordinates follow the shared Phoenix authoring axes.
"""
from pathlib import Path
import sys,struct,json
from math import sin,cos,pi,tau
import bpy as b
from mathutils import Vector as V
sys.path.insert(0,str(Path(__file__).parent))
import phoenix as base
from phoenix import S, D, ROOT

def mantle(r):
 # Overlapping shoulder coverts continue past the player's line of sight.
 if r.name=='Wings':
  r.cur='root'
  for s in (-1,1):
   r.pipe([(2.81*s,-5.1,1.08),(2.64*s,-6,1.3),(2.87*s,-8.7,3.8),(3.36*s,-11,6.6)],[.38,.42,.45,.52],base.carbon,0,8)
   for i in range(6):
    q=i/5
    a=((3.19-.53*q)*s,-10+4.4*q,5.45-4*q)
    tip=((4.84+.24*q)*s,-5.7+3.09*q,2.1-1.42*q)
    r.feather(a,tip,.61,(s*.12,.16,.55),base.black,base.flame if i%2 else base.ember,vein=True)
   r.feather((2.99*s,-11,6.5),(2.83*s,-4.42,1.25),.42,(-s*.55,0,.19),base.carbon,base.gold,vein=True)
  # Give the articulated shoulders room to bank clear of the player's gaze.
  for p,*_ in r.p:p.x+=.52 if p.x>0 else -.52
  for k,(_,p) in r.bones.items():
   if k!='root':p.x+=.52 if k.startswith('R') else -.52
 if r.name=='Mother':
  for s,side in [(-1,'L'),(1,'R')]:
   # Gorget filigree follows the resonating throat independently of the skull.
   r.cur='Voice'
   for i in range(3):
    q=i/3
    r.feather(((.15+.1*q)*s,1.35-.31*q,1.17),((.36+.24*q)*s,.3-.45*q,1.1),.126,(s*.16,.01,.16),base.carbon,base.gold,vein=i==1)
   # Overlapping arm sheaths. The spines cross the elbow without sealing it.
   r.cur=side+'Shoulder'
   for i in range(5):
    q=i/5
    a=((1+2.35*q)*s,.12+.95*q,.45)
    r.feather(a,((2.38+2.25*q)*s,.75+q,.38),.31,(s*.12,.21,.19),base.carbon,base.gold,vein=i%2==0)

def bend(r):
 # Place a secondary socket in each rachis. The driven zone follows the
 # longitudinal axis of the vane, including splits, barbs and the gold vein.
 r.mix={}
 groups={}
 for i,(p,c,e,key) in enumerate(r.p):groups.setdefault(key,[]).append(i)
 for key,ids in groups.items():
  parent,socket=r.bones[key]
  if 'Primary' in key or 'Crest' in key or 'Tail' in key:
   first=ids[0]
   end=first+(15 if base.lite else 35)
   d=sum((r.p[i][0] for i in range(end,end+5)),V())/5-socket
   tip=r.bone(key+'Bend',key,socket+d*.47)
   for i in ids:
    q=(r.p[i][0]-socket).dot(d)/d.length_squared
    r.mix[i]=(tip,round(255*S(.14,.96,q)))
  elif key in ('Nape','Throat') or key[1:] in ('Shoulder','Elbow','Wrist'):
   for i in ids:
    p=r.p[i][0]
    q=(p.y-socket.y) if key in ('Nape','Throat') else abs(p.x)-abs(socket.x)
    r.mix[i]=(parent,round(255*(1-S(-.41,.57,q))))
 # Bend joints inherit wear and dissolution from the parent, no separate scattering.
 assert len(r.bones)<=255

def pulse(t,peak):
 return -.54*S(0,peak*.51,t)+1.54*S(peak*.51,peak,t)-1.21*S(peak,peak+.19,t)+.21*S(peak+.19,1,t)
def pose(r,name,t):
 if name=='Scatter':
  bends={k:v for k,v in r.bones.items() if not k.endswith('Bend')}
  bones=r.bones
  r.bones=bends
  hand=base.pose(r,name,t)
  r.bones=bones
  return hand
 hand=base.pose(r,name,t)
 def key(k,x=0,y=0,z=0,tx=0,ty=0,tz=0):
  if k in r.bones:hand[k]=[x*D,y*D,z*D,tx,ty,tz,0]
 if name in ['Hammer','Port','Starboard']:
  lean={'Hammer':0,'Port':-1,'Starboard':1}[name]
  for j,k in enumerate(['Chest','Throat','Nape','Skull']):
   f=pulse(t,[.38,.43,.475,.5][j])
   a=lean*pulse(t,[.31,.375,.42,.49][j])
   key(k,(1-.24*abs(lean))*[10,14,12,16][j]*f,[7,12,8,16][j]*a,[9,8,5,-12][j]*a,
       .17*a if j==0 else 0,-.34*f if j==0 else 0,.26*f if j==0 else 0)
  for s,side in [(-1,'L'),(1,'R')]:
   k=(1-s*lean*.44)*s
   key(side+'Shoulder',z=14*k*pulse(t,.53))
   key(side+'Elbow',z=-10*k*pulse(t,.6))
   key(side+'Wrist',z=11*k*pulse(t,.65))
   for j in range(10):
    key(side+'Primary'+str(j),x=11*pulse(t,.63+.012*j),z=-9*k*pulse(t,.61+.012*j))
    key(side+'Primary'+str(j)+'Bend',z=-19*k*pulse(t,.66+.01*j))
  for j in range(-4,5):
   lag=abs(j)*.015
   key('Crest'+str(j),-29*pulse(t,.59+lag),-13*lean*pulse(t,.57+lag))
   key('Crest'+str(j)+'Bend',36*pulse(t,.694+lag),17*lean*pulse(t,.69+lag))
 if name=='Wheel':
  # One full orbit of the bill. Head orientation is bounded in all axes.
  for j,k in enumerate(['Chest','Throat','Nape','Skull']):
   a=tau*(t-.5+[.113,.065,.028,0][j])
   key(k,[7,12,11,15][j]*cos(a),[4,11,11,15][j]*sin(a),[6,5,-4,-16][j]*sin(a),
       .28*sin(a) if j==0 else 0,-.19*cos(a) if j==0 else 0)
  for j in range(-4,5):
   a=tau*(t-.61-abs(j)*.019)
   key('Crest'+str(j),-25*cos(a),-20*sin(a))
   key('Crest'+str(j)+'Bend',22*cos(a-.86),21*sin(a-.86))
  for s,side in [(-1,'L'),(1,'R')]:
   key(side+'Shoulder',z=10*sin(t*tau-.58))
   key(side+'Wrist',z=11*sin(t*tau-1.6))
 if name=='Stroke':
  # One power stroke rather than a periodic loop, includes cupping and recovery.
  def drive(lag):
   return S(0,.27+lag,t)-1.89*S(.27+lag,.51+lag,t)+1.09*S(.51+lag,.77+lag,t)-.20*S(.77+lag,1,t)
  key('Chest',-7*drive(.03),ty=-.65*drive(.1),tz=.4*drive(.04))
  key('Throat',4*drive(.01))
  key('Train',13*drive(.13))
  for j in range(-5,6):key('Tail'+str(j)+'Bend',14*drive(.16+abs(j)*.009))
  for s,side in [(-1,'L'),(1,'R')]:
   lag=.035 if s==1 else 0
   key(side+'Shoulder',-8*drive(lag),7*s*drive(lag),40*s*drive(lag))
   key(side+'Elbow',0,15*s*drive(lag+.02),16*s*drive(lag+.053))
   key(side+'Wrist',9*drive(lag+.075),7*s*drive(lag+.06),10*s*drive(lag+.084))
   for j in range(10):
    key(side+'Primary'+str(j),-11*drive(lag+.1),0,11*s*drive(lag+.098+.005*j))
    key(side+'Primary'+str(j)+'Bend',11*drive(.19),0,-21*s*drive(lag+.155+.004*j))
 if name=='Scoop':
  for s,side in [(-1,'L'),(1,'R')]:
   key(side+'Shoulder',-11*t,9*t,18*t)
   key(side+'Elbow',0,-16*t,7*t)
   key(side+'Wrist',0,23*t,-9*t)
   for j in range(10):key(side+'Primary'+str(j)+'Bend',-9*t,z=13*t)
 if name=='Cast':
  # Outer quills break loose on the contraction and lock again at the leap.
  for s,side in [(-1,'L'),(1,'R')]:
   for j in [1,4,7]:
    f=sin(pi*S(.011*j,1,t))**2
    key(side+'Primary'+str(j),23*f,32*s*f,12*s*f,s*f*(1+j*.05),f*(1+.1*j),.65*f)
 if name=='Glide':
  # Keep the trunk streamlined. Raise the train out of the slipstream and
  # counter-rotate the neck, so the eyes stay on the flight path.
  key('Chest',23*t)
  key('Throat',-10*t)
  key('Nape',-9*t)
  key('Train',12*t)
 if name=='Dive':
  key('Chest',27*t)
  key('Skull',11*t)
 if name=='Wind':
  for s,side in [(-1,'L'),(1,'R')]:
   for j in range(10):key(side+'Primary'+str(j)+'Bend',11*sin(tau*(t-.092*j)),0,12*s*cos(tau*(t-.09*j)))
 return hand

legacy=base.clips
def clips(r):
 out=legacy(r)
 extra={'Glide':1,'Dive':1,'Wind':12,'Hammer':24,'Port':24,'Starboard':24,'Wheel':24,'Scoop':1,'Cast':16,'Stroke':24}
 if r.name=='Wings':extra={'Wind':12,'Stroke':24,'Scoop':1}
 elif r.name!='Mother':return out
 for name,n in extra.items():
  data={}
  for i in range(n+1):
   for bone,v in pose(r,name,i/n).items():
    for k,x in enumerate(v):
     if abs(x)>1e-6:data.setdefault(bone,{}).setdefault(k,[0]*(n+1))[i]=round(x,5)
  out[name]=[n,data]
 return out
base.clips=clips
def scene(r):
 mantle(r)
 bend(r)
 # The legacy scene builder reads all curves back from Blender before export.
 arm=base.scene(r)
 ob=arm.children[0]
 for i,(target,weight) in r.mix.items():
  if weight:
   ob.vertex_groups[r.p[i][3]].add([i],1-weight/255,'REPLACE')
   ob.vertex_groups[target].add([i],weight/255,'REPLACE')
 if r.name in ('Wings','Mother'):
  arm.animation_data.action=next(a for a in reversed(list(b.data.actions)) if a.name.startswith(r.name+'_Stroke'))
  b.context.scene.frame_set(46)
  deps=b.context.evaluated_depsgraph_get()
  view=ob.evaluated_get(deps)
  r.check=[]
  for key in ['Chest','RShoulder','RElbow','RWrist','RPrimary4','LPrimary8','Throat','Tail1','Crest2','Nape']:
   group=[i for i,(*_,k) in enumerate(r.p) if k==key]
   if not group:continue
   index=min(group,key=lambda i:abs(r.mix.get(i,('',0))[1]-128))
   p=view.data.vertices[index].co
   r.check.append([index,p.x,p.z,-p.y])
 return arm

def export(rigs):
 blobs=bytearray();header=[]
 for r in rigs:
  keys=list(r.bones)
  header.append(dict(name=r.name,stride=19,bones=[[k,keys.index(p) if p else -1,*v] for k,(p,v) in r.bones.items()],points=len(r.p),faces=len(r.f),clips=r.compiled,check=getattr(r,'check',None)))
  for i,(v,c,e,g) in enumerate(r.p):
   other,w=r.mix.get(i,(g,0))
   blobs.extend(struct.pack('<fffBBBBBBB',*v,(c>>16)&255,(c>>8)&255,c&255,int(e*255),keys.index(g),keys.index(other),w))
  for f in r.f:blobs.extend(struct.pack('<HHH',*f))
 data=json.dumps(header,separators=(',',':')).encode()
 with open(ROOT+'/tracks/myboy/phoenix123'+('-lite' if base.lite else '')+'.bin','wb') as f:f.write(struct.pack('<I',len(data))+data+blobs)
 print([(r.name,len(r.p),len(r.f),len(r.bones),len(r.compiled)) for r in rigs])

b.ops.wm.read_factory_settings(use_empty=True)
for base.lite in (True,False):
 rigs=base.models()
 for i,r in enumerate(rigs):
  rig=scene(r);rig.location=(0 if not base.lite else -30,i*23,0)
 export(rigs)
b.ops.object.camera_add(location=(6,-20,3));cam=b.context.object
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=30;b.context.scene.camera=cam
b.ops.object.light_add(type='AREA',location=(1,-5,9));lamp=b.context.object;lamp.data.energy=1800;lamp.data.size=6
b.context.scene.frame_end=121
b.context.scene.frame_set(45)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=ROOT+'/art/phoenix123.blend',compress=True)
