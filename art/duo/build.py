"""blender -b -t 2 -P art/duo/build.py -- roboticdancebattle"""
import bpy as b, math, sys, os, struct,base64
from math import sin,cos,pi
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent
name=sys.argv[-1]
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.frame_start=1; sc.frame_end=25
sc.render.fps=24
sc.render.filepath='//'+name
b.context.preferences.filepaths.save_version=0
mats=[]
for label,color in [('Gunmetal',0x253049),('Brushed',0x9ca3c4),('Rim',0xe8a451),('Filament',0x56faff),('Core',0xff5448)]:
 m=b.data.materials.new(label);m.diffuse_color=tuple(((color>>k)&255)/255 for k in (16,8,0))+(1,)
 m.metallic=.76;m.roughness=.28;mats.append(m)
def prism(label,pts,z,depth,mat,hinge=(0,0),turn=0,lift=0,bevel=.012):
 n=len(pts)
 mesh=b.data.meshes.new(label)
 mesh.from_pydata([(x-hinge[0],y-hinge[1],q) for q in (-depth/2,depth/2) for x,y in pts],[],
 [list(range(n-1,-1,-1)),list(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
 obj=b.data.objects.new(label,mesh);sc.collection.objects.link(obj)
 obj.data.materials.append(mats[mat]);obj['alloy']=mat
 b.context.view_layer.objects.active=obj
 if bevel:
  mod=obj.modifiers.new('Chamfer','BEVEL');mod.width=bevel;mod.segments=1
  b.ops.object.modifier_apply(modifier=mod.name)
 b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_all(action='SELECT');b.ops.mesh.normals_make_consistent(inside=False);b.ops.object.mode_set(mode='OBJECT')
 for frame,f in [(1,0),(25,1)]:
  obj.location=(*hinge,z+lift*f)
  obj.rotation_euler=(abs(turn)*.48*f,0,turn*f)
  for key in ('location','rotation_euler'):obj.keyframe_insert(data_path=key,frame=frame)
def disc(x,y,r,z,d,m,n=12):
 prism('Hub',[(x+r*cos(a*2*pi/n),y+r*sin(a*2*pi/n)) for a in range(n)],z,d,m,bevel=.004)
def blade(side,pts,z,m,angle,depth=.04,bev=.008,raisez=.05):
 prism('Deploy',[(x*side,y) for x,y in pts],z,depth,m,(side*.10,.16),-side*angle,raisez,bev)
def spine(width,length,m=1):
 prism('Spine',[(-.06,-.12),(-width,.22),(-width*.8,length*.76),(0,length),(width*.8,length*.76),(width,.22),(.06,-.12)],0,.17,m,bevel=.025)
for side in [-1,1]:
 disc(0,.15,.17,.13,.09,0,16) if side==1 else None
disc(0,.15,.123,.19,.04,2,16)
disc(0,.15,.088,.22,.038,0)
disc(0,.15,.055,.245,.02,3)
exec((root/(name+'.py')).read_text())
def sample(f):
 sc.frame_set(f);out=[]
 for o in sc.objects:
  o.data.calc_loop_triangles()
  for tri in o.data.loop_triangles:
   for j in tri.vertices:out.append((o.matrix_world@o.data.vertices[j].co,o['alloy']))
 return out
a=sample(1);c=sample(25)
buf=b''.join(struct.pack('<6hB',*[round(k*10000) for k in (*v,*w)],m) for (v,m),(w,_) in zip(a,c))
(root.parent.parent/('duo-'+name+'.js')).write_text('// Blender · '+name+' · rest, deployed, alloy\nexport default "'+base64.b64encode(buf).decode()+'";\n')
b.ops.wm.save_as_mainfile(filepath=str(root/(name+'.blend')),compress=True)
