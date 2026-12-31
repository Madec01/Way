"""blender -b -t 1 --python-exit-code 1 -P offline/pont91-blender.py -- "$PWD" """
import sys
from pathlib import Path
src=(Path(sys.argv[-1])/'offline')
exec((src/'city-blender.py').read_text().split('modules=')[0])
modules=['pont91-art.py']
lowModels=simplify=['director','lock91']
track='boss1'
stem='pont91'
spacing=64
exec((src/'rig-export.py').read_text().split('bpy.ops.wm.save_as_mainfile')[0])
# The same master clock as gameplay, baked only for the artist's inspection stage.
from mathutils import Matrix
import subprocess
cues=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {performanceAt,railwayDistance} from './metropolis.js';
import {stations,stateAt} from './stations91.js';
const pont=stations.filter(p=>p.z>=1090&&p.z<=1220);
import fs from 'node:fs';
const read=n=>JSON.parse(fs.readFileSync('tracks/boss1/'+n+'.json'));
const score=read('orchestra'),data=read('city-motion');
console.log(JSON.stringify({pont,frames:Array.from({length:426},(_,i)=>{
 const t=118+i/25,s=performanceAt(score,data,t);
 return {y:railwayDistance(s.distance)-1184,poses:pont.map(p=>stateAt(p,t,s))};
})}));
"""],cwd=root))
scene.render.fps=25
scene.frame_end=len(cues['frames'])
# Append the same piers, shutters and road actually staged for gameplay.
reference={p['kind'] for p in cues['pont'] if p['pack']=='siege91'}
assert 'rail' in reference
with bpy.data.libraries.load(str(root/'art/siege91.blend')) as (sources,refs):
    refs.collections=sorted(reference)
stage=json.loads((out/'siege91.json').read_text())
for col in refs.collections:
    scene.collection.children.link(col)
    rigs=sorted((o for o in col.objects if 'index' in o),key=lambda o:o['index'])
    studio=rigs[0].parent
    if not studio.users_collection:scene.collection.objects.link(studio)
    models[col.name]=(col,rigs,[(o,None,None) for o in col.objects if o.type=='MESH'])
    meta[col.name]=stage[col.name]
srcs={}
for j,p in enumerate(cues['pont']):
    name=p['kind']
    col,rigs,items=models[name]
    studio=bpy.data.objects[name+' • study']
    if name in srcs:
        new=bpy.data.collections.new(p['id'])
        scene.collection.children.link(new)
        copies={o:o.copy() for o in [studio,*rigs,*[i[0] for i in items]]}
        for o,dup in copies.items():
            new.objects.link(dup)
            dup.parent=copies.get(o.parent)
        rigs=[copies[o] for o in rigs]
        studio=copies[studio]
    studio.rotation_euler.z=-p['yaw']
    studio.location=(p['x'],p['z']-1184,p['y'])
    studio.scale=(p['r'],)*3
    srcs[name]=True
    for o,rig in zip(rigs,meta[name]['rigs']):
        frames=rig['frames']
        if len(frames)==1:continue
        if o.animation_data:
            o.animation_data.action.use_fake_user=True
            o.animation_data_clear()
        o.rotation_mode='QUATERNION'
        prev=None
        for f,stamp in enumerate(cues['frames'],1):
            u=(len(frames)-1)*min(1,max(0,stamp['poses'][j].get(rig['channel'],0)))
            a,b=frames[int(u)],frames[math.ceil(u)]
            m=[v+(w-v)*(u-int(u)) for v,w in zip(a,b)]
            loc,q,scale=Matrix([m[:4],m[4:8],m[8:],[0,0,0,1]]).decompose()
            if prev and q.dot(prev)<0:q.negate()
            prev=q
            o.location=loc
            o.rotation_quaternion=q
            o.scale=scale
            for path in ('location','rotation_quaternion','scale'):
                o.keyframe_insert(data_path=path,frame=f)
scene.render.engine='CYCLES'
scene.cycles.use_denoising=False
scene.cycles.samples=6
scene.render.resolution_x=800
scene.render.resolution_y=450
scene.world=bpy.data.worlds.new('Aube')
scene.world.color=(.19,.25,.37)
for angle,color,power in [(1.2,(1,.68,.39),4.3),(-1.,(.37,.69,1),2.3)]:
    light=bpy.data.lights.new('Rim','SUN')
    light.energy=power
    light.color=color
    obj=bpy.data.objects.new(light.name,light)
    scene.collection.objects.link(obj)
    obj.rotation_euler=(.5,angle,0)
def camera(name,eye,target,lens):
    lensdata=bpy.data.cameras.new(name)
    cam=bpy.data.objects.new(name,lensdata)
    scene.collection.objects.link(cam)
    cam.location=eye
    cam.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    lensdata.lens=lens
    return cam
camera('Élévation • vallée',(-23,-14,8),(-5,5,1),29)
camera('Profil • coude',(3.3,-1.8,1.3),(-1,0,3.8),22)
camera('Revers',(13,25,11),(-5,6,3),27)
camera('Contreplongée',(0,0,0),(0,0.2,5),21)
scene.camera=cam=camera('Axe • référence',(0,0,0),(0,1,0),15)
cam.data.shift_y=-.0754
for f,stamp in enumerate(cues['frames'],1):
    cam.location.y=stamp['y']
    cam.keyframe_insert(data_path='location',frame=f)
for t,label in [(118.4579,'Déverrouillage'),(122.15,'Ouverture'),(125.86,'Pression'),(129.53,'Réponse'),(131.6,'Sous le bras'),(135,'Sortie')]:
    scene.timeline_markers.new(str(t)+' • '+label,frame=1+round((t-118)*25))
scene.frame_set(105)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/'pont91.blend'),compress=True)
