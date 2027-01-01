"""Blender 4.3 • wing linings and crown mechanisms. blender -b -t 2 -P art/vault123.py
Local +Y is the mounting normal in game space, -Z the visitor's direction.
102 frames / action. The socket trajectory and assembly offsets are sampled
separately so one articulated component can serve an entire row on mobile.
"""
from pathlib import Path
src=Path(__file__).with_name('strata119.py')
# Use the original modelling library, palette and project coordinate convention.
exec(compile(src.read_text().split('def voronoi(')[0],str(src),'exec'))

def keel(p,q,r,mat):
 # triangular bevel embedded in the substrate
 side=(q-p).normalized().cross(Y)
 a=[p-side*r,p-Y*r*.83,p+side*r]
 b=[v+q-p for v in a]
 bands(a,b,[mat,mat,2])

def pinion():
 # dorsal ridge, nested barbs, tapered split tips, dark reverse
 points=[0,.17,.36,.53,.74,.91,1] if lite else [0,.08,.19,.32,.43,.475,.54,.67,.71,.83,.94,1]
 for side in (-1,1):
  for i,t in enumerate(points):
   spine=V((.28*t*t-.11*t,-.06-.165*sin(t*2.7),-t))
   width=(.42 if side<0 else .54)*(.22+.89*sin(t*pi)**.73)*(1-.9*t**9)
   cut=(i in (5,8)) and not lite
   rim=spine+V((side*width*(.63 if cut else 1),.115*width+.012,-width*.30))
   back=spine+Y*(.105-.097*t)
   if i:
    face(1 if side>0 else 0,last,spine,rim,edge)
    face(9,old,edge,rim,back)
    if side==1:keel(last,spine,.029-.018*t,4)
    if not lite and i in (2,4,6,9):
     keel(last,rim,.011,3)
     keel(last.lerp(spine,.4),rim.lerp(edge,.22),.005,2)
    elif lite and i==3:keel(last,rim,.01,3)
   else:face(2,back,rim,spine)
   edge,last,old=rim,spine,back
  face(2,back,spine,rim)
 if not lite:
  tor(V((0,-.045,0)),Y*.074,Z*.076,.018,3,10,3)

def tooth():
 # deep fluted claw with hooked tip and interrupted golden inlay
 rings=[]
 for i,(y,x,z,w) in enumerate([(0,0,0,.49),(-.19,0,-.04,.45),(-.61,.12,-.2,.26),(-.83,.24,-.24,.14),(-1,.43,-.23,.005)]):
  if lite and i==3:continue
  p=V((x,y,z))
  ring=[p+V((cos(tau*k/6)*w,0,sin(tau*k/6+.08)*w)) for k in range(6)]
  if rings:
   bands(rings[-1],ring,[1,5,0,9,0,2])
   beam(rings[-1][2],ring[2],.021,4,X)
   if not lite:beam(rings[-1][1],ring[1],.017,3,X)
  else:face(9,*ring)
  rings.append(ring)
 face(3,*rings[-1])
 if not lite:
  for side in (-1,1):
   crag(V((side*.31,-.085,.11)),V((side*.21,-.47,.06)),.14,4,True)

def flake():
 # bevelled igneous slab, sinuous branching seam
 corners=[(-.51,.34),(-.48,-.41),(-.07,-.56),(.38,-.47),(.52,.11),(.34,.48),(-.25,.55)]
 rim=[V((x,.035*sin(i*3.47),z)) for i,(x,z) in enumerate(corners)]
 core=V((-.07,-.15,0))
 bed=[v*.86+Y*.23 for v in rim]
 face(9,*bed)
 bands(rim,bed,[1,2,9,1,6,0,9])
 for i,p in enumerate(rim):
  face([9,0,1,0,9,0,1][i],rim[i-1],p,core)
  if i in (2,5,6):
   keel(core,p,.014,4 if i==2 else 6)
   if not lite:keel(core.lerp(p,.42),rim[i-1].lerp(p,.52),.009,3)
 if not lite:
  for a in range(3):crag(V((.28+.07*a,-.03,.22)),V((-.05,-.10,.14)),.055)

