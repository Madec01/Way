"""From repository root: blender -b --factory-startup --python-exit-code 1 -P offline/hall110.py
Optional argument after -- is the destination for the editable .blend.
All dimensions are metres. Model in game coordinates and rotate to Blender Z-up.
"""
import bpy, json, sys
from mathutils import Vector, Matrix
from pathlib import Path
from math import sin, cos, pi, radians
out=Path('tracks/roboticdancebattle')
moves=json.loads((out/'sync.json').read_text())['staging']['rotations']
scene=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=30
scene.frame_start=0
scene.frame_end=5664
palette=[
 ('Graphite','192634'),('Fonte','334a60'),('Acier','5f7990'),('Alu','8fa9bb'),
 ('Email','ccd5cd'),('Bande','267e92'),('Diode','8deaff'),('Tube','fff1cc'),
 ('Vitre','345467'),('Signal','e9c36c'),('Gomme','0b131e'),('Chrome','adc4cd')]
mats=[]
for name,h in palette:
 m=bpy.data.materials.new(name)
 m.diffuse_color=[(v/255)**2.2 for v in bytes.fromhex(h)]+[1]
 mats.append(m)
turn=Matrix.Rotation(pi/2,3,'X')
pieces={}
vertices=[]; faces=[]; colors=[]
def sweep(rings,mat,center,rot,side=None):
 n=len(rings[0]); start=len(vertices)
 for ring in rings:
  vertices.extend(turn@(rot@Vector(v)+Vector(center)) for v in ring)
 def face(indices,m):
  faces.append([start+i for i in indices]); colors.append(m)
 face(range(n-1,-1,-1),mat)
 for k in range(len(rings)-1):
  for i in range(n):
   a=k*n+i; b=k*n+(i+1)%n
   face([a,b,b+n,a+n],side if side!=None else mat)
 face(range(len(rings)*n-n,len(rings)*n),mat)
def box(m,x,y,z,w,h,d,c=0,a=0,axis='Z',s=None):
 u=w/2; v=h/2
 points=[(-u+c,-v),(u-c,-v),(u,-v+c),(u,v-c),(u-c,v),(-u+c,v),(-u,v-c),(-u,-v+c)] if c else [(-u,-v),(u,-v),(u,v),(-u,v)]
 sweep([[(i,j,k) for i,j in points] for k in [-d/2,d/2]],m,(x,y,z),Matrix.Rotation(a,3,axis),s)
def drum(m,x,y,z,r,d,n=12,axis='Z',s=None):
 rot={'X':Matrix.Rotation(pi/2,3,'Y'),'Y':Matrix.Rotation(-pi/2,3,'X'),'Z':Matrix.Identity(3)}[axis]
 sweep([[(r*cos(i*2*pi/n),r*sin(i*2*pi/n),k) for i in range(n)] for k in [-d/2,d/2]],m,(x,y,z),rot,s)
def finish(name):
 me=bpy.data.meshes.new(name)
 me.from_pydata(vertices,[],faces)
 for mat in mats: me.materials.append(mat)
 for p,idx in zip(me.polygons,colors): p.material_index=idx
 me.update()
 me.calc_loop_triangles()
 obj=bpy.data.objects.new(name,me)
 scene.collection.objects.link(obj)
 pieces[name]=obj
 vertices.clear(); faces.clear(); colors.clear()

# Deep service galleries. Lattice, rails, windows, suspended fluorescent tubes.
box(0,0,-18,0,15,.5,12)
for i in [-1,1]:
 x=5.1*i
 box(1,x,-15,0,.68,5.9,1.3,.14)
 box(2,x,-12.1,0,1.25,.25,12)
 box(1,x,-15.5,0,.27,.39,12.4,0,.28*i,'X')
 box(6,x,-11.94,1,.16,.08,7)
 drum(2,3*i,-13.6,0,.48,12,8)
 drum(1,3*i,-13.6,1,.57,.45,8)
 box(2,0,-12.6,i*5.7,10.8,.4,.34)
 box(7,0,-12.36,i*5.7,4,.09,.18)
for j in range(6):
 box(8 if j%3 else 6,0,-17.67,j*1.6-4,4,.12,1.2)
finish('gallery')

