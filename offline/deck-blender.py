"""blender -b --factory-startup -P offline/deck-blender.py

Model the two RIFT thumb stations in local +Z, then export one shared
mechanism and the evaluated Blender animation curves. One Blender unit
equals one control radius on screen. Rig links to a normalized action
instead of seconds so the master audio clock drives the mechanism.
"""
import bpy
import sys
dual = "--dual" in sys.argv
import json
import math
from math import cos, sin, pi
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.frame_start=1
scene.frame_end=25
scene.render.fps=24
bpy.context.preferences.filepaths.save_version=0
palette = {
    'Ceramic': '181d2b',
    'Titanium': '67738f',
    'Chamfer': '9cb3c8',
    'Seal': '090b16',
    'Copper': 'bc7348',
    'Phosphor': '519cff',
    'Safety': 'ffc570',
}
mats=[]
for name,hexcode in palette.items():
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((int(hexcode[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=m.diffuse_color
    p.inputs['Metallic'].default_value=.57
    p.inputs['Roughness'].default_value=.32
    if len(mats)>=5:
        p.inputs['Emission Color'].default_value=m.diffuse_color
        p.inputs['Emission Strength'].default_value=1.6
    mats.append(m)

rigs={}
def pivot(name,keys):
    global parent
    parent=bpy.data.objects.new(name,None)
    scene.collection.objects.link(parent)
    rigs[name]=parent
    for frame,z,y,a,scale in keys:
        parent.location=(0,y,z)
        parent.rotation_euler.z=a
        parent.scale=(scale,scale,1)
        for key in ['location','rotation_euler','scale']:
            parent.keyframe_insert(data_path=key,frame=frame)

def part(name,m,b=0):
    ob=bpy.context.object
    ob.parent=parent
    ob.name=name
    ob.data.materials.append(mats[m])
    if b:
        mod=ob.modifiers.new('Fraise','BEVEL')
        mod.width=b
        mod.segments=1
    return ob

def box(name,x,y,z,w,h,d,m,bevel=.018,angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    ob=bpy.context.object
    for v in ob.data.vertices:
        v.co.x*=w
        v.co.y*=h
        v.co.z*=d
    ob.rotation_euler.z=angle
    return part(name,m,bevel)

def disk(name,z,r,d,m,n=40,b=.018,x=0,y=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d,location=(x,y,z))
    return part(name,m,b)

def arc(name,z,ri,ro,a,b,m,n=36):
    verts=[]
    faces=[]
    for i in range(n+1):
        angle=a+(b-a)*i/n
        for r in [ri,ro]:
            verts.append((r*cos(angle),r*sin(angle),z))
        k=2*i
        if i: faces.append((k-2,k-1,k+1,k))
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(verts,[],faces)
    geo.materials.append(mats[m])
    ob=bpy.data.objects.new(name,geo)
    scene.collection.objects.link(ob)
    ob.parent=parent

pivot('Station',[(1,0,0,0,1)])
disk('Socle',0,1.255,.26,3,12,.06)
disk('Pare-chocs',.124,1.195,.145,1,24,.04)
disk('Lunette',.212,1.13,.098,0,32,.02)
disk('Gorge',.258,1.012,.045,3,36)
for j in range(4):
    a=j*pi/2
    arc('Quart',.27,1.065,1.11,a+.12,a+pi/2-.12,1,10)
    arc('Fibre',.271,1.07,1.105,a+.16,a+.68,5,4)
    disk('Vis',.27,.048,.025,2,8,0,1.073*cos(a),1.073*sin(a))
    box('Fente',1.073*cos(a),1.073*sin(a),.288,.06,.02,.01,3,0,.62)
    for k in range(3):
        q=a+.86+k*.172
        box('Moletage',1.157*cos(q),1.157*sin(q),.211,.064,.053,.043,4 if k==1 else 0,0,q)
if not dual:
    # Machined track of the independent throttle.
    box('Embout',1.544,0,.028,.713,1.75,.274,0,.1)
    box('Rail',1.561,0,.182,.561,1.64,.111,1,.04)
    box('Rainure',1.561,0,.237,.454,1.498,.061,3)
    for j in [-1,1]:
        box('Coulisse',1.561+j*.138,0,.284,.037,1.38,.058,4,0)
        box('Butée',1.561,j*.698,.302,.232,.028,.04,6,0)
    for i in range(9):
        box('Graduation',1.803,(i-4)*.154,.271,.13 if i%2==0 else .073,.033,.036,2,0)

pivot('Key',[(1,0,0,0,1),(8,-.028,-.02,0,.98),(22,-.13,-.062,0,.91),(25,-.11,-.052,0,.925)])
disk('Soufflet',.453,.92,.17,0,36,.045)
disk('Anneau',.536,.846,.067,5,36)
disk('Interrupteur',.57,.79,.087,3,36,.028)
disk('Verre',.61,.709,.045,0,36,.012)
arc('Reflet',.635,.664,.688,.74,2.4,1,16)
arc('Reflet bas',.635,.663,.676,4.12,5.3,1,14)

pivot('Iris',[(1,0,0,0,1),(13,0,0,.17,1),(25,0,0,.66,1)])
for i in range(3):
    q=i*2*pi/3
    arc('Vernier',.284,.955,1.008,q+.08,q+.55,2,6)
    arc('Marque',.29,.944,1.009,q+.64,q+.78,5,2)

if not dual:
    pivot('Power',[(1,0,-.52,0,1),(13,.086,0,0,1),(25,0,.52,0,1)])
    box('Manette',1.56,0,.432,.637,.427,.204,3,.061)
    box('Commande',1.56,0,.536,.597,.345,.103,4,.038)
    for j in [-1,0,1]:
        box('Stries',1.56,j*.076,.608,.461,.038,.052,6 if j==0 else 0,0)

else:
    # Pair of gated, sprung gimbals. The collar is fixed, the stem
    # telescopes from its pivot and the ribbed head rides with the thumb.
    pivot('Socket',[(1,0,0,0,1)])
    disk('Housing',0,1.21,.29,3,12,.06)
    disk('Outer rim',.14,1.115,.15,1,24,.04)
    disk('Seats',.22,.99,.1,0,32)
    disk('Rubber boot',.28,.805,.08,3,28)
    for i in range(4):
        a=i*pi/2
        arc('Magnetic track',.284,.87,.94,a+.09,a+1.48,5,12)
        for k in range(-2,3):
            b=a+.14*k
            box('Detent',1.045*cos(b),1.045*sin(b),.222,.134 if not k else .067,.042,.024,4 if not k else 2,0,b)
    for i in range(3):
        arc('Bellows',.33+.02*i,.69-.115*i,.74-.115*i,0,2*pi,1 if i==0 else 0,28)
    pivot('Grip',[(1,0,-.55,-.16,.98),(13,.08,0,0,1),(25,0,.55,.16,.98)])
    disk('Ball joint',.44,.47,.16,1,22,.036)
    disk('Knuckle',.55,.305,.18,4,16)
    box('Post',0,-.21,.67,.46,.86,.27,1,.072)
    box('Face',0,-.27,.815,.29,.68,.054,3,.023)
    for i in range(3):
        box('Flute',0,-.43+i*.13,.854,.246,.044,.026,2,0)
    box('Anodised cap',0,.125,.79,1.25,.84,.355,0,.137)
    box('Grip rim',0,.145,.97,1.15,.742,.088,2,.075)
    box('Thumb rest',0,.153,1.025,1.062,.656,.077,3,.073)
    for j in [-1,1]:
        box('Wing',j*.58,.07,.87,.185,.58,.23,4,.056)
        for i in range(3):
            box('Knurl',j*(.3+i*.077),.15,1.071,.029,.36,.016,1,0)
        box('Arrow',j*.084,.157,1.095,.252,.069,.027,5,.008,-j*.64)

# Export geometry in pivot space and bake evaluated F-curves. Motion is
# independent of camera tilt and uses the same samples in both LODs.
scene.frame_set(1)
deps=bpy.context.evaluated_depsgraph_get()
data={}
for name,obj in rigs.items():
    positions=[]
    triangles=[]
    colors=[]
    inverse=obj.matrix_world.inverted()
    for child in obj.children:
        evaluated=child.evaluated_get(deps)
        mesh=evaluated.to_mesh()
        mesh.calc_loop_triangles()
        base=len(positions)//3
        for v in mesh.vertices:
            positions.extend(round(1000*c) for c in inverse@evaluated.matrix_world@v.co)
        for tri in mesh.loop_triangles:
            triangles.extend(base+j for j in tri.vertices)
            colors.append(mats.index(child.data.materials[0]))
        evaluated.to_mesh_clear()
    data[name]=[positions,triangles,colors,[]]
for frame in range(1,26):
    scene.frame_set(frame)
    for name,obj in rigs.items():
        data[name][-1].append([round(v,5) for v in (obj.location.z,obj.location.y,obj.rotation_euler.z,obj.scale.x)])
ref=bpy.data.objects.new('Station • miroir',None)
scene.collection.objects.link(ref)
for ob in list(rigs.values()):
    ob.location.x=(-1.41 if ob.name in ('Socket','Grip') else -4.23) if dual else -2.25
    for f in [1,13,25]:
        ob.keyframe_insert(data_path='location',index=0,frame=f)
    other=ob.copy()
    scene.collection.objects.link(other)
    other.parent=ref
    for child in list(ob.children):
        copy=child.copy()
        scene.collection.objects.link(copy)
        copy.parent=other
ref.scale.x=-1
scene.frame_set(1)
bpy.ops.object.camera_add(location=(0,0,9))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=11.6 if dual else 7.65
scene.render.resolution_x=1920
scene.render.resolution_y=820
scene.render.resolution_percentage=100
for x,y,c in [(-3,4,(.72,.88,1)),(2,-2,(1,.58,.34))]:
    bpy.ops.object.light_add(type='AREA',location=(x,y,4))
    lamp=bpy.context.object
    lamp.data.energy=360
    lamp.data.size=4
    lamp.data.color=c
    lamp.rotation_euler=(Vector((0,0,0))-lamp.location).to_track_quat('-Z','Y').to_euler()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        sp=area.spaces.active
        sp.region_3d.view_perspective='CAMERA'
        sp.shading.color_type='MATERIAL'
        sp.overlay.show_overlays=False
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=False
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(root/('assets/pilot/Dual.blend' if dual else 'assets/pilot/Deck.blend')),compress=True)
with (root/('dual-pods.js' if dual else 'deck-pods.js')).open('w') as f:
    f.write('// Generated in Blender by offline/deck-blender.py, coordinates in thousandths of a pad radius.\n')
    f.write('export const pods=')
    json.dump(data,f,separators=(',',':'))
    f.write(';\n')