def glass():
 # polished obsidian reverse, amethyst face, cloven rose-cut tips
 rim=[V((x,0,z)) for x,z in [(-.56,.38),(.51,.43),(.19,-.49),(.06,-.72)]]
 mid=V((0,-.23,.07))
 bed=[v*.87+Y*.16 for v in rim]
 bands(rim,bed,[3,1,2,0])
 for i,q in enumerate(rim):
  face([0,5,7,9][i],q,rim[i-1],mid)
  face(9,q*.87+Y*.16,bed[i-1],Y*.3)
  if i in (0,2):keel(mid,q,.023,4)
  if not lite:
   keel(rim[i-1],q,.014,3)
   keel(mid.lerp(q,.23),mid.lerp(rim[i-1],.23),.009,6)
def rail():
 # Stepped portal cross-section. Distinct inlay on side facing the convergence.
 outer=[V((x,y,.0)) for x,y in [(-.5,.2),(-.42,-.01),(-.32,-.07),(.35,-.07),(.46,.02),(.5,.2)]]
 other=[p-Z for p in outer]
 bands(outer,other,[9,0,2,1,0,9])
 face(2,*outer);face(9,*other)
 for x in (-.265,.28):keel(V((x,-.071,0)),V((x,-.071,-1)),.018,4 if x<0 else 3)
 if not lite:
  for k in range(3):
   a=V((-.21,-.07,-k/3-.01));b=a+X*.42-Z*.24
   keel(a,b,.017,2)

def action(name,build,start,keys):
 global C
 C=bpy.data.collections.new(name)
 S.collection.children.link(C);C['base']=conv(V(start))
 mesh(name)
 build()
 obj=end([(f/100,d,r) for f,d,r in keys],name)
 obj.animation_data.action.name=name+' • open'
 return obj

def export(parts,lite):
 # Evaluate the actual keys from Blender for a 4-tick quaternion track.
 blob=bytearray()
 for obj in parts:
  base=V(obj.users_collection[0]['base'])
  frames=[]
  for f in range(0,101,4):
   S.frame_set(f)
   q=obj.rotation_quaternion.normalized()
   frames+=list(back(obj.location-base))+[q.x,q.z,-q.y,q.w]
  m=obj.data
  m.calc_loop_triangles()
  verts={};idx=[]
  for tri in m.loop_triangles:
   for j in tri.vertices:
    key=(j,tri.material_index)
    idx.append(verts.setdefault(key,len(verts)))
  blob+=struct.pack('<16sHH',obj.name.encode(),len(verts),len(idx))
  blob+=struct.pack('<%df'%len(frames),*frames)
  for v,c in verts:
   blob+=struct.pack('<hhhH',*[round(x*16000) for x in back(m.vertices[v].co)],c)
  blob+=struct.pack('<%dH'%len(idx),*idx)
  if len(idx)%2:blob+=bytes(2)
  print(obj.name,len(verts),len(idx)//3)
 (ROOT/'tracks/myboy'/('vault123'+('-lite' if lite else '')+'.bin')).write_bytes(blob)
for lite in (True,False):
 random.seed(123)
 init()
 S.frame_end=100
 parts=[
  action('Penna',pinion,(-2,0,0),[(0,O,(-.13,0,0)),(32,(0,.02,0),(.09,.08,.12)),(76,(0,.06,0),(.78,-.18,.27)),(100,(0,0,0),(1.05,-.27,.14))]),
  action('Fang',tooth,(-1,0,0),[(0,(0,-.19,0),(-.12,0,-.13)),(32,(0,.03,.03),(.05,0,.08)),(88,(0,.7,-.15),(.39,.04,.32)),(100,(0,.64,-.13),(.31,.04,.29))]),
  action('Rift',flake,(0,0,0),[(0,O,(0,0,0)),(12,(.03,.28,-.04),(-.28,.21,.08)),(52,(-.18,1.3,-.48),(1.7,-.34,1.2)),(76,(-.31,.91,-.26),(2.58,-.16,2.4)),(100,(0,.18,0),(pi,0,pi))]),
  action('Facet',glass,(1,0,0),[(0,O,(0,0,0)),(24,(.15,-.08,.04),(.35,.17,.07)),(60,(.53,.39,-.11),(1.24,.36,.03)),(100,(.13,.54,-.22),(2.76,-.28,-.24))]),
  action('Fold',rail,(2,0,0),[(0,(0,1.75,0),(-.33,.16,.12)),(44,(0,1.19,.13),(.48,.42,.28)),(80,(-.05,.17,.05),(.06,.13,.06)),(100,O,(0,0,0))])
 ]
 export(parts,lite)
 S.frame_set(0)
 if not lite:
  bpy.context.preferences.filepaths.save_version=0
  bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/vault123.blend'),compress=True)