# Cast arc segment with a recessed central strip, chevrons, clamps and a split sill.
box(1,0,-9,0,7.15,1.52,1.85,.44,s=0)
box(2,0,-8.79,.94,6.85,1.25,.14,.36)
box(0,0,-8.77,1.04,5.96,.89,.12,.27)
box(5,0,-8.73,1.13,3.8,.49,.09,.16)
box(6,0,-8.68,1.19,3.25,.11,.08)
for i in [-1,1]:
 box(4,i*2.52,-8,0,1.36,1.21,2.38,.22,s=2)
 box(1,i*2.52,-7.95,1.2,1.1,.71,.12,.13)
 drum(10,i*2.52,-7.95,1.29,.29,.12,8)
 drum(3,i*2.52,-7.95,1.38,.18,.1,6)
 box(0,i*3,-9.6,0,1,1.1,2.2,.19)
 box(3,i*3,-9.56,1.18,.83,.68,.18,.11)
 box(1,i*2.42,-8.7,0,.65,.55,12)
 box(6,i*2.42,-8.41,0,.084,.05,12)
 for j in range(3): box(9,i*(2.14+j*.34),-7.52,1.215,.13,.2,.08,0,-.4*i)
finish('arch')

# Distant LOD, preserving the silhouette and luminous guides.
box(1,0,-8.8,0,7,1.35,1.82)
box(6,0,-8.68,1.02,3.25,.12,.08)
for i in [-1,1]:
 box(4,i*2.52,-8,0,1.36,1.21,2.38,s=2)
 box(6,i*2.42,-8.41,0,.084,.05,12)
finish('span')

# Twin hydraulic shoe, offset linkages, luminous compression gauge
box(2,0,-.03,0,4,.68,2.4,.22,s=1)
box(4,0,.3,0,3.53,.39,2.18,.14)
box(10,0,.54,0,3.21,.16,2)
box(0,0,-.03,1.24,2.64,.42,.16,.1)
for j in range(5): box(6 if j<4 else 7,j*.45-.9,-.03,1.34,.32,.16,.06)
for i in [-1,1]:
 drum(3,i*1.3,-1.7,0,.26,3,8,'Y')
 drum(0,i*1.3,-.56,0,.44,.47,8,'Y')
 drum(4,i*1.3,-.86,0,.36,.15,8,'Y')
 box(5,i*1.64,.01,1.26,.39,.39,.16,.06)
finish('shoe')

# Wheel on an independent axle, twelve teeth with a single painted registration mark.
drum(1,0,0,0,1.33,.46,24,s=3)
drum(10,0,0,.26,1.1,.12,24)
for j in range(12):
 a=j*pi/6
 box(4 if not j else 2,-1.39*sin(a),1.39*cos(a),0,.38,.35,.4,0,a)
 if j%2: box(5 if j==1 else 3,-.67*sin(a),.67*cos(a),.36,.19,.86,.14,0,a)
drum(2,0,0,.42,.5,.28,12)
drum(6,0,0,.59,.31,.09,12)
drum(0,0,0,.67,.19,.12,6)
finish('wheel')

# Ejecting locking bolt
box(0,0,0,0,.8,1.8,1.45,.11)
box(5,0,.5,0,1.05,.64,1.68,.1)
box(7,0,.55,.88,.62,.1,.1)
finish('bolt')

# Belt return / hinged steps, individual rollers
box(1,0,-.24,0,4.52,.47,1.37,.13)
for i in [-1,1]:
 box(0,i*2.18,.1,0,.38,.99,1.35,.14)
 box(7,i*2.18,.62,0,.19,.08,.56)
finish('roller')
drum(2,0,0,0,.42,4,10,'X',3)
box(5,0,.413,0,3.84,.02,.10)
finish('axle')

# Lacquered panel bank on reverse of gallery; facets rake the reflections.
box(0,0,-.24,0,6.1,.45,9.3,.14)
for i in range(4):
 for j in range(5):
  box(11 if (j+i)%3 else 8,1.47*i-2.205,0,1.8*j-3.6,1.39,.12,1.72,0,(-1)**(j+i)*.07,'X',11 if (j+i)%3 else 8)
for i in [-1,1]:
 box(6,i*3,.02,0,.09,.16,8.9)
finish('mirror')

# Oversized deco mirror petals and the workshop's ceiling light banks.
box(1,0,-.27,0,3.52,.47,7.8,.2)
for i in range(-2,3):
 box(11,i*.69,0,0,.64,.12,7.4,0,i*.085,'Z')
for i in [-1,1]:
 box(7,i*1.83,-.06,0,.09,.13,7.6)
 box(6,0,.05,i*3.86,3.35,.1,.11)
finish('petal')


