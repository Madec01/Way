"""blender -b RIFT_Robots_Danses.blend -P offline/dance110.py"""
import bpy,json,math,struct
from pathlib import Path
from mathutils import Vector, Matrix
out=Path('tracks/roboticdancebattle')
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
clips={}
for a,(start,end) in zip(sorted(bpy.data.actions,key=lambda a:a.name),[(630,946),(300,984),(360,1192),(400,990),(270,774)]):
 rig.animation_data.action=a
 rows=[]
 for f in range(start,end+1,4):
  scene.frame_set(f)
  row=[]
  for bone in ['Hips','Head']+[s+n for s in ('Right','Left') for n in ('UpLeg','Leg','Foot','ToeBase','Arm','ForeArm','Hand')]:
   x,y,z=rig.pose.bones[bone].head
   row.extend(round(i*1000) for i in (-x,z,y))
  rows.append(row)
 clips[int(a.name[7:9])]=[start,rows]
(out/'motion.json').write_text(json.dumps(clips,separators=(',',':')))
