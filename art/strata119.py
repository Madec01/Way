"""Last Phoenix | transportable local scenes. Run blender -b -t 3 -P art/strata119.py
Artist coordinates Y up, camera looks into -Z. Convert to Blender Z-up once.
Rigid plate clips baked from editable object keyframes (frame = song ms / 10).
"""
import bpy, json, random, struct
from math import *
from mathutils import Vector as V, Euler, Quaternion as Q
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
X,Y,Z=[V(v) for v in [(1,0,0),(0,1,0),(0,0,1)]]
O=V((0,0,0))
R=random.uniform
P=pi
def polar(a):return X*cos(a)+Z*sin(a)
def radial(a):return X*cos(a)+Y*sin(a)
def conv(v):return (v[0],-v[2],v[1])
def back(v):return (v[0],v[2],-v[1])
# basalt, lamellar obsidian, iron, brushed gold spine, hot edge, pumice, magma, mirror
palette=['2a1e2c','473444','82534b','d4813c','ffb331','544758','fa3813','817b9c','ffd995','1a1622']
emission=[0,0,0,.07,.87,0,.8,0,.42,0]
def init():
 global S,M
 bpy.ops.wm.read_factory_settings(use_empty=True)
 S=bpy.context.scene
 S.frame_start=0;S.frame_end=20256;S.render.fps=100
 S.render.resolution_x=1440;S.render.resolution_y=810
 S.world=bpy.data.worlds.new('Terres rouges');S.world.color=(.2,.1,.085)
 M=[]
 for i,p in enumerate(palette):
  m=bpy.data.materials.new(p);m.diffuse_color=[(int(p[j:j+2],16)/255)**2.2 for j in [0,2,4]]+[1]
  m.metallic=.55;m.roughness=.29;m['heat']=emission[i];M.append(m)
def scene(name,base,view,at=(0,0,0)):
 global C
 C=bpy.data.collections.new(name);S.collection.children.link(C);C['base']=conv(base)
 eye=V(view)
 cam=bpy.data.cameras.new(name);cam.lens=18
 obj=bpy.data.objects.new(name,cam);C.objects.link(obj)
 obj.location=conv(V(base)+eye)
 obj.rotation_euler=V(conv(V(at)-eye)).to_track_quat('-Z','Y').to_euler()
 if name=='cave': S.camera=obj
 marker=S.timeline_markers.new(name,frame={'cave':1000,'well':3700,'prison':7600,'lake':10600,'heart':13900,'crown':16200}[name])
 marker.camera=obj
def mesh(name,origin=O):
 global A,F,D,pivot,tag
 A=[];F=[];D=[];pivot=V(origin);tag=name
def end(keys=None,signal=''):
 if not A:return
 m=bpy.data.meshes.new(tag)
 m.from_pydata([conv(v-pivot) for v in A],[],F)
 for mat in M:m.materials.append(mat)
 for p,i in zip(m.polygons,D):p.material_index=i
 o=bpy.data.objects.new(tag,m);C.objects.link(o);o['signal']=signal
 o.rotation_mode='QUATERNION'
 if keys:
  last=None
  for k in keys:
   t,v=k[0:2];q=Euler(k[2]).to_quaternion() if len(k)>2 else Q()
   if last and q.dot(last)<0:q.negate()
   last=q
   o.location=V(conv(pivot+V(v)))+V(C['base'])
   o.rotation_quaternion=(q.w,q.x,-q.z,q.y)
   a=k[3] if len(k)>3 else 1
   o.scale=(a,a,a) if isinstance(a,(int,float)) else (a[0],a[2],a[1])
   for key in ['location','rotation_quaternion','scale']:o.keyframe_insert(key,frame=round(t*100))
  for f in o.animation_data.action.fcurves:
   for p in f.keyframe_points:p.interpolation='LINEAR'
 else:o.location=V(conv(pivot))+V(C['base'])
 return o
def face(c,*points):
 k=len(A);A.extend(points);F.append(tuple(range(k,k+len(points))));D.append(c)
