"""blender -b RIFT_Robots_Danses.blend -P offline/source110.py"""
import bpy
from mathutils import Vector
sc=bpy.context.scene
rig=next(o for o in sc.objects if o.type=='ARMATURE')
sc.render.resolution_percentage=100
sc.render.resolution_x=480
sc.render.resolution_y=480
sc.render.engine='BLENDER_WORKBENCH'
sc.display.shading.color_type='MATERIAL'
sc.display.shading.show_cavity=True
sc.display.shading.show_specular_highlight=True
sc.camera.data.ortho_scale=2.2
rig.animation_data.action=sorted(bpy.data.actions,key=lambda a:a.name)[1]
for j in range(43):
 sc.frame_set(345+6*j)
 center=Vector((.12,-.15,.72))
 sc.camera.location=center+Vector((6,-1.03,1))
 sc.camera.rotation_euler=(center-sc.camera.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath='/tmp/compare110/source'+str(j)+'.jpg'
 bpy.ops.render.render(write_still=True)
