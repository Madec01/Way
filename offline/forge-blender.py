"""blender -b --factory-startup -P offline/forge-blender.py
Local +Z faces the viewer. F-curves sampled in phase space for the audio clock.
"""
import bpy, bmesh, json, math, sys
from pathlib import Path
from math import sin, cos, pi, tau
from mathutils import Vector
out=Path(__file__).resolve().parents[1]/'forge'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.frame_start=1
sc.frame_end=121
sc.render.fps=30
bpy.context.preferences.filepaths.save_version=0
def collection(name):
 c=bpy.data.collections.new(name);sc.collection.children.link(c);return c
vault=collection('01 • Chambre céleste')
titan=collection('02 • Cœur du titan')
drivers=collection('03 • Canaux de mouvement')
library=collection('04 • Matrices de fonderie')
library.hide_render=True
library.hide_viewport=True
def material(name,col,metal=.6,rough=.3,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*col,1)
 p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:
  p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit
 m.diffuse_color=(*col,1)
 return m
bronze=material('Bronze satiné',(.45,.17,.055))
gold=material('Or martelé',(.88,.52,.15),.77,.25)
steel=material('Acier bleui',(.037,.062,.117),.68)
ink=material('Émail nuit',(.008,.015,.045),.32,.42)
ice=material('Aigue-marine',(.05,.72,.91),.22,.16,2)
amber=material('Ambre',(.98,.33,.06),.1,.19,6)
slate=material('Ardoise',(.06,.12,.19))
blue=material('Électrum',(.065,.34,.65),.15,.22,1.8)
meshes={}
def mesh(key,verts,faces,mat=gold):
 m=bpy.data.meshes.new(key);m.from_pydata(verts,[],faces)
 bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free()
 m.materials.append(mat);m.update();meshes[key]=m
 o=bpy.data.objects.new(key,m);library.objects.link(o)
def lathe(key,profile,n=48,angle=tau,mat=gold,teeth=False):
 v=[];f=[];l=len(profile);full=angle==tau
 for j in range(n+(not full)):
  a=angle*(j/n-.5)
  for r,z in profile:
   s=r+(.16 if teeth and j%6 in (1,2,3) and r>.7 else 0)
   v.append((s*cos(a),s*sin(a),z))
 for j in range(n):
  a=j*l;b=((j+1)%(n+int(not full)))*l
  for k in range(l):
   h=(k+1)%l;f.append((a+k,a+h,b+h,b+k))
 if not full:f.extend([tuple(range(l)),tuple(range(n*l,n*l+l))])
 mesh(key,v,f,mat)
def jewel(key,sections,n=6,mat=ice):
 v=[];f=[]
 for j,(x,r,z) in enumerate(sections):
  for i in range(n):
   a=tau*i/n;v.append((x,cos(a)*r,z+sin(a)*r))
   if j:
    b=j*n+i;c=j*n+(i+1)%n;f.append((b-n,c-n,c,b))
 f+=[tuple(range(n)),tuple(range(len(v)-n,len(v)))]
 mesh(key,v,f,mat)
lathe('gear',[(.46,-.105),(.495,-.16),(.795,-.16),(.84,-.095),(.84,.095),(.788,.16),(.695,.16),(.66,.115),(.54,.115),(.5,.16),(.46,.104)],96,teeth=True)
lathe('sun',[(.46,-.105),(.495,-.16),(.795,-.16),(.84,-.095),(.84,.095),(.788,.16),(.695,.16),(.66,.115),(.54,.115),(.5,.16),(.46,.104)],120,teeth=True)
jewel('piston',[(-.5,.43,0),(-.47,.85,0),(-.37,.85,0),(-.32,.68,0),(.32,.68,0),(.37,.85,0),(.47,.85,0),(.5,.43,0)],8,steel)
jewel('claw',[(-.52,.38,-.24),(-.43,.58,-.12),(-.23,.7,.21),(.28,.7,.22),(.47,.46,0),(.51,.32,0)],6,bronze)
lathe('shutter',[(.02,-.04),(.43,-.04),(.51,.008),(.48,.049),(.4,.063),(.02,.04)],12,1.235,steel)
jewel('pointer',[(-.38,.26,0),(-.33,.68,0),(.47,.025,0)],3,amber)