def bands(a,b,c):
 for j in range(len(a)):face(c[j%len(c)] if type(c)==list else c,a[j-1],a[j],b[j],b[j-1])
def beam(a,b,w,c,side=None):
 v=(b-a).normalized()
 x=(side or v.orthogonal()).normalized();y=v.cross(x)
 u=[x*w,y*w,-x*w,-y*w]
 bands([a+p for p in u],[b+p for p in u],c)
def tor(o,u,v,r,c,n=18,k=5):
 last=None
 for i in range(n+1):
  a=tau*i/n;d=u*cos(a)+v*sin(a)
  h=u.cross(v).normalized()
  t=[o+d*(1+r*cos(b*tau/k)/u.length)+h*(r*sin(b*tau/k)) for b in range(k)]
  if last:bands(last,t,c)
  last=t
def crag(p,v,r,n=5,bright=False):
 h=v.normalized();x=h.orthogonal().normalized();y=h.cross(x)
 a=R(0,6);top=p+v
 ring=[(x*cos(a+tau*i/n)+y*sin(a+tau*i/n))*r*R(.76,1.14) for i in range(n)]
 lo=[p+b for b in ring];hi=[p+v*R(.55,.89)+b*R(.33,.75) for b in ring]
 bands(lo,hi,[1,5,0,1,2,0])
 for i in range(n):
  face([1,0,5,2][i%4],hi[i-1],hi[i],top);face(9,lo[i],lo[i-1],p)
 if bright:
  beam(lo[0],hi[0],r*.036,6)
  beam(hi[0],top,r*.025,4)
def plume(p,v,w,b):
 # Split-flag obsidian feather. Off-centre ridge over stacked rock laminae.
 y=v.normalized();x=b.cross(y).normalized();normal=y.cross(x)
 pts=[0,.17,.46,.54,.73,.77,.94,1] if not lite else [0,.28,.59,.78,1]
 for side in (-1,1):
  a=None
  for i,t in enumerate(pts):
   u=p+v*t+normal*w*.5*sin(t*pi)+x*w*t*t*.37
   f=w*sin(P*t)**.66*(.57 if side<0 else 1)*(.5 if i in (3,5) else 1)
   l=u+x*side*f-normal*f*.38-y*.25*f
   if i:
    face(5 if side<0 else 1,a,u,l,last)
    face(0,l,last,a-normal*w*.28,u-normal*w*.28)
    if side==1:
     beam(a,u,w*.047,4,normal)
     if not lite and i%2:beam(a,l,w*.019,3)
   a=u;last=l
