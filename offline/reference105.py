"""Rebuild framing and animation reference. Blender 4.3 with Node 22+ on PATH.
Run blender -b -t 2 -P offline/reference105.py from the repo after divas100, geology105, banks105 and magma100.
WebGL materials, atmosphere, particles and fluid simulation remain in .js only.
"""
import bpy as b, os, json, subprocess, math
from mathutils import Vector
from pathlib import Path
src=Path(__file__).resolve().parents[1]
os.chdir(src)
def B(v):return (v[0],-v[2],v[1])
rows=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import * as T from './three.js';
import fs from 'node:fs';
import {frameCamera} from './route105.js';
import {createDivas} from './divas100.js';
import {createScore} from './score100.js';
globalThis.fetch=async f=>new Response(fs.readFileSync(f));
const d=await createDivas(false),c=new T.PerspectiveCamera(),look=new T.Vector3();
const score=createScore(JSON.parse(fs.readFileSync('tracks/myboy/sync.json')));
const frames=new Set();
const bind=new Map(d.actors.flatMap(a=>a.children[0].skeleton.bones.map(b=>[b,b.position.clone()])));
for(const t of [108.21,162.14]){
 for(let i=-85;i<220;i+=2)frames.add(Math.round(100*(t*30+i))/100);
 frames.add(Math.round(t*3000)/100);
}
let rows=[];
for(const frame of [...frames].sort((a,b)=>a-b)){
 const t=frame/30;
 frameCamera(c,t,844/390,'stable');
 d.update(t,score(t));
 let row=[frame,c.position.toArray(),c.getWorldDirection(look).toArray(),c.fov];
 for(const a of d.actors){
  const skin=a.children.find(b=>b.isSkinnedMesh),bones={};
  for(const b of skin.skeleton.bones){
    const n=bind.get(b),q=b.quaternion;
    bones[b.name]=[q.w,q.x,-q.z,q.y,b.scale.y,b.position.x-n.x,n.z-b.position.z,b.position.y-n.y];
  }
  const m=skin.morphTargetInfluences;
  row.push([m[0],bones,m[1]||0,m.at(-2),m.at(-1)]);
 }
 rows.push(row);
}
process.stdout.write(JSON.stringify(rows,(k,v)=>typeof v==='number'?Math.round(v*1e5)/1e5:v));
"""]))
b.ops.wm.open_mainfile(filepath=str(src/'art/geology105.blend'))
b.context.preferences.filepaths.save_version=0
sc=b.context.scene;sc.render.fps=30;sc.frame_start=3161;sc.frame_end=5083;sc.render.resolution_x=844;sc.render.resolution_y=390
def load(file):
    col=b.data.collections.new(file);sc.collection.children.link(col)
    with b.data.libraries.load(str(src/f'art/{file}.blend'),link=False) as (a,z):
        z.objects=list(a.objects)
    for o in z.objects:col.objects.link(o)
    return z.objects
def action(obj,title):
    obj.animation_data_create()
    a=b.data.actions.new(title)
    obj.animation_data.action=a
    return a
def curve(a,k,i,fn):
    ys=[fn(r) for r in rows]
    if min(ys)==max(ys):
        values=[rows[0][0],ys[0]]
    else:values=[coord for row,y in zip(rows,ys) for coord in (row[0],y)]
    f=a.fcurves.new(data_path=k,index=i)
    f.keyframe_points.add(len(values)//2)
    f.keyframe_points.foreach_set('co',values)
    for p in f.keyframe_points:p.interpolation='LINEAR'
    f.update()
summit=b.data.objects.new('Couronne et dent • emplacement',None)
sc.collection.objects.link(summit)
summit.location=B((5,-6,-54))
summit.scale=(1.4,)*3
for o in load('magma100'):
    if o.parent is None:o.parent=summit
    if o.name.startswith('Laves'):
        start=[32.91,75.91,108.21,162.97][int(o.name[5])]
        for t,size in [(0,.001),(start,.001),(start+.45,1)]:
            o.scale=(size,)*3
            o.keyframe_insert('scale',frame=t*30)
    if o.name=='Fente':
        for t,size in [(0,.001),(32.71,.001),(32.91,1)]:
            o.scale=(size,)*3
            o.keyframe_insert('scale',frame=t*30)
load('banks105')
load('divas105')
for i,name in enumerate(['Ohra','Roux','Cendre']):
    rig=b.data.objects[name+' / RIG']
    skin=b.data.objects[name]
    ac=action(rig,name+' • master')
    for pb in rig.pose.bones:
        pb.rotation_mode='QUATERNION'
        for j in range(4):curve(ac,pb.path_from_id('rotation_quaternion'),j,lambda r:r[4+i][1][pb.name][j])
        for j in range(3):curve(ac,pb.path_from_id('location'),j,lambda r:r[4+i][1][pb.name][5+j])
        if pb.name=='gaze':curve(ac,pb.path_from_id('scale'),2,lambda r:r[4+i][1][pb.name][4])
    a=action(skin.data.shape_keys,name+' • souffle')
    curve(a,'key_blocks["Voix"].value',0,lambda r:r[4+i][0])
    if 'Arche' in skin.data.shape_keys.key_blocks:
        curve(a,'key_blocks["Arche"].value',0,lambda r:r[4+i][2])
    curve(a,'key_blocks["Paupières"].value',0,lambda r:r[4+i][3])
    curve(a,'key_blocks["Sourcils"].value',0,lambda r:r[4+i][4])
if not sc.camera:
    b.ops.object.camera_add()
    sc.camera=b.context.object
cam=sc.camera
cam.rotation_mode='QUATERNION'
for row in rows:
    row.append(Vector(B(row[2])).to_track_quat('-Z','Y'))
ac=action(cam,'Traversée • 844 × 390')
for j in range(3):curve(ac,'location',j,lambda r:B(r[1])[j])
for j in range(4):curve(ac,'rotation_quaternion',j,lambda r:r[-1][j])
cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=24
cam.data.clip_start=.08;cam.data.clip_end=165
curve(action(cam.data,'Cadre • 844 × 390'),'lens',0,lambda r:12/math.tan(math.radians(r[3]/2)))
for t in (108.21,162.14):
    sc.timeline_markers.new('Impact • '+str(t)+' s',frame=round(t*30))
sc.frame_set(3246,subframe=.3)
for area in b.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_perspective='CAMERA'
        space.overlay.show_overlays=False
        space.shading.color_type='VERTEX'
sc['usage']='Étude caméra 844 × 390 • poses centrées sur 108,21 et 162,14 s uniquement • feu, brume et matière animée dans WebGL'
sc.name='I • Ouverture du lac'
reveal=sc.copy()
reveal.use_fake_user=True
reveal.name='II • Rupture du sommet'
sc.frame_end=3465
reveal.frame_start=4780
reveal.frame_set(4864,subframe=.2)
sc.frame_set(3246,subframe=.3)
for scene in (sc,reveal):
    print(scene.name,scene.frame_current_final,len(scene.objects))
b.ops.wm.save_as_mainfile(filepath=str(src/'art/reference105.blend'),compress=True)
# Re-open the delivered file. Both independent time ranges must survive
# serialization even when the second scene is not the active Blender view.
b.ops.wm.open_mainfile(filepath=str(src/'art/reference105.blend'))
assert len(b.data.scenes)==2
for scene in b.data.scenes:
    b.context.window.scene=scene
    scene.frame_set(scene.frame_current, subframe=scene.frame_subframe)
    errors=[]
    for name in ['Ohra','Roux','Cendre']:
        bones=b.data.objects[name+' / RIG'].evaluated_get(b.context.evaluated_depsgraph_get()).pose.bones
        for side in (-1,1):
            datum=Vector(B((side*3.2,2.51,2.76)))
            errors.append((bones['palm'+str(side)].head-bones['ledge'+str(side)].head-datum).length)
    print(scene.name,'max wrist-anchor error (m)',max(errors))
    assert max(errors)<.001
