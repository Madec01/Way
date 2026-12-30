"""Run from repo root: blender -b -t 2 -P offline/pilot-blender.py"""
import bpy, math, json, os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
dest=os.path.abspath('assets/pilot')
models={}
mats=[]
for name,hexval in [('Obsidian','18203f'),('Titanium','556689'),('Steel','8797ae'),('Carbon','080d21'),('Ion','61fffe'),('Beacon','ff465a'),('Gold','ffba64')]:
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=tuple((int(hexval[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    mats.append(mat)

def start(name,dx):
    global group,offset
    group=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    models[name]=group
    offset=dx

def finish(obj,mat,bevel):
    for col in list(obj.users_collection): col.objects.unlink(obj)
    group.objects.link(obj)
    obj.data.materials.append(mats[mat])
    obj.name=group.name+' • '+mats[mat].name
    if bevel:
        mod=obj.modifiers.new('Chamfer','BEVEL')
        mod.width=bevel
        mod.segments=2
        mod.limit_method='ANGLE'

def panel(points,z,depth,mat,b=.04):
    mesh=bpy.data.meshes.new('Plate')
    n=len(points)
    pts=[(x+offset,-z+i*depth/2,y) for i in [1,-1] for x,y in points]
    faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    mesh.from_pydata(pts,[],faces)
    mesh.update()
    finish(bpy.data.objects.new('Panel',mesh),mat,b)

def box(x,y,z,w,h,d,m,b=.03):
    panel([(x-w/2,y-h/2),(x+w/2,y-h/2),(x+w/2,y+h/2),(x-w/2,y+h/2)],z,d,m,b)

def pipe(x,y,z,r,h,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=r,depth=h,location=(offset+x,-z,y))
    finish(bpy.context.object,m,.025)

start('Lock',0)
panel([(0,-1.7),(.7,-3.3),(.7,-7),(8,-7),(8,7),(.7,7),(.7,3.3),(0,1.7)],0,1.45,0,.12)
box(.15,0,.79,.2,3.42,.19,4)
for i in [-1,1]:
    def mirrored(pts):
        return [(x,y*i) for x,y in pts[::i]]
    panel(mirrored([(.32,.08),(4,.08),(3.1,2.1),(3.1,6.9),(1,6.9),(1,3.3),(.32,1.65)]),.8,.24,1)
    panel(mirrored([(.68,.35),(2.3,.35),(1.2,1.65)]),.95,.11,3)
    panel(mirrored([(.8,.5),(1.85,.5),(1.15,.84)]),1.03,.05,6,0)
    panel(mirrored([(.07,1.75),(.2,1.75),(.85,3.25),(.71,3.25)]),.77,.12,4,.015)
    for k in range(9): box(2.1,i*(3+.4*k),.96,1.42,.21,.17,3)
for j in range(3): pipe(4.5+.68*j,0,.7,.25,13.8,1+j%2)
for i in [-1,0,1]:
    box(5.5,i*4,1,4,.56,.52,1,.08)
    box(5.4,i*4,1.28,3,.1,.04,5,0)
start('Viaduct',24)
box(0,1.55,0,24,1.1,3.6,0,.15)
for i in [-1,1]:
    box(0,.15,1.75*i,24,.3,.28,2)
    box(0,1.14,1.86*i,24,.09,.1,4,0)
    for j in range(-6,6):
        x=j*2
        panel([(x,.22),(x+.22,.22),(x+1,1.06),(x+.78,1.06)],i*1.76,.18,1)
        panel([(x+1.78,.22),(x+2,.22),(x+1.22,1.06),(x+1,1.06)],i*1.76,.18,1)
        box(x+.88,1.67,i*1.81,1.74,.22,.07,6 if j%3 else 3,0)
    box(8*i,-3.1,0,1.5,9,3.4,1,.14)
    box(7.36*i,-3.1,1.76,.12,8.6,.1,5,0)
for i in range(-5,6):
    box(2*i,.74,0,.45,.53,3.52,3)
    box(2*i,.44,0,.16,.07,2.6,4,0)
start('Pylon',44)
box(0,0,0,2.6,16,2.5,0,.2)
for s in [-1,1]:
    pipe(s*1.22,0,0,.32,16,1)
    box(s*1.17,0,1.21,.12,15.8,.18,5)
for j in range(-3,4):
    box(0,j*2,1.25,1.9,1.86,.28,1,.11)
    box(0,j*2,1.4,1.45,1.46,.12,3,.08)
    for k in range(3): box(0,j*2-.38+.38*k,1.47,1.16,.11,.08,6 if k==1 else 2,0)

bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=dest+'/Boss1.blend',compress=True)

# A second export shares the silhouette but drops bevel loops for Lite.
for quality in ['structures','structures-lite']:
    if quality.endswith('lite'):
        for obj in bpy.context.scene.objects:
            for mod in obj.modifiers: mod.show_viewport=False
        bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    output={}
    for name,collection in models.items():
        dx={'Lock':0,'Viaduct':24,'Pylon':44}[name]
        verts=[]; indices=[]; colors=[]
        for ob in collection.objects:
            obj=ob.evaluated_get(deps)
            mesh=obj.to_mesh()
            mesh.calc_loop_triangles()
            base=len(verts)//3
            for v in mesh.vertices:
                p=obj.matrix_world@v.co
                verts.extend(round(x,4) for x in (p.x-dx,p.z,-p.y))
            for tri in mesh.loop_triangles:
                indices.extend(base+j for j in tri.vertices)
                colors.append(mats.index(ob.data.materials[0]))
            obj.to_mesh_clear()
        output[name]=[verts,indices,colors]
    with open(dest+'/'+quality+'.json','w') as f: json.dump(output,f,separators=(',',':'))