def voronoi(rx,rz,m,n,water=False):
 points=[((i+R(.08,.92))*rx*2/m-rx,(j+R(.08,.92))*rz*2/n-rz) for i in range(m) for j in range(n)]
 for x,z in points:
  poly=[(-rx,-rz),(rx,-rz),(rx,rz),(-rx,rz)]
  for xx,zz in points:
   if x==xx and z==zz:continue
   def dist(v):return (v[0]-(x+xx)*.5)*(xx-x)+(v[1]-(z+zz)*.5)*(zz-z)
   out=[]
   for i,b in enumerate(poly):
    a=poly[i-1];d=dist(a);e=dist(b)
    if d*e<0:out.append(tuple(a[j]+d/(d-e)*(b[j]-a[j]) for j in [0,1]))
    if e<=0:out.append(b)
   poly=out
  p=V((x,0 if water else -4,z))
  mesh('Glass' if water else 'Island',p)
  s=1 if water else .95
  h=.25 if water else R(.66,1.77)
  edge=[p+V(((i-x)*s,0,(j-z)*s)) for i,j in poly]
  bottom=[p+(pt-p)*.83-Y*h for pt in edge]
  lip=[pt-Y*(.055 if water else .14) for pt in edge]
  bands(edge,lip,[8,7,3,7] if water else [6,3,6,6])
  bands(lip,bottom,7 if water else [1,2,5,0])
  for j in range(len(poly)):
   face(7 if water else [0,1,9][j%3],p,edge[j],edge[j-1])
   face(7 if water else [0,5,1][j%3],p-Y*(h+.16),bottom[j-1],bottom[j])
  if water:
   a=atan2(z,x);out=polar(a);axis=[R(-2,2),R(-1,1),R(-2,2)]
   lag=min(1.6,hypot(x,z)*.05)
   end([(101.35+lag,O),(103+lag,-Y*R(0,.95),(.05,0,.04)),
        (105.37,Y*.28,(0,.02,-.05)),(108.21+lag*.15,Y*.28,(0,.02,-.05)),
        (108.72+lag*.4,out*6+Y*R(2,7),axis),(111+lag,out*15+Y*R(6,23),[n*2 for n in axis]),
        (117+lag,out*9+Y*16,(pi,a,0)),(124+lag,Y*16,(pi,0,0))],'water')
  else:
   out=V((x,0,z+16)).normalized()
   lag=min(1.3,hypot(x,z+16)*.05)
   axis=[R(-.68,.68),R(-.15,.15),R(-.57,.57)]
   end([(27.5+lag,O),(31.6+lag*.4,Y*R(.05,.6),[v*.17 for v in axis]),
        (32.71+lag*.14,Y*.27),(33.15+lag*.5,out*7-Y*R(2,4),axis),
        (35+lag,out*14-Y*32,[v*4 for v in axis])],'crust')
def cavern():
 scene('cave',O,(0,0,20),(-4,1,6))
 voronoi(13,23,5 if lite else 7,10)
 for side in (-1,1):
  mesh('Vault')
  for i in range(13):
   z=21-i*3.65
   for j in range(7):
    a=j*1.95/6-.36
    start=V((side*14*cos(a),13*sin(a),z))
    v=V((-side*(R(2.2,5.4))*cos(a),-R(1.4,4)*sin(a),R(-2,2)))
    crag(start,v,R(2.3,3.8),5,j%3==0)
    if not lite:crag(start+v*.45,v*.78,1.42,5,i%3==0)
  end([(0,O),(10.08,X*-side*.38),(10.48,X*side*.63),(15.95,O),(21.35,X*-side*.33),(29,O)],'breath')
  for j in range(3):
   mesh('Strata')
   for i in range(9):
    p=V((side*(9.6+j*.4),-3+j*2.7,i*4.8-20))
    if side<0 and 4<=p.z<=8:continue
    plume(p,V((-side*R(1,2.4),R(2,4),-5)),1.6,V((-side,0,.2)))
   end([(0,O),(3.25+j*.09,O),(3.76+j*.09,Y*.59),(6,O),(10.08+j*.08,Y*.11),(10.65,X*.46),
        (15.95,O),(16.35,Y*.65),(19,O),(21.35+j*.05,O),(22,Y*.82),(26,O)],'feather')
 eye=V((-6.6,1.35,6));h=V((cos(.49),0,-sin(.49)));n=h.cross(Y)
 mesh('Orbital rim')
 tor(eye,h*1.42,Y*1.2,.23,2)
 tor(eye+n*.17,h*1.44,Y*1.2,.035,3)
 for i in range(18):
  a=tau*i/18;d=h*cos(a)+Y*sin(a)
  crag(eye+d*1.26-n*.34,d*R(1.6,2.9)-n*1.45,.53,5,i%4==0)
  plume(eye+d*1.33,d*R(1.5,2.8)+X*cos(a)*.67-n*.37,.39,n)
 end()
 # The back wall is not a flat cap. Overlapping feather ribs sink into the
 # far lip of the chimney. Preserve the seed order of the breakup field.
 state=random.getstate()
 mesh('Fissure')
 for i in range(-9,10):
  p=V((1.7*i,-5,-26-R(0,2)))
  crag(p,Y*R(12,21)+X*R(-2,2),2.6,6,i%2==0)
  plume(p+Z*2,V((-i*.64,R(8,14),0)),1.6,Z)
 end()
 random.setstate(state)
