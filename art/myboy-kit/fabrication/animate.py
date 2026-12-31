"""Windmill | production pass. SI units, Blender Z up, front is -Y."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent.resolve()))
import build as m
from build import Quat,Vec,sm,B,sin,cos,pi,tau,lock,bpy,trans
A=[32.71,33.554,34.059,34.903,35.747,36.585,37.596]
def dance(t,i):
 at=t-[0,.074,-.047][i]*sm(32.71,33.48,t)
 j=0
 while j+2<len(A) and at>A[j+1]:j+=1
 u=(at-A[j])/(A[j+1]-A[j])
 theta=(1 if i!=1 else -1)*tau*(j+u+.036*sin(tau*u))
 amp=sm(32.29,32.74,t)*sm(38.26,37.62,t)*[.97,1,.85][i]
 return theta,amp
def angles(x,r=0,z=0):
 return Quat((0,0,1),z)@Quat((0,-1,0),r)@Quat((1,0,0),x)
def body(t,i,dance=dance):
 a,w=dance(t,i)
 out={}
 extra=hasattr(dance,'signals')
 if extra:
  nod,gtr,kick=dance.signals(t)
 else:nod,gtr,kick=0,0,0
 bend=cos(a+.21)*w
 side=sin(a+.29)*w
 for j,u in enumerate([.17,.23,.24,.21,.15]):
  out['spine0'+str(5-j)]=angles(u*(.034+.21*w+.249*bend),u*(-.215*side+.041*sin(t*3+i)),u*(.159*side-.081*sin(t*2+i)))
 for j,u in enumerate([.17,.22,.21,.40]):
  out[['neck01','neck02','neck03','head'][j]]=angles((.198*w+cos(a)*w*.67-.056*(1-w))*u,(-sin(a)*w*.64+.07*(1-w)*cos(t*3+i))*u,(.283*sin(a)*w+.125*sin(3*t+i)*(1-w))*u)
 if extra:
  out['head']=out['head']@angles((1-w)*(.124*nod+.023*kick),0,(1-w)*.17*sin(t*.9+i))
  out['spine02']=out['spine02']@angles((1-w)*.065*nod,.035*nod,0)
 for s in (-1,1):
  suf='.L' if s==1 else '.R'
  lifter=[1,-1,1][i]
  lift=(sm(34.15+i*.39,34.96+i*.38,t)*sm(37.97,37.13-i*.23,t))*(1 if s==lifter else .34*(i==2))
  if extra:
   lead=1 if s==lifter else 0
   for x,y,z in [(18,21,0),(41.1,43.32,1),(50.4,53.42,0),(60.45,62.93,0),(68.2,69.8,1),(75.5,79,1),(81.43,84.6,0),(91.2,95.3,1),(108.15,112.76,0),(120.68,125.9,1),(129.8,133.7,0),(138.93,141.4,1),(153.5,156,0),(161.99,165.92,1),(171.15,176.8,0),(182.7,188.6,1),(192.7,196.7,0)]:
    at=t-i*.19
    if x-1<at<y+1:
     lift=max(lift,sm(x-.64,x+.2,at)*sm(y+.85,y,at)*(.91 if lead==z else (.58 if x==182.7 else .11)))
  out['clavicle'+suf]=angles(0,s*.21*lift,.05*s*bend)
  out['upperarm01'+suf]=angles(-.079-.23*lift-.091*w,s*(-.397+.052*nod+.134*bend+.14*s*side+1.26*lift),s*(.12-.05*lift))
  out['lowerarm01'+suf]=angles(-.11-.21*lift-.15*gtr-.12*s*side,s*(.064+.36*lift))
  out['wrist'+suf]=angles(-.17+.12*bend,-.02*s,-.22*s)
  for finger in range(2,6):
   for j in [1,2,3]:
    f=.26+w*.19+(.55 if finger in (3,4) else -.34)*lift
    out['finger%d-%d%s'%(finger,j,suf)]=angles(-f*.78,-s*.63*f)
 return out
def hair(t,i,Q,P,rot,dance=dance):
 # Anchored tangents, lag down each lock and separate inner/outer response.
 # Resolve the surface of the skull, upper chest and shoulder girdle in pose space.
 center=P['head']+Q['head']@(B((0,6.8,.4))-rest['head'])
 chest=P['spine01']+Q['spine01']@(B((0,3.98,.49))-rest['spine01'])
 shell=[(center,Q['head'].inverted(),Vec((.082,.107,.099))),(chest,Q['spine01'].inverted(),Vec((.168,.135,.156)))]
 for s in [-1,1]:
  shell.append((chest+Q['spine01']@Vec((s*.161,.022,.063)),Q['spine01'].inverted(),Vec((.092,.094,.078))))
 for j,(path,az) in enumerate(zip(m.guides,m.arcs)):
  par=Q['head']
  root=P['head']+par@(B(path[0])-rest['head'])
  pt=root.copy()
  for k in range(m.NB):
   key=lock(j,k)
   u=(k+.5)/m.NB
   v=B(path[k+1])-B(path[k])
   lag=(.022+u*(.166+.021*i+.055*sin(j*2.02))+.018*sin(j*3.6))
   a,w=dance(t-lag,i)
   a+=.36*sin(az)+.21*cos(j*2.7)+.21*sin(u*5+j*.7)
   radial=trans((sin(az),0,cos(az)))
   # Front bend sends the hair up and forward; the ends whip round after the skull.
   air=trans((1.73*sin(a-.25),-1.91*cos(a-.25),.25+.81*cos(a-.12)))
   dynamic=(air+radial*.59)*w
   d=v.normalized()+dynamic*(.39+1.10*sm(0,.51,u))
   d+=radial*(.22*w+.17*cos(az*2)*w)
   d+=trans((.055*sin(11*t+j-u*4),0,.05*sin(6*t+j-3*u)))*(.17+.83*w)
   d=(Q['head']@v.normalized()).lerp(d,sm(-.17,.31,u))
   d.normalize()
   for c,inv,rads in shell:
    v0=inv@(pt+d*v.length-c)
    s=(v0.x**2/rads.x**2+v0.y**2/rads.y**2+v0.z**2/rads.z**2)**.5
    if 0<s<1:
     d=(c+inv.inverted()@(v0/s)-pt).normalized()
   q=v.rotation_difference(par.inverted()@d)
   rot[key]=q;par=par@q;pt+=d*v.length
def setup():
 global rest,axes,parents,order
 bones=m.rig.data.bones
 rest={b.name:b.head_local.copy() for b in bones}
 axes={b.name:b.matrix_local.to_quaternion() for b in bones}
 parents={b.name:(b.parent.name if b.parent else '')for b in bones}
 order=['root','spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head']
def calc(t,i,dance=dance):
 rot=body(t,i,dance);Q={};P={}
 for k in order:
  pa=parents[k];pre=Q.get(pa,Quat())
  P[k]=P[pa]+pre@(rest[k]-rest[pa]) if pa else rest[k]
  Q[k]=pre@rot.get(k,Quat())
 hair(t,i,Q,P,rot,dance)
 return {k:axes[k].inverted()@q@axes[k] for k,q in rot.items()}
def bake(i,lite=False):
 m.init(i,lite);setup()
 scene=bpy.context.scene
 scene.render.fps=30;scene.frame_start=0;scene.frame_end=210
 for j,t in enumerate(A):
  scene.timeline_markers.new('Riff %02d · %.3f s'%(j+1,t),frame=round((t-31.71)*30))
 prev={}
 for n in range(211):
  t=31.71+n/30
  for k,q in calc(t,i).items():
   if k in prev and prev[k].dot(q)<0:q.negate()
   prev[k]=q
   b=m.rig.pose.bones[k];b.rotation_quaternion=q
   b.keyframe_insert('rotation_quaternion',frame=n,group=k)
 m.rig.animation_data.action.name='Vent • '+m.names[i]
 for fc in m.rig.animation_data.action.fcurves:
  for key in fc.keyframe_points:key.interpolation='LINEAR'
 scene.frame_set(0)
 for o in bpy.context.selected_objects:o.select_set(False)
 for area in bpy.context.screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active;space.overlay.show_overlays=False;space.shading.color_type='VERTEX';space.region_3d.view_distance=2.4;space.region_3d.view_location=(0,0,.92);space.region_3d.view_rotation=Quat((1,0,0),pi/2)
 m.deliver(m.names[i]+('-Lite' if lite else ''),not lite)
if __name__=='__main__':
 for k in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else range(6)):
  k=int(k);bake(k%3,k>2)
