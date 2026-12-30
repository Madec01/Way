"""blender -b -t 3 -P offline/orchestra-blender.py -- "$PWD" """
import bpy,sys,struct
from math import sin,cos,tau,pi
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
mats=[]
for name,col in [('Blue steel','243754'),('Brushed gold','ffb652'),('Ivory','ffedd3'),('Graphite','141326'),('Red lacquer','bc2737'),('Arc','69eeff'),('Bronze','a15a28')]:
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=tuple(i/255 for i in bytes.fromhex(col))+(1,)
    mat.metallic=.8 if len(mats) in [0,1,6] else .15
    mat.roughness=.29
    mats.append(mat)
def mesh(name,v,f,m,g,b=0):
    d=bpy.data.meshes.new(name)
    d.from_pydata(v,[],f)
    d.materials.append(mats[m])
    o=bpy.data.objects.new(name,d)
    bpy.context.collection.objects.link(o)
    o['part']=g
    if b:
        mod=o.modifiers.new('Chamfer','BEVEL')
        mod.width=b
    return o

def strip(name,v,n,m,g):
    f=[]
    for i in range(len(v)-n):
        j=i+1 if (i+1)%n else i+1-n
        f.append((i,j,j+n,i+n))
    mesh(name,v,f,m,g)

def lathe(name,x,y,profile,m,g,n=32):
    strip(name,[(x+r*cos(tau*i/n),y+r*sin(tau*i/n),z) for r,z in profile for i in range(n)],n,m,g)

def pipe(path,r,m,g,n=8):
    pts=list(map(Vector,path))
    verts=[]
    axis=Vector((0,0,1))
    for i,p in enumerate(pts):
        tangent=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        if abs(axis.dot(tangent))>.97:axis=Vector((1,0,0))
        b=tangent.cross(axis).normalized()
        axis=b.cross(tangent)
        verts.extend(p+r*(axis*cos(tau*j/n)+b*sin(tau*j/n)) for j in range(n))
    strip('Conduit',verts,n,m,g)

def box(x,y,z,w,h,d,m,g,b=.04):
    mesh('Housing',[(x+a*w/2,y+c*h/2,z+e*d/2) for e in (-1,1) for a,c in [(-1,-1),(1,-1),(1,1),(-1,1)]],
         [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],m,g,b)

# Recessed bass cabinet with a pair of flanking compression drivers.
box(0,.29,-.46,2.38,3.04,.8,0,0,.19)
box(0,.28,-.1,2.2,2.86,.19,3,0,.11)
for s in [-1,1]:
    box(s*1.12,.1,.02,.042,2,.07,5,0,.01)
    for i in range(3):box(s*.82,1.22+.14*i,.06,.33,.06,.1,1,0,.01)
for x,y,r,n in [(0,0,1,40),(-.32,1.35,.298,20),(.32,1.35,.298,20)]:
    def cone(rows,m,g=0):
        lathe('Driver',x,y,[(a*r,z*r+.045) for a,z in rows],m,g,n)
    cone([(1.04,-.04),(1.04,.09),(.99,.16),(.94,.16),(.9,.06)],0)
    cone([(.99,.162),(.955,.162)],1)
    cone([(.945,.08),(.9,.145),(.84,.18),(.77,.125),(.75,.07)],3)
    cone([(.765,.1),(.73,.09)],5)
    cone([(.74,.08),(.54,-.055),(.32,-.13),(.23,-.11)],0,1)
    cone([(.33,-.105),(.31,-.085),(.23,.04),(.13,.105),(.001,.12)],1,1)
    cone([(.372,-.103),(.35,-.11)],5,1)
for i in range(12):
    a=tau*i/12
    lathe('Bolt',cos(a),sin(a),[(.034,.14),(.034,.18),(.001,.18)],2,0,6)

# Cantilevered cabinets, anchored back into the street wall.
for y in [-.81,1.22]:
    box(0,y,-1.92,.76,.25,2.4,0,0)
    box(0,y+.14,-1.92,.58,.04,2.4,1,0,.01)
    pipe([(0,y,-3.),(0,y-.74,-3.6),(0,y-.74,-4.8)],.11,0,0)