def chimney():
 scene('well',(0,-4,-16),(0,-44,7),(0,-45,-15))
 for j in range(9):
  mesh('Flue')
  for i in range(18):
   a=tau*(i+j*.35)/18;d=polar(a)
   if j>=6 and d.z<-.44:continue
   p=d*R(13.6,15.2)-Y*(j*6+2)
   crag(p,-d*R(1.2,4.1)-Y*5.5,4.0,6,i%4==0)
   if i%2==0:crag(p,-d*3+Y*R(3.5,7.2),2.6,5,True)
   if i%3==0:
    q=p-d*4
    beam(q+Y*4,q-Y*4,.14,6)
    if not lite:plume(q-Y*2,Y*6-d*1.1,1.05,-d)
  end()
  for side in (-1,1):
   p=X*side*11-Y*(j*5+5)
   mesh('Knuckle',p)
   crag(p,-X*side*3-Y*2,2.3,6,True)
   crag(p+Y*1,-X*side*2+Y*1.6,1.5)
   t=(33.6 if side<0 else 34.1)+j*.66
   end([(t,O),(t+.3,-X*side*1.2-Y,(.53,0,.4*side)),(t+1.6,X*side*3-Y*15,(1.6,.7,-side)),(t+4,X*side*8-Y*39,(3,1,2))],'collision')
 for i in range(-10,10):
  x=i+.5;p=V((x,-45,-11+R(-.3,.3)))
  mesh('Lava',p)
  for j in range(10):
   u=p+Y*(j*2-10);v=u+Y*2
   w=X*(.68+.12*cos(i*13.4))
   face(6,u-w,v-w,v+w,u+w)
   drop=R(0,.16)
   if not lite:beam(u+Z*.11,v+Z*.11,.07+drop,4)
  lag=.055*abs(x)
  end([(42.7+lag,O),(43.48+lag,X*copysign(8,x),(0,0,.18*copysign(1,x))),(45+lag,X*copysign(13,x))],'lava')
 mesh('Basin')
 for side in (-1,1):
  for i in range(16):
   p=V((side*(12+i*1.6),-55,-15-i*2.5))
   crag(p,Y*(19-i*.75)+X*side*3,5,6,i%4==0)
 end()
def prison():
 scene('prison',(8,-40,-148),(0,1,32))
 for side in [-1,1]:
  p=X*18*side;x=X*side
  mesh('Peak',p)
  for i in range(17):
   a=polar(i*2.4)
   q=p+x*5+a*R(1,3)
   crag(q,-Y*R(8,21)+x*R(2,5),2,5,i%4==0)
   crag(q,Y*R(3,10)+x*2,1.8)
  end([(71.3,O),(75.85,-x*.5+Y*.23),(77,x*2-Y*2),(156,O),(161,-x*2),(162.14,-x*2),(166,x*9-Y*22)])
  mesh('West' if side<0 else 'East',p)
  tor(p,x*1.28,Y*.86,.31,3)
  tor(p,x*1.31+Z*.23,Y*.86,.06,4)
  tor(p+x*1.22,Y*.83,Z*.86,.23,3)
  tor(p+x*1.22,Y*.81,Z*.84,.09,6)
  for j in range(7):
   v=Y*cos(j*tau/7)+Z*sin(j*tau/7)
   beam(p+x*1.24+v*.78,p+x*4+v*1.55,.09,3)
  for i in range(7):
   v=Y*cos(i*tau/7)+Z*sin(i*tau/7)
   crag(p+x+v*.49,x*R(2.6,6)+v*1.5,.9,5,i%3==0)
  end([(71.3,O),(72.3,-x*.5+Y*.24),(75.75,O),(75.85,-x*.85+Y*.52),(76.45,-x*1.9+Y*1.6),
       (156.63,-x*1.9+Y*1.6),(161.5,-x*3.4+Y*2.4),(162.14,-x*3.4+Y*2.4),(162.8,x*4+Y*4,(0,1,2)),(166,x*14-Y*17,(3,1,4))], 'socket')
  for j in range(6):
   q=p+x*2+Z*R(-1,1)
   mesh('Spall',q);crag(q,x*2+Y*R(-2,2),1,5,True)
   end([(75.85,O),(76.7,-x*R(1,5)+Z*R(-3,4)+Y*3,(.3,1,1)),(81,-x*4+Z*2-Y*40,(4,2,4))])