lathe('ring',[(.955,-.027),(.99,-.048),(1.04,-.032),(1.045,.012),(1.014,.045),(.98,.043),(.955,.019)],56)
lathe('arc',[(.906,-.06),(.95,-.13),(1.069,-.13),(1.1,-.03),(1.053,.12),(.99,.16),(.94,.12),(.9,.06)],16,.94)
lathe('hub',[(.001,-.5),(.86,-.5),(1,-.34),(1,.19),(.87,.41),(.68,.41),(.63,.29),(.01,.29)],16)
jewel('rod',[(-.5,.51,0),(-.42,.71,0),(.42,.71,0),(.5,.51,0)],4,steel)
jewel('crystal',[(-1,.005,0),(-.28,.86,0),(.21,1,0),(1,.005,0)],6)
jewel('feather',[(-1,.19,0),(-.77,.67,0),(-.52,.62,.18),(-.29,.98,.18),(.36,.63,.1),(.72,.34,.08),(1,.006,0)],8,gold)
jewel('jewel',[(-1,.17,0),(-.61,.81,0),(0,1,0),(.65,.77,0),(1,.19,0)],9)
lathe('vault',[(.92,-.13),(1,-.13),(1,.04),(.98,.078),(.962,.078),(.947,.064),(.932,.078),(.92,.055)],100,mat=steel)
lathe('floor',[(.001,0),(1,0),(1,-.1),(.001,-.1)],72,mat=ink)
def obj(key,pos,size,mat,rot=0,col=vault):
 o=bpy.data.objects.new(key,meshes[key]);col.objects.link(o);o.location=pos;o.scale=size;o.rotation_euler.z=rot
 o.material_slots[0].link='OBJECT';o.material_slots[0].material=mat
 return o
def rim(r,z,m,w=1,key='ring',col=vault):return obj(key,(0,0,z),(r,r,w),m,col=col)
rim(23,-9,ink,1,'floor')
for i,r in enumerate([2.4,3.8,4.4,5.6,6.45,7.3,9.1,10.6,12.4]):
 z=-8.6+i*.43
 rim(r,z,[steel,bronze,steel,steel,slate,bronze,steel,steel,bronze][i],3,'vault')
for j in range(72):
 a=j*tau/72
 def radial(key,r,z,l,w,d,m):return obj(key,(r*cos(a),r*sin(a),z),(l,w,d),m,a)
 radial('rod',8.4,-5.7,7,.28,1,steel)
 radial('rod',5.9,-4.25,.42 if j%3 else .78,.072,.15,gold)
 radial('hub',6.9,-4.24,.103,.103,.21,bronze)
 if j%3==0:
  radial('feather',9.4,-4.2,2.1,.96,.58,slate)
  radial('feather',9.4,-3.79,1.88,.62,.44,ink)
  radial('crystal',9.4,-3.26,1.4,.046,.09,amber if j%6==0 else blue)
  radial('gear',7.54,-3.22,.49,.49,.53,bronze)
  radial('jewel',7.54,-3.1,.112,.112,.112,amber)
 if j%2==0:
  radial('rod',4.42,-6.7,1.9,.55,.7,ink)
  radial('rod',4.76,-6.24,.49,.041,.086,blue)
def light(name,xyz,col,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=col;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector((0,0,-4))-o.location).to_track_quat('-Z','Y').to_euler()
light('Zénith',(-5,7,5),(.53,.73,1),1450,6)
light('Fournaise',(6,-6,1),(1,.37,.09),730,5)
light('Réacteur',(0,0,-2),(.19,.46,1),660,4)
light('Reflet',(-8,-4,1),(.22,.38,1),470,2)
cam=bpy.data.objects.new('Optique',bpy.data.cameras.new('Panorama'));sc.collection.objects.link(cam);cam.location=(0,0,14);cam.data.lens=30;sc.camera=cam
sc.world=bpy.data.worlds.new('Nuit');sc.world.color=(.008,.012,.042)
sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.max_bounces=2;sc.cycles.use_denoising=False
sc.render.resolution_x=1600;sc.render.resolution_y=1000;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=93;sc.render.filepath=str(out/'vault.jpg')
if '--quick' not in sys.argv:bpy.ops.render.render(write_still=True)
def anim(o,prop,idx,keys):
 for frame,value in keys:
  getattr(o,prop)[idx]=value;o.keyframe_insert(data_path=prop,index=idx,frame=frame)
 return o.animation_data.action.fcurves.find(prop,index=idx)
