"""node offline/contacts110.mjs --bake
blender -b art/roboticdancebattle/Atelier.blend -t 3 -P offline/bake110.py"""
import bpy,json,math
from pathlib import Path
from mathutils import Vector
from itertools import chain
scene=bpy.context.scene
for i,name in enumerate(['Étincelle','Cargo','Vigie']):
 root=bpy.data.objects[name]
 joints={node.name.split('.')[0]:node for node in root.children_recursive if node.type=='EMPTY'}
 samples=[json.loads(line) for line in open(f'/tmp/act{i}.jsonl')]
 for key in samples[0][1]:
  if key.startswith('rod'):
   bpy.ops.mesh.primitive_cylinder_add(vertices=7,radius=.032,depth=1)
   cylinder=bpy.context.object
   cylinder.data.materials.append(bpy.data.materials['8295ab'])
   cylinder.data.transform(__import__('mathutils').Matrix.Translation((0,0,-.5)))
   cylinder.name=key
   cylinder.parent=joints[key[3:]]
   joints[key]=cylinder
  node=joints[key]
  node.rotation_mode='QUATERNION'
  act=bpy.data.actions.new(name+' • '+key)
  node.animation_data_create().action=act
  curves=[]
  for field,n in (('location',3),('rotation_quaternion',4),('scale',3)):
   for index in range(n):
    curves.append((field,index,[]))
  prev=None
  for frame,pose in samples:
   x,y,z,qx,qy,qz,qw,sx,sy,sz=pose[key]
   q=Vector((qw,qx,-qz,qy))
   if prev is not None and q.dot(prev)<0:q.negate()
   prev=q
   for (_,_,acc),v in zip(curves,(x,-z,y,*q,sx,sz,sy)):
    if len(acc)>1 and acc[-2][1]==acc[-1][1]==v:acc.pop()
    acc.append((frame,v))
  for field,index,points in curves:
   fc=act.fcurves.new(data_path=field,index=index)
   fc.keyframe_points.add(len(points))
   fc.keyframe_points.foreach_set('co',list(chain.from_iterable(points)))
   for p in fc.keyframe_points:p.interpolation='LINEAR'
   fc.update()
  act.use_fake_user=True
for cue in json.load(open('tracks/roboticdancebattle/sync.json'))['cues']:
 scene.timeline_markers.new(cue['label'],frame=round(cue['tMs']*.12)+1)
scene.frame_set(6001)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active
  space.overlay.show_overlays=False
  space.shading.color_type='MATERIAL'
  space.shading.show_cavity=True
  view=space.region_3d
  view.view_location=Vector((0,0,1.15))
  view.view_distance=6.7
  view.view_rotation=Vector((0,1,-.12)).to_track_quat('-Z','Y')
bpy.data.texts.new('Conduite').write('Chaque pivot porte une action éditable. Image 1 = 0 s, 120 images/s. Échantillonnage à 24 poses/s. Les trois supports au repos isolent la danse. La halle, le mouvement des supports et les accessoires sont assemblés dans le jeu.')
bpy.context.preferences.filepaths.save_version=0
dest=Path('art/roboticdancebattle')
dest.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Choregraphie.blend'),compress=True)