def lake():
 scene('lake',(5,-55,-232),(0,11,30))
 voronoi(35,35,7 if lite else 10,8 if lite else 10,True)
 for i in range(16):
  a=tau*i/16;d=polar(a);p=d*30
  mesh('Reverse ridge',p)
  for j in range(5):crag(p+polar(j*2.4)*3,-Y*R(5,13)+d*4,3.3,6,j%3==0)
  end([(97.47,-Y*4),(101.35,-Y*4),(105.37,Y*R(1,6)),(108.21,Y*4),(113,d*5+Y*9,(sin(a)*pi,0,cos(a)*pi)),(119,Y*17,(0,.46,0))])
def chamber():
 scene('heart',(0,-72,-350),(0,0,34))
 # Two carved mantle valves. Pulse about a common pivot, then unfold like wings.
 for side in (-1,1):
  p=Z*4
  mesh('Ventricle',p)
  x=side*X
  edges=[]
  count=12 if lite else 23
  for i in range(count+1):
   a=pi*i/count
   edges.append(p+x*(2.68*sin(a)**3+.03)+Y*(.17*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+.3))
  core=p+Z*1.72+x*.88+Y*.24
  facets=[e.lerp(core,.39)+Z*(.27+.11*sin(j*8)) for j,e in enumerate(edges)]
  bands(edges,facets,[6,2,6,6,2])
  for j,e in enumerate(edges):
   face(4 if j%4 else 6,facets[j-1],facets[j],core)
   face(2,e,edges[j-1],p-Z)
   beam(e,edges[j-1],.049,4)
   if j%4==0:beam(e,facets[j],.031,8)
  end([(130,O,(0,0,0),.38),(137.4,O),(139,O),(140.43,x*5-Z*2,(0,side*.93,side*1.2)),(145,x*7-Z*4,(0,side*1.45,side*1.95)),(151.35,x*12-Z*5,(0,side*1.6,side*2.7)),(157,x*18-Z*7,(0,side*1.88,side*3))],'heart')
 for layer in (0,1):
  number=10 if lite else 16
  for i in range(number):
   a=tau*(i+.33*layer)/number;d=radial(a)
   p=d*(3+1.9*layer)+Z*(1-layer*2)
   mesh('Shard',p)
   crag(p,-d*(2.9+layer)+Z*(1.9+layer),1.6,5,True)
   plume(p,d*(1.6+layer)+Z*2,1.6,Z)
   if not layer:crag(p,-d*2.75-Z,1.1,5,True)
   end([(132,O),(137.4,d*.54),(139,d*.12),(140.43,d*3.45,(sin(a),cos(a),.2)),(145.45,d*4.5,(sin(a)*1.3,cos(a)*1.3,.7)),(151.35,d*8,(0,0,1.7)),(157,d*15,(0,0,2.6))],'heart')
 for k in range(2 if lite else 3):
  number=13 if lite else 18
  for i in range(number):
   a=tau*i/number
   p=Z*(14+k*6)
   mesh('Pinion',p)
   d=radial(a);h=radial(a+pi/2)
   plume(p+d*4.8,d*8+h*(3 if k!=1 else -3)+Z*3,1.82,Z)
   crag(p+d*10,d*4+h*4,1.45,5,True)
   end([(119.04,d*14),(129.82,d*8),(131+k*.21,O,(0,0,.45)),(133,O,(0,0,1.9)),(135,O,(0,0,3.3)),(136.7,O,(0,0,4.8)),(137.4,O,(0,0,5.3)),(139,d*8,(0,0,5.9)),(140.43,d*10,(0,0,6.15))],'vortex')
