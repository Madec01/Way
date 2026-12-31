"""blender -b -t 3 -P offline/robots110.py"""
import bpy,struct,math
from pathlib import Path
from mathutils import Vector,Matrix
from math import pi
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=120
scene.frame_end=22656
out=Path('tracks/roboticdancebattle')
file=(out/'models.bin').open('wb')
white='fff2d6';ink='263142';steel='8295ab';black='091125';orange='ff7622';brass='ffa853'
mats={}
def v(x,y,z):return Vector((x,-z,y))
def pivot(name,x=0,y=0,z=0,parent=None):
 global part
 part=bpy.data.objects.new(name,None)
 scene.collection.objects.link(part)
 part.parent=parent or root
 part.location=v(x,y,z)
 part.empty_display_size=.06
 joints[name]=part
 return part
def block(col,x,y,z,w,h,d,r=.008,axis=None,tilt=0):
 if axis:bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.5,depth=1)
 else:bpy.ops.mesh.primitive_cube_add(size=1)
 o=bpy.context.object
 o.parent=part
 o.location=v(x,y,z)
 o.name=part.name+' / '+col
 m=Matrix.Diagonal((w,d,h,1))
 if axis:m=m@Matrix.Rotation(pi/2 if axis!='Y' else 0,4,'Y' if axis=='X' else 'X')
 o.data.transform(Matrix.Rotation(tilt,4,'Y')@m)
 if col not in mats:
  ma=bpy.data.materials.new(col)
  ma.diffuse_color=tuple((c/255)**2.2 for c in bytes.fromhex(col))+(1,)
  mats[col]=ma
 o.data.materials.append(mats[col])
 if r:
  mod=o.modifiers.new("Chanfrein","BEVEL")
  mod.width=r;mod.segments=2 if r>.03 else 1
def disc(col,x,y,z,w,d,axis='Z'):
 block(col,x,y,z,d if axis=='X' else w,d if axis=='Y' else w,d if axis=='Z' else w,0,axis)
