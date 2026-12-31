"""Rebuild framing and animation reference. Blender 4.3 with Node 22+ on PATH.
Run blender -b -t 2 -P offline/myboy100.py from the repo after the three art exports.
WebGL materials, atmosphere, particles and fluid simulation remain in .js only.
"""
import bpy as b, os, json, subprocess, re, ast, math
from mathutils import Vector
from pathlib import Path
src=Path(__file__).resolve().parents[1]
os.chdir(src)
app=re.sub(r'\s+', '', (src/'myboy.js').read_text())
def B(v):return (v[0],-v[2],v[1])
def arr(s):return ast.literal_eval(s)
def vec(pattern,default):
    m=re.search(pattern,app)
    return arr(m[1]) if m else default
rows=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import * as T from './three.js';
import fs from 'node:fs';
import {frameCamera} from './caldera100.js';
import {createDivas} from './divas100.js';
import {createScore} from './score100.js';
globalThis.fetch=async f=>new Response(fs.readFileSync(f));
const d=await createDivas(false),c=new T.PerspectiveCamera(),look=new T.Vector3();
const score=createScore(JSON.parse(fs.readFileSync('tracks/myboy/sync.json')));
const frames=new Set();
for(let i=0;i<6077;i+=3)frames.add(i);
for(const a of score.accents){
 for(const off of [-.25,-.14,-.07,0,.094,.176,.32,.5]){
  const frame=(a.ms/1000+off)*30;
  if(frame>0&&frame<6077)frames.add(Math.round(frame*100)/100);
 }
}
for(const t of [32.71,75.85,108.21,162.14,183.75]){
  for(let i=-8;i<28;i++)frames.add(Math.round(100*(t*30+i))/100);
}
let rows=[];
for(const frame of [...frames].sort((a,b)=>a-b)){
 const t=frame/30;
 frameCamera(c,t,16/9,'stable');
 d.update(t,score(t));
 let row=[frame,c.position.toArray(),c.getWorldDirection(look).toArray(),c.fov];
 for(const a of d.actors){
  const skin=a.children.find(b=>b.isSkinnedMesh),bones={};
  for(const b of skin.skeleton.bones)bones[b.name]=[b.rotation.x,-b.rotation.z,b.rotation.y,b.scale.y,b.position.x];
  row.push([skin.morphTargetInfluences[0],bones,skin.morphTargetInfluences[1]||0]);
 }
 rows.push(row);
}
process.stdout.write(JSON.stringify(rows,(k,v)=>typeof v==='number'?Math.round(v*1e5)/1e5:v));
"""]))
b.ops.wm.open_mainfile(filepath=str(src/'art/caldera100.blend'))
b.context.preferences.filepaths.save_version=0
sc=b.context.scene;sc.render.fps=30;sc.frame_start=0;sc.frame_end=6077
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
summit.location=B(vec(r'volcano.mountain.position.set(\(.*?\))',(3,-6,-38)))
summit.scale=(vec(r'volcano.mountain.scale.setScalar\(([0-9.]+)\)',1),)*3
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
places=vec(r'a.position.set\(\.\.\.(\[\[.*?\]\])\[i\]',[[-6,0,0],[6,.1,-2],[-1.85,1.3,-10]])
yaws=vec(r'a.rotation.y=(\[.*?\])\[i\]',[.66,-.75,.24])
load('divas100')
for i,name in enumerate(['Ohra','Roux','Cendre']):
    rig=b.data.objects[name+' / RIG']
    skin=b.data.objects[name]
    rig.location=B(places[i]);rig.rotation_euler.z=yaws[i]
    ac=action(rig,name+' • master')
    if i:
        start,end,sink=[(0,0,0),(42.7,45.1,11),(65,70,12)][i]
        for t in (0,start,end):
            rig.location.z=places[i][1]-(sink if t<end else 0)
            rig.keyframe_insert('location',index=2,frame=t*30)
    for pb in rig.pose.bones:
        # THREE YZX mapped to Blender (Z -Y X) intrinsic, written as XYZ extrinsic.
        pb.rotation_mode='XYZ'
        for j in range(3):curve(ac,pb.path_from_id('rotation_euler'),j,lambda r:r[4+i][1][pb.name][j])
        if pb.name=='gaze':
            curve(ac,pb.path_from_id('scale'),2,lambda r:r[4+i][1][pb.name][3])
            curve(ac,pb.path_from_id('location'),0,lambda r:r[4+i][1][pb.name][4])
            curve(ac,pb.path_from_id('location'),2,lambda r:-.086*(1-r[4+i][1][pb.name][3]))
    a=action(skin.data.shape_keys,name+' • souffle')
    curve(a,'key_blocks["Voix"].value',0,lambda r:r[4+i][0])
    if 'Arche' in skin.data.shape_keys.key_blocks:
        curve(a,'key_blocks["Arche"].value',0,lambda r:r[4+i][2])
cam=sc.camera
cam.rotation_mode='QUATERNION'
for row in rows:
    row.append(Vector(B(row[2])).to_track_quat('-Z','Y'))
ac=action(cam,'Traversée • 16:9')
for j in range(3):curve(ac,'location',j,lambda r:B(r[1])[j])
for j in range(4):curve(ac,'rotation_quaternion',j,lambda r:r[-1][j])
cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=24
cam.data.clip_start=.08;cam.data.clip_end=165
curve(action(cam.data,'Cadre • 16:9'),'lens',0,lambda r:12/math.tan(math.radians(r[3]/2)))
for cue in json.load(open('tracks/myboy/sync.json'))['cues']:
    sc.timeline_markers.new(cue['signal'],frame=round(cue['tMs']*.03))
b.ops.mesh.primitive_plane_add(size=1,location=(0,0,-.34))
floor=b.context.object;floor.name='Lac • gabarit WebGL';floor.scale=(100,110,1)
sc.frame_set(2370)
for area in b.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_perspective='CAMERA'
        space.overlay.show_overlays=False
        space.shading.color_type='VERTEX'
sc['usage']='Étude caméra 16:9 • poses échantillonnées depuis le moteur • feu, brume et matière animée dans WebGL'
b.ops.wm.save_as_mainfile(filepath=str(src/'art/myboy100.blend'),compress=True)