def crown():
 scene('crown',(0,-62,-365),(0,22,32))
 count=18 if lite else 26
 for i in range(count):
  a=tau*i/count;d=polar(a)
  p=d*18
  mesh('Bastion',p)
  for j in range(3):
   q=p+d*j*2+polar(a+pi/2)*R(-1.3,1.3)
   crag(q,Y*R(3,11)+d*2,3.0,6,True)
   if d.z<.74: crag(q,-Y*16+d*2,3,6,True)
   plume(q,Y*5+d*3,1.5,-d)
  lag=R(0,.24)
  sign=1 if i%3 else -1
  end([(156.63,d*3),(161.4,O),(162.14+lag,O),(163+lag,d*4+Y*6*sign,(.5,0,.8)),(165+lag,d*11+Y*8*sign,(1,1,2)),(169,d*16-Y*31,(2,3,4))])
 for i in range(10):
  p=polar(tau*i/10)*R(38,57)-Y*22
  if p.z>25:continue
  mesh('Outburst',p)
  for j in range(12):
   q=polar(tau*j/12)
   crag(p+q*7,-q*5+Y*12,3,6,True)
  t=183.75+.21*i
  end([(t,O),(t+.28,Y*5,(.09,0,0)),(t+1,-Y,(0,.2,.1))])
def export():
 result={}; data=bytearray()
 for C in bpy.context.scene.collection.children:
  base=V(C['base']);parts=[];count=0;points={};indices=[]
  for o in C.objects:
   if o.type!='MESH':continue
   keys=[];M=o.data
   if o.animation_data:
    curves=o.animation_data.action.fcurves
    times=sorted(set(k.co.x for c in curves for k in c.keyframe_points))
   else:times=[0]
   for frame in times:
    if o.animation_data:
     xyz={n:list(getattr(o,n)) for n in ('location','scale','rotation_quaternion')}
     for c in curves:xyz[c.data_path][c.array_index]=c.evaluate(frame)
     pos=V(xyz['location']);q=Q(xyz['rotation_quaternion']);sc=xyz['scale']
    else:pos=o.location;q=o.rotation_quaternion;sc=o.scale
    key=[frame/100,*back(pos-base),q.x,q.z,-q.y,q.w,sc[0],sc[2],sc[1]]
    keys.append([round(v,5) for v in key])
   for tri in M.loop_triangles:
    mat=M.materials[tri.material_index]
    col=[round(c*255) for c in mat.diffuse_color[:3]]+[round(mat['heat']*255)]
    for j in tri.vertices:
     # Signed fixed point at 1/384 world unit, shared vertices across
     # adjacent triangles with matching facet-material boundaries.
     point=struct.pack('<hhhHBBBB',*[round(v*384) for v in back(M.vertices[j].co)],len(parts),*col)
     idx=points.setdefault(point,len(points))
     indices.append(idx);count+=1
   parts.append([o.name.split('.')[0],o.get('signal',''),keys])
  result[C.name]=[count,parts,len(points)]
  for point in points:data.extend(point)
  if count%2:indices.append(0)
  data.extend(struct.pack('<%dH'%len(indices),*indices))
 print('TRIS',[(n,c//3,len(l)) for n,(c,l,size) in result.items()])
 head=json.dumps(result,separators=(',',':')).encode()
 head+=b' '*(-len(head)%4)
 (ROOT/'tracks/myboy'/('strata119'+('-lite' if lite else '')+'.bin')).write_bytes(struct.pack('<I',len(head))+head+data)
for lite in (True,False):
 init();random.seed(1184)
 cavern();chimney();prison();lake();chamber();crown()
 S.frame_set(1000)
 export()
 bpy.context.preferences.filepaths.save_version=0
 if not lite:bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/strata119.blend'),compress=True)
