"""Run node offline/panel-snapshot.cjs and blender -b assets/pilot/Boss1.blend -P offline/cockpit-blender.py"""
import bpy, math, os
from mathutils import Vector
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
for group in list(bpy.data.collections):
    if group.name not in ['Canopy','Fin','Dashboard','Yoke']:
        for ob in list(group.objects): bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.collections.remove(group)

def axis(name,parent=None):
    a=bpy.data.objects.new(name,None)
    a.empty_display_type='PLAIN_AXES'
    a.empty_display_size=.1
    scene.collection.objects.link(a)
    a.parent=parent
    return a
root=axis('PILOT • Cockpit')
root.scale.z=.5
for name,x in [('Dashboard',165),('Yoke',169),('Fin',65),('Canopy',60)]:
    group=bpy.data.collections[name]
    pivot=axis(name+' • Pivot',root)
    for ob in list(group.objects):
        ob.parent=pivot
        ob.location.x-=x
    if name=='Yoke':
        pivot.location=(0,-.87,-.934)
        pivot.scale.x=.9
    if name=='Fin':
        pivot.location=(.43,.26,-.54)
        pivot.scale=(.67,)*3
    if name in ['Fin','Canopy']:
        left=axis(name+' • Gauche',root)
        left.scale.x=-1
        other=pivot.copy()
        group.objects.link(other)
        other.parent=left
        for ob in list(pivot.children):
            copy=ob.copy()
            group.objects.link(copy)
            copy.parent=other

for m in bpy.data.materials:
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=m.diffuse_color
    shader.inputs['Metallic'].default_value=.55
    shader.inputs['Roughness'].default_value=.32
    if m.name in ['Ion','Beacon','Gold']:
        shader.inputs['Emission Color'].default_value=m.diffuse_color
        shader.inputs['Emission Strength'].default_value=2
img=bpy.data.images.load('/tmp/rift-panel.png')
img.pack()
mat=bpy.data.materials.new('Avionique • 24.12 s')
mat.use_nodes=True
tree=mat.node_tree
tex=tree.nodes.new('ShaderNodeTexImage')
tex.image=img
tex.location=(-490,120)
sh=tree.nodes.get('Principled BSDF')
tree.links.new(tex.outputs['Color'],sh.inputs['Emission Color'])
sh.inputs['Emission Strength'].default_value=1.6
sh.inputs['Base Color'].default_value=(0,0,0,1)
for i in [-1,0,1]:
    bpy.ops.mesh.primitive_plane_add(rotation=(math.pi/2,0,0))
    plane=bpy.context.object
    plane.parent=root
    plane.name=['Moteurs','Horizon','Radar'][i+1]
    plane.location=(i*.502,-.44,-.695 if i else -.572)
    plane.scale=(.141 if i else .181,.1395 if i else .1505,1)
    for uv in plane.data.uv_layers.active.data:
        uv.uv.x=(uv.uv.x+i+1)/3
    plane.data.materials.append(mat)
bpy.ops.object.camera_add(location=(0,-5,0),rotation=(math.pi/2,0,0))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=2
scene.render.resolution_x=1920
scene.render.resolution_y=960
scene.render.resolution_percentage=100
for x,y,z,c in [(-1,-1.7,1.8,(1,.84,.71)),(1.3,-1.1,.2,(.25,.65,1))]:
    bpy.ops.object.light_add(type='AREA',location=(x,y,z))
    ob=bpy.context.object
    ob.data.color=c
    ob.data.energy=125
    ob.data.size=2
    ob.rotation_euler=(Vector((0,0,-.35))-ob.location).to_track_quat('-Z','Y').to_euler()
scene.render.film_transparent=True
scene.render.engine='CYCLES'
scene.cycles.use_denoising=False
scene.cycles.samples=16
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        sp=area.spaces.active
        sp.region_3d.view_perspective='CAMERA'
        sp.shading.color_type='MATERIAL'
        sp.overlay.show_overlays=False
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(bpy.data.filepath),'Cockpit.blend'),compress=True)
