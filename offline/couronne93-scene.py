"""Edit the live pass with the new bridge, hands, shutters and traffic lanes.
blender -b -t 1 --python-exit-code 1 -P offline/couronne93-scene.py -- "$PWD"
"""
import sys,bpy,math,json,subprocess
from mathutils import Matrix
from pathlib import Path
root=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.frame_end=426
scene.render.fps=25
# Evaluate the actual controls used in game. The originals in couronne93.blend
# stay editable as single clips; this file is the multi-track assembly.
cues=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {performanceAt,railwayDistance} from './metropolis.js';
import {wheel,districts,crownState,ripple,direct,conductor} from './couronne93.js';
import fs from 'node:fs';
const read=n=>JSON.parse(fs.readFileSync('tracks/boss1/'+n+'.json'));
const score=read('orchestra'),data=read('city-motion');
const cast=[wheel,...conductor,...districts.filter(p=>p.z<1217)];
console.log(JSON.stringify({cast,camera:Array.from({length:426},(_,i)=>railwayDistance(performanceAt(score,data,118+i/25).distance)),frames:Array.from({length:426},(_,i)=>{
 const t=118+i/25,s=performanceAt(score,data,t);
 return cast.map((p,j)=>j===0?crownState(t,s):j<=3?direct(t,s):ripple(t,p,s));
})}));
"""],cwd=root))
meta=json.loads((root/'tracks/boss1/couronne93.json').read_text())
with bpy.data.libraries.load(str(root/'art/couronne93.blend')) as (sources,refs):
    refs.collections=['quarter','bellows','louvre','cantor','portBass','portReed']
library={}
for group in refs.collections:
    rigs=sorted((o for o in group.objects if 'index' in o),key=lambda o:o['index'])
    studio=rigs[0].parent
    library[group.name]=(group,rigs,studio)
def animate(obj,name,rows):
    for k in range(len(rows[0])):
        f=obj.animation_data.action.fcurves.new(data_path=name,index=k)
        f.keyframe_points.add(len(rows))
        f.keyframe_points.foreach_set("co",[v for i,row in enumerate(rows) for v in (1+i,row[k])])
        for pt in f.keyframe_points:pt.interpolation='LINEAR'
        f.update()
for i,p in enumerate(cues['cast']):
    name=p['name']
    group,rigs,studio=library[name]
    col=bpy.data.collections.new(f"{name} • {p['z']:.1f}")
    scene.collection.children.link(col)
    copies={o:o.copy() for o in [studio,*group.objects]}
    for o,dup in copies.items():
        col.objects.link(dup)
        dup.parent=copies.get(o.parent)
    origin=copies[studio]
    origin.location=(p['x'],p['z']-1184,p['y'])
    origin.scale=(p['scale']*p['side'],p['scale'],p['scale'])
    for obj,clip in zip(rigs,meta[name]['rigs']):
        frames=clip['frames']
        if len(frames)==1:continue
        dup=copies[obj]
        dup.animation_data_clear()
        dup.animation_data_create()
        dup.animation_data.action=bpy.data.actions.new('Concert • '+dup.name)
        dup.rotation_mode='QUATERNION'
        prev=None
        rows=[]
        for stamp in cues['frames']:
            u=(len(frames)-1)*stamp[i].get(clip['channel'],0)
            a,b=frames[int(u)],frames[math.ceil(u)]
            m=[v+(w-v)*(u-int(u)) for v,w in zip(a,b)]
            loc,q,scale=Matrix([m[:4],m[4:8],m[8:],[0,0,0,1]]).decompose()
            if prev and q.dot(prev)<0:q.negate()
            prev=q
            rows.append((loc,q,scale))
        for index,path in enumerate(('location','rotation_quaternion','scale')):
            animate(dup,path,[row[index] for row in rows])
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,0))
cube=bpy.context.object
cube.dimensions=(2.8,96,2.4)
cube.display_type='WIRE'
cube.hide_render=True
cube.name='Réserve libre • 2,8 × 2,4'
with bpy.data.libraries.load(str(root/'art/rues93.blend')) as (sources,refs):
    refs.collections=['bride']
deck=refs.collections[0]
studio=next(o.parent for o in deck.objects if o.get('index')==0)
studio.location=(0,0,0)
for y in range(-48,49,4):
    segment=bpy.data.objects.new('Voie '+str(1184+y),None)
    segment.instance_type='COLLECTION'
    segment.instance_collection=deck
    segment.location.y=y
    scene.collection.objects.link(segment)
bpy.ops.object.camera_add(location=(0,-30,.01),rotation=(math.pi/2,0,0))
cam=bpy.context.object
cam.name='Axe optique du tablier'
cam.data.lens=18
scene.camera=cam
for f in range(426):
    cam.location.y=cues['camera'][f]-1184
    cam.keyframe_insert(data_path='location',index=1,frame=f+1)
scene.frame_set(158)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/couronne93-scene.blend'),compress=True)