animations={}
def channel(key,keys):
 o=bpy.data.objects.new(key,None);drivers.objects.link(o);o.empty_display_size=.1
 curve=anim(o,'location',0,keys)
 animations[key]=[round(curve.evaluate(i+1),5) for i in range(121)]
channel('insert',[(1,1),(29,.55),(58,-.09),(82,.045),(121,0)])
channel('unlock',[(1,0),(41,.11),(57,.88),(70,1.03),(86,1),(121,1)])
channel('dock',[(1,1),(36,.76),(92,.31),(115,.08),(121,0)])
channel('recoil',[(1,0),(12,-.068),(33,.026),(62,-.008),(121,0)])
channel('unfold',[(1,0),(17,.08),(69,1.038),(92,.982),(121,1)])
channel('orient',[(1,1),(34,.48),(71,-.06),(99,.019),(121,0)])
channel('grow',[(1,.05),(32,.21),(90,.94),(111,1.028),(121,1)])
channel('breathe',[(1,0),(30,1),(61,0),(91,-1),(121,0)])
channel('spin',[(1,0),(121,tau)])
drivers.objects["spin"].animation_data.action.fcurves[0].keyframe_points[0].interpolation="LINEAR"
animations["spin"]=[round(drivers.objects["spin"].animation_data.action.fcurves[0].evaluate(i+1),5) for i in range(121)]
for k,m in meshes.items():
 m.calc_loop_triangles()
payload={'motion':animations,'geometry':{k:[[round(a,5) for v in m.vertices for a in v.co],[j for t in m.loop_triangles for j in t.vertices]] for k,m in meshes.items() if k!='floor'}}
(out/'titan.json').write_text(json.dumps(payload,separators=(',',':')))
# Animated assembly preview in the source file
for i in range(5):
 a=tau*i/5+pi/2
 for key,size,z,m in [('gear',.49,.14,bronze),('hub',.22,.2,gold),('jewel',.104,.35,ice)]:
  o=obj(key,(0,0,z),(size,)*3,m,a,titan)
  for j,axis in enumerate([cos(a),sin(a)]):anim(o,'location',j,[(1,axis*3),(31+i*6,axis*1.0143)])
  anim(o,'rotation_euler',2,[(1,0),(121,4)])
for r,z,m,k in [(.42,.7,ice,'jewel'),(.6125,.14,gold,'sun'),(.57,.48,gold,'ring'),(1.6,0,gold,'ring'),(1.89,-.42,bronze,'ring')]:rim(r,z,m,r,k,titan)
for i in range(9):
 a=i*tau/9;obj('crystal',(cos(a)*1.98,sin(a)*1.98,-.3),(.77,.21,.18),ice,a,titan)
for s in [-1,1]:
 for i in range(8):
  a=(0 if s==1 else pi)+s*(.62-i*.164)
  l=1.03+(7-i)*.112
  o=obj('feather',(s*1.88+l*cos(a),l*sin(a),-1+i*.086),(l,.25,.19),gold,a,titan)
  anim(o,'rotation_euler',2,[(1,a+s*1.14),(55,a+s*1.14),(101,a-s*.04),(121,a)])
  anim(o,'scale',0,[(1,.001),(56,.5*l),(100,l)])
for s in (-1,1):
 for k,x,w,h,m in [('piston',3.3,1.72,.29,steel),('rod',2.4,.85,.12,gold),('hub',2.06,.22,.22,bronze),('claw',1.8,.56,.14,gold)]:
  o=obj(k,(x*s,0,.39),(w,h,.22),m,0 if s==1 else pi,titan)
  anim(o,'location',0,[(1,(x+1.6)*s),(55,x*s),(82,x*s),(121,(x+4)*s)])
sc.frame_set(121);cam.data.lens=40
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Titan.blend'),compress=True)