for i in range(3):
 joints={}
 root=bpy.data.objects.new(['Étincelle','Cargo','Vigie'][i],None)
 scene.collection.objects.link(root)
 root.location.x=[0,2,-2][i]
 big=i==1;watch=i==2
 shell=[white,'5483a5','912439'][i]
 trim=[orange,brass,'ff5240'][i]
 k=[1,1.23,1.22][i]
 root.scale=(k,)*3
 hy=[.86,.8,1.08][i];cy=hy+.42;dy=cy+(.28 if watch else .33)
 pivot('hip',0,hy)
 block(ink,0,0,0,.4,.19,.28,.05)
 block(shell,0,-.013,.11,.29,.118,.10,.026)
 for j in range(4):disc(steel if j%2 else ink,0,.106+j*.045,0,.213,.046,'Y')
 pivot('chest',0,cy)
 w=.73 if big else .49
 block(shell,0,-.045,0,w,.4 if big else .33,.36,.065)
 block(ink,0,.115,0,w*.7,.102,.22,.025)
 disc(steel,0,.165,0,.144,.186,'Y')
 block(ink,0,0,-.19,w*.65,.22,.114,.03)
 for j in range(4):block(steel,0,-.08+j*.05,-.249,w*.49,.02,.01,0)
 if i:
  block(ink,0,-.04,.18,w*.84,.225,.043,.018)
  for j in range(6):block(trim if j in (0,5) else steel,(j-2.5)*w*.116,-.04,.207,.04,.16,.02,.003,tilt=.2)
 else:
  disc(ink,0,-.037,.169,.248,.085)
  disc(steel,0,-.037,.21,.198,.018)
  disc(black,0,-.037,.218,.173,.02)
  pivot('heart',0,-.037,.231,joints['chest'])
  disc(orange,0,0,0,.143,.014);disc('ffdc78',0,0,.01,.088,.015)
 head=pivot('head',0,dy)
 h=[.452,.378,.285][i];w=[.636,.5,.602][i]
 block(shell,0,0,0,w,h,.44,.092)
 block(ink,0,-.01,.094,w*1.01,h*.81,.319,.082)
 block(black,0,-.01,.15,w*.976,h*.717,.248,.078)
 for e in (-1,1):
  disc(ink,e*w*.5,.014,0,.205,.069,'X');disc(trim,e*(w*.5+.036),.014,0,.159,.024,'X')
  disc(steel,e*(w*.5+.05),.014,0,.088,.016,'X')
  block(steel,e*.166,.067,.276,.066,.007,.004,0)
 if not i:
  for j in range(3):block(steel,-.123+j*.018,.198,.169,.006,.02+j*.009,.005,0,tilt=-.46)
  pivot('whip',-.19,.205,-.054,head)
  disc(ink,0,.098,0,.027,.207,'Y');disc(trim,0,.211,0,.069,.076,'Y')
 elif big:
  block(brass,0,.177,.045,.58,.104,.53,.038)
  pivot('jaw',0,-.157,.19,head)
  block(steel,0,0,0,.374,.108,.174,.022)
  for j in range(5):block(ink,(j-2)*.059,0,.089,.03,.063,.01,0)
 else:
  disc(ink,0,.167,0,.26,.286);disc(trim,0,.167,.143,.214,.043);disc('ffac80',0,.167,.17,.126,.024)
 for e,s in ((-1,'R'),(1,'L')):
  pivot('eye'+s,e*.105,0,.278,head)
  block(['ffe07b','84f9ff','ff3a27'][i],0,0,0,.15 if watch else .075,.035 if watch else .123,.025,.012)
  for n,a,b,len_ in [('thigh',.136,hy,(hy-.09)/2),('shin',.136,(hy+.09)/2,(hy-.09)/2),('arm',.427 if big else .316,cy,.31),('piston',.427 if big else .316,cy-.31,.31)]:
   pivot(n+s,e*a,b)
   width=(.225 if n=='piston' else .184) if big else (.105 if watch else .141)
   disc(ink,0,0,0,width,width*1.14,'X')
   disc(steel,e*width*.58,0,0,width*.67,.016,'X')
   disc(trim,e*width*.63,0,0,width*.37,.011,'X')
   disc(steel,0,-len_*.51,0,width*.53,len_,'Y')
   block(shell,0,-len_*.49,0,width,len_*.57,width,.029)
   block(trim,0,-len_*.683,0,width*1.025,.028,width*1.025,.008)
  pivot('foot'+s,e*.136,.09)
  block(ink,0,-.061,.044,.202,.058,.332,.019)
  block(shell,0,-.004,.039,.194,.1,.326,.032)
  block(trim,0,-.002,.199,.128,.031,.013,0)
  palm=pivot('hand'+s,e*a,cy-.62)
  block(ink,0,0,0,.17,.135,.14,.026)
  block(shell,0,0,.058,.155,.122,.061,.018)
  if e==1:block(trim,0,0,.091,.029,.114,.009,0,tilt=.27)
  for j in (-1,1):
   pivot(('index' if j==1 else 'grip')+s,j*.046,.044,0,palm)
   block(steel,0,.052,0,.063,.138,.079,.011)
   block(brass if big else shell,-j*.009,.126,0,.077,.068,.088,.012)
   if big:block(ink,-j*.032,.165,0,.088,.054,.079,.011)
 bpy.context.view_layer.update()
 dg=bpy.context.evaluated_depsgraph_get()
 for name,p in joints.items():
  data=[]
  for obj in p.children:
   if obj.type!='MESH':continue
   mesh=obj.evaluated_get(dg).data
   mesh.calc_loop_triangles()
   color=bytes.fromhex(obj.data.materials[0].name)
   for tri in mesh.loop_triangles:
    for idx in tri.vertices:
     x,y,z=obj.matrix_local@mesh.vertices[idx].co
     data.append(struct.pack('<hhh',round(10000*x),round(10000*z),round(-10000*y))+color)
  file.write(struct.pack('<B12sH',i,name.encode(),len(data))+b''.join(data))
file.close()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str((Path('art/roboticdancebattle/Atelier.blend')).resolve()),compress=True)