# Distinct transfer arm for the eight-way sorting rosette
box(2,0,1,0,.76,2.64,.67,.17,s=0)
box(0,0,1,.34,.42,1.7,.12,.095)
box(6,0,1,.42,.12,1.3,.06)
for y in [0,2.2]:
 drum(1,0,y,0,.56,.96)
 drum(4,0,y,.52,.45,.16)
 drum(10,0,y,.63,.24,.14,8)
for i in [-1,1]:
 box(3,i*.62,2.95,0,.34,1.17,.54,.07,-i*.38)
 box(5,i*.72,3.63,0,.31,.59,.52,.06,i*.49)
finish('fork')

# Linked assemblies, spaced along the production line for editing. Each timed
# pivot serves both as a preview and as the animation source for the renderer.
curves=[]
for i,move in enumerate(moves):
 start,end=move['startMs']/1000,move['endMs']/1000
 a=radians(move['deltaDeg'])
 root=bpy.data.objects.new(move['part'],None)
 scene.collection.objects.link(root)
 root.location.y=i*14
 scene.timeline_markers.new(move['part'],frame=round(start*30))
 for j in range(8):
  arm=bpy.data.objects.new('Secteur %02d'%j,None)
  scene.collection.objects.link(arm)
  arm.parent=root
  arm.rotation_euler.y=j*pi/4
  nodes=[('gallery',0,0),('arch',0,0),('shoe',-7.5,0),('wheel',-9.36,1.3)]
  if i in (0,7,13): nodes=[('fork',-10.4,0)]
  if i==13: nodes.append(('petal',-11.4,0))
  if i in (3,6): nodes=[(key,y,z*1.6) for z in range(-2,3) for key,y in [('roller',-7.8),('axle',-7.7)]]
  if i in (10,12,14): nodes=[('mirror',-8,0)]
  for name,y,z in nodes:
   o=pieces[name].copy(); scene.collection.objects.link(o)
   o.parent=arm; o.location=turn@Vector((0,y,z))
  if i==9:
   for p,r in [(0,0),(.18,2),(.46,3.8),(.76,3.3),(.95,-.08),(1,0)]:
    arm.location=turn@Vector((sin(j*pi/4)*r,-cos(j*pi/4)*r,0))
    arm.keyframe_insert('location',frame=(start+p*(end-start))*30)
 frames=[(0,0),(.26,.17),(.79,.944),(.94,1.005),(1,1)]
 if i==0: frames=[(0,0),(.1,1.045),(.17,.99),(.26,1),(1,1)]
 if i==1: frames=[(0,0),(.13,.25),(.58,.27),(.80,.97),(1,1)]
 if i in (11,12): frames=[(0,0),(.15,.102),(.5,.5),(.85,.898),(1,1)]
 if i==9: frames=[(0,0),(.18,.01),(.69,.98),(.90,1.012),(1,1)]
 if i==13: frames=[(0,0),(.13,0),(.66,.93),(1,1)]
 for p,v in frames:
  root.rotation_euler.y=a*v
  root.keyframe_insert('rotation_euler',index=1,frame=30*(start+(end-start)*p))
 def sample(obj,path,index):
  fc=obj.animation_data.action.fcurves.find(path,index=index)
  return [round(fc.evaluate((start+(end-start)*k/128)*30),6) for k in range(129)]
 curves.append([start,end,sample(root,'rotation_euler',1)])
 if i==9: expansion=[round(-v/cos(7*pi/4),5) for v in sample(arm,'location',2)]
# The browser shares indexed flat vertices per face, quantized positions (mm)
# and octant-independent signed normals. Rebuild from the Blender meshes.
models={}
for name,obj in pieces.items():
 me=obj.data
 data=[]; idx=[]; seen={}
 for tri in me.loop_triangles:
  n=turn.transposed()@tri.normal
  for vi in tri.vertices:
   p=turn.transposed()@me.vertices[vi].co
   key=tuple(round(v*1000) for v in p)+tuple(round(v*127) for v in n)+(tri.material_index,)
   if key not in seen:
    seen[key]=len(seen); data.extend(key)
   idx.append(seen[key])
 models[name]=[data,idx]
 bpy.data.objects.remove(obj,do_unlink=True)
json_out=dict(models=models,curves=curves,expansion=expansion,palette=[h for name,h in palette])
(out/'hall.json').write_text(json.dumps(json_out,separators=(',',':')))
scene.frame_set(3400)
if '--' in sys.argv:
 bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[-1]).resolve()),compress=True)
