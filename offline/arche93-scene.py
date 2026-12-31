"""blender -b art/arche93.blend -t 2 --python-exit-code 1 -P offline/arche93-scene.py -- "$PWD"
Use the measured camera, two anchored players, longitudinal safety volume and
string porticos. Transfer each moving jacket in developed coordinates.
"""
import bpy,json,subprocess,sys
from pathlib import Path
from math import pi
root=Path(sys.argv[-1])
# Use only the camera setup and station controls of the previous shot.
assembly=(root/'offline/viaduc91-scene.py').read_text()
exec(assembly[:assembly.index('with bpy.data.libraries')])
for key in ('pompe','fanfare','lyre','tambours','soufflerie','diapason'):
    bpy.data.batch_remove(ids=list(bpy.data.collections[key].objects)+[bpy.data.objects[key+' • study']])
for p in range(-65,98,8):
    for side in (-1,1):rod((side*1.6,p,-2),(side*1.6,p+8,-2),.18,.24,'Titanium')
exec(assembly[assembly.index("col=collection('02"):assembly.index('S.render.engine')])
S=bpy.context.scene
S.frame_end=7750
origin=705.5485997935416
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {spanAt} from './arche93.js';
console.log(JSON.stringify([0,1].map(row=>Array.from({length:1201},(_,i)=>{
 const f=i+6550,t=f/100,out={};
 return [f,spanAt(t,row,out),out];
}))));
"""],cwd=root))
def bake(obj,key,index,values,action):
    if max(values)-min(values)<1e-6:
        getattr(obj,key)[index]=values[0]
        return
    c=action.fcurves.new(data_path=key,index=index)
    c.keyframe_points.add(len(values))
    c.keyframe_points.foreach_set("co",[v for i,value in enumerate(values) for v in (6550+i,value)])
    for pt in c.keyframe_points:pt.interpolation='LINEAR'
    c.update()
import tempfile,shutil
folder=tempfile.TemporaryDirectory()
source=shutil.copyfile(root/"art/arche93.blend",Path(folder.name)/"frames.blend")
for row,poses in enumerate(data):
    with bpy.data.libraries.load(str(source),link=False) as (src,dst):
        dst.collections=['diapason']
    group=dst.collections[0]
    group.name='05 • Travée mobile '+str(row+1)
    S.collection.children.link(group)
    parent=next(o.parent for o in group.objects if o.parent and 'study' in o.parent.name)
    group.objects.link(parent)
    parent.location=(0,0,0)
    parent.animation_data_create()
    parent.animation_data.action=bpy.data.actions.new('Retour longitudinal '+str(row+1))
    bake(parent,'location',1,[z-origin for f,z,state in poses],parent.animation_data.action)
    for o in group.objects:
        if 'control' not in o or not o.animation_data:continue
        old=o.animation_data.action
        act=bpy.data.actions.new('Arrimage '+str(row+1)+' · '+o.name)
        o.animation_data.action=act
        phases=[1+48*values[o['control']] for f,z,values in poses]
        for c in old.fcurves:bake(o,c.data_path,c.array_index,[c.evaluate(v) for v in phases],act)
for f,t in [(6600,'Verrous'),(7094,'Éclatement'),(7253,'Enroulement'),(7437,'Rappel'),(7439,'Mâchoire'),(7640,'Clé de voûte')]:
    S.timeline_markers.new(t,frame=f)
S.frame_set(7253)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/arche93-scene.blend'),compress=True)