# Flared double-wall bell, tuning bow, crooks and independent valve caps.
profile=[(.12,-2.62),(.15,-.67),(.19,-.25),(.28,.11),(.45,.41),(.68,.61),(.99,.73),(1.04,.78)]
lathe('Pavillon',0,0,profile,1,2,40)
lathe('Resonator',0,0,[(r*.96,z) for r,z in profile[::-1]],6,2,40)
lathe('Rolled rim',0,0,[(.99,.72),(1.08,.76),(1.08,.82),(1.01,.85),(.98,.77)],1,2,40)
lathe('Throat',0,0,[(.18,-.34),(.001,-.34)],5,2)
for i in range(3):
    x=.52+i*.32
    pipe([(x,-.65,-.61),(x,1.05,-.61)],.128,1,2)
    pipe([(x,.92,-.61),(x,1.57,-.61)],.055,0,3+i)
    box(x,1.57,-.61,.26,.09,.26,2,3+i)
    for y in (-.43,.93):box(x,y,-.61,.31,.095,.31,6,2)
    pipe([(x,-.22,-.65),(x,-.22,-2-i*.23),(x,-.46,-2-i*.23),(x,-.46,-.65)],.068,1,2)
for y in [-.11,.25]:
    pipe([(0,y,-.6),(2.9,y,-.6)],.084,1,2)
pipe([(2.42,-.11,-.6),(3.36,-.11,-.6),(3.5,.07,-.6),(3.36,.25,-.6),(2.42,.25,-.6)],.104,6,6)
pipe([(0,0,-2.6),(0,-.8,-2.6),(.3,-1.15,-2.6),(1.63,-1.15,-2.6),(1.9,-.85,-2.6),(1.9,1.42,-2.6),(2.25,1.75,-2.6),(2.25,1.75,-5.7)],.14,1,2)
# Suspended taiko, tension rods, skin and hinged beater.
lathe('Taiko',0,0,[(.88,-1.02),(1,-.8),(1.035,-.4),(1,0)],4,7)
for z in (-1,0):
    lathe('Hoop',0,0,[(.96,z-.13),(1.08,z-.09),(1.08,z+.04),(.96,z+.04)],1,7)
for i in range(16):
    x,y=1.04*cos(tau*i/16),1.04*sin(tau*i/16)
    pipe([(x,y,-.9),(x,y,.04)],.032,0,7,5)
    lathe('Stud',x,y,[(.039,.04),(.001,.096)],3,7,6)
lathe('Hide',0,0,[(.98,.02),(.78,.02),(.36,.02),(.001,.02)],2,8)
lathe('Seal',0,0,[(.29,.032),(.001,.032)],4,8)
for s in [-1,1]:
    pipe([(s*.81,.38,-.3),(s*1.54,2.2,-.3)],.064,1,7)
box(0,2.18,-.35,7,.26,.39,0,7)
box(0,2.17,-.13,6.8,.044,.04,5,7,.01)
pipe([(1.55,1.98,-.38),(1.55,1.98,.26),(1.18,1.55,.26)],.108,6,7)
pipe([(1.18,1.55,.26),(0,0,.26)],.083,1,9)
lathe('Hammer',0,0,[(.001,.032),(.18,.06),(.226,.14),(.226,.38),(.165,.47),(.001,.47)],3,9,16)
lathe('Ferrule',0,0,[(.23,.29),(.23,.35)],1,9,16)

deps=bpy.context.evaluated_depsgraph_get()
vertices={}
indices=[]
for o in bpy.context.scene.objects:
    data=o.evaluated_get(deps).data
    data.calc_loop_triangles()
    for tri in data.loop_triangles:
        for i in tri.vertices:
            v=data.vertices[i].co
            key=struct.pack('<3h3bBBx',*(round(x*2000) for x in v),*(round(x*127) for x in tri.normal),mats.index(o.data.materials[0]),o['part'])
            indices.append(vertices.setdefault(key,len(vertices)))
    o.rotation_euler.x=pi/2
    o.location.x=[-4,0,4][int(o['part']>=2)+int(o['part']>=7)]
with (root/'tracks/boss1/orchestra.bin').open('wb') as f:
    f.write(struct.pack('<I',len(vertices)))
    f.write(b''.join(vertices))
    f.write(struct.pack('<%dH'%len(indices),*indices))
print(len(vertices),len(indices)//3)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/orchestra.blend'))
