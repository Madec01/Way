"""blender -b -t 3 --python-exit-code 1 -P offline/cosmos-stage.py -- "$PWD"
Sample the game first. The .blend contains editable actions in absolute seconds at 30 fps.
"""
import bpy,json,sys,math,os
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[-1])
data=json.loads(Path(os.environ.get('COSMOS_STAGE','/tmp/stage83.json')).read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=30
scene.frame_start=1
scene.frame_end=math.ceil(1+30*data[-1]['t'])
frames=[1+30*row['t'] for row in data]
assert all(a<b for a,b in zip(frames,frames[1:]))
def track(ob,prop,i,values):
    if max(values)-min(values)<1.e-7:
        getattr(ob,prop)[i]=values[0]
        return
    ad=ob.animation_data_create()
    if not ad.action:ad.action=bpy.data.actions.new('Trajet · '+ob.name)
    f=ad.action.fcurves.new(prop,index=i)
    points=f.keyframe_points
    points.add(len(frames))
    points.foreach_set('co',[v for p in zip(frames,values) for v in p])
    for point in points:point.interpolation='LINEAR'
    f.update()
def add(name,col,dat=None):
    ob=bpy.data.objects.new(name,dat)
    col.objects.link(ob)
    return ob
# X right, Y forward, Z up. Camera at negative Y facing forward.
cam=bpy.data.cameras.new('Témoin RIFT')
cam.sensor_fit='VERTICAL'
cam.sensor_height=24
cam.lens=18.6
cam.shift_y=-.105
cam.clip_start=.06
cam.clip_end=1600
camera=add('Trajectoire RIFT',scene.collection,cam)
camera.rotation_euler.x=math.pi/2
track(camera,'location',1,[f['camZ'] for f in data])
scene.camera=camera
scene.render.resolution_x=1704
scene.render.resolution_y=960
for t,label in [(0,'Sommeil'),(15.644,'Éveil'),(28.9342,'Ballet'),(56.076,'Conjonction'),(88.3991,'Suspension'),
                (96.9585,'Tension'),(103.864,'Rupture'),(138.086,'Recomposition'),
                (144.06,'Bouton'),(147.968,'Floraison'),(151.64,'Ramifications'),(159,'Jardin'),(165.2,'Stabilisation')]:
    scene.timeline_markers.new('%s · %.4f s'%(label,t),frame=round(1+30*t))
# Append once, copy each hierarchy for repeated satellites. No linked dependency.
sources={}
for stem in sorted(set(m['stem'] for m in data[0]['models'])):
    names=sorted(set(m['name'] for m in data[0]['models'] if m['stem']==stem))
    with bpy.data.libraries.load(str(root/'art'/(stem+'.blend'))) as (src,dst):
        assert all(n in src.collections for n in names),(names,src.collections)
        dst.collections=list(names)
    for name,col in zip(names,dst.collections):sources[stem,name]=list(col.objects)
anchors={}
for j,m in enumerate(data[0]['models']):
    print('Stage',j,m['name'],flush=True)
    rows=[f['models'][j] for f in data]
    key=m['stem'],m['name']
    assert all((r['stem'],r['name'])==key for r in rows)
    col=bpy.data.collections.new('%02d · %s'%(j,m['name']))
    scene.collection.children.link(col)
    base=add('Monde · '+m['name'],col)
    base.rotation_euler.x=math.pi/2
    for i,channel in enumerate(('x','z','y')):
        track(base,'location',i,[r[channel]+(f['camZ'] if i==1 else 0) for r,f in zip(rows,data)])
        track(base,'scale',i,[r.get('scale',1)*(r.get('mirror',1) if i==0 else 1) for r in rows])
    pivot=add('Cap · '+m['name'],col)
    pivot.parent=base
    track(pivot,'rotation_euler',1,[-r.get('yaw',0) for r in rows])
    copies={o:o.copy() for o in sources[key]}
    for src,o in copies.items():
        col.objects.link(o)
        o.parent=copies.get(src.parent,pivot)
        if src.name in ['Socket A','Socket B','Tether A','Tether B']:
            anchors[src.name]=o
            o.empty_display_type='SPHERE'
            o.empty_display_size=.14

        o.animation_data_clear()
        if 'control' not in src or not src.animation_data:continue
        ctrl=src['control']
        phase=[1+48*min(1,max(0,(r.get('channels') or f.get('s',{})).get(ctrl,0))) for r,f in zip(rows,data)]
        for curve in src.animation_data.action.fcurves:
            track(o,curve.data_path,curve.array_index,[curve.evaluate(x) for x in phase])
# Editable contact witnesses. The dense filament bundles in WebGL are not baked.
for side in 'AB':
    curve=bpy.data.curves.new('Prise '+side,'CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=.016
    curve.bevel_resolution=1
    spline=curve.splines.new('POLY')
    spline.points.add(1)
    ob=add('Traction '+side,scene.collection,curve)
    for i,role in enumerate(('Socket ','Tether ')):
        hook=ob.modifiers.new(role+side,'HOOK')
        hook.object=anchors[role+side]
        hook.vertex_indices_set([i])
        hook.matrix_inverse.identity()
    mat=bpy.data.materials.new('Fil '+side)
    mat.diffuse_color=(.54,.19,.91,1) if side=='A' else (1,.68,.21,1)
    curve.materials.append(mat)
bpy.ops.outliner.orphans_purge(do_recursive=True)
scene.frame_set(round(1+30*56.1))
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='MATERIAL'
        area.spaces.active.clip_end=3000
print('Cosmos',len(frames),'échantillons',len(bpy.data.actions),'actions')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/cosmos83.blend'),compress=True)
