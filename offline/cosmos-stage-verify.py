"""Reopen the common stage and compare furthest vertex of every weighted pivot to rig.js."""
import json,bpy,math
from mathutils import Vector
stage=bpy.context.scene
assert stage.camera and not bpy.data.libraries
slots={}
for col in stage.collection.children:
    j=int(col.name.split(' · ')[0])
    slots[j]={o['index']:o for o in col.objects if 'index' in o}
n=0
worst={}
for probe in json.load(open('/tmp/iris83-probes.json')):
    frame=1+30*probe['t']
    stage.frame_set(int(frame),subframe=frame-int(frame))
    for j,index,p,expected,name in probe['checks']:
        point=slots[j][index].matrix_world@Vector(p)
        distance=(point-Vector(expected)).length
        assert math.isfinite(distance)
        worst[name]=max(worst.get(name,0),distance)
        n+=1
print('Vérification',n,'points monde · écart maximum par famille',worst,flush=True)
assert max(worst.values())<.01
