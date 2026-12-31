"""Assemble the two actual source machines, bake conductor poses and inspection cameras."""
import bpy,sys,subprocess,json
from mathutils import Vector
from pathlib import Path
from math import sin,cos,tau,pi
root=Path(sys.argv[-1])
S=bpy.context.scene
S.frame_start=6550
S.frame_end=7750
S.render.fps=100
S.render.fps_base=1.
data=json.loads(subprocess.check_output(['node',str(root/'offline/viaduc91-motion.mjs')],cwd=root))
origin=data['origin']
assert abs(origin-705.5485997935416)<1e-4
def curve(obj,path,index,values):
    f=obj.animation_data.action.fcurves.new(data_path=path,index=index)
    n=len(values)
    f.keyframe_points.add(n)
    f.keyframe_points.foreach_set("co",[v for i,value in enumerate(values) for v in (6550+i,value)])
    for pt in f.keyframe_points:pt.interpolation='LINEAR'
    f.update()
bpy.data.batch_remove(ids=list(bpy.data.collections['sentinel'].objects)+[bpy.data.objects['sentinel • study']])
for p in data['placements']:
    name=p['kind']
    studio=bpy.data.objects[name+' • study']
    studio.location=(0,p['z']-origin,0)
    studio['station']=p['z']
    for rig in bpy.data.collections[name].objects:
        if not rig.animation_data:continue
        control=rig['control']
        old=rig.animation_data.action
        rig.animation_data.action=bpy.data.actions.new(name+' • '+rig.name+' • '+control)
        phases=[1+48*pose.get(control,0) for pose in p['poses']]
        for ch in old.fcurves:
            values=[ch.evaluate(u) for u in phases]
            if max(values)-min(values)<1e-6:
                getattr(rig,ch.data_path)[ch.array_index]=values[0]
            else:curve(rig,ch.data_path,ch.array_index,values)
def collection(name):
    c=bpy.data.collections.new(name)
    S.collection.children.link(c)
    return c
def new(name,data):
    obj=bpy.data.objects.new(name,data)
    col.objects.link(obj)
    return obj
def rod(a,b,w,h,m,n=8):
    a=Vector(a);b=Vector(b);d=(b-a).normalized()
    x=d.cross(Vector((0,0,1)))
    if x.length<1e-3:x=d.cross(Vector((0,1,0)))
    x.normalize();y=d.cross(x)
    V=[p+x*w*cos(tau*(i+.5)/n)+y*h*sin(tau*(i+.5)/n) for p in (a,b) for i in range(n)]
    F=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    mesh=bpy.data.meshes.new(col.name)
    mesh.from_pydata(V,[],F)
    mesh.materials.append(bpy.data.materials[m])
    return new(mesh.name,mesh)
dark='Midnight steel'; copper='Copper'; light='Titanium'
col=collection('01 • Voie en développé • gabarit deux mètres')
with bpy.data.libraries.load(str(root/'art/siege91.blend'),link=False) as (src,dst):
    dst.collections=['rail','stays','fan']
for asset,c in zip(['rail','stays','fan'],dst.collections):
    # Keep pivots in the exact source orientation for collection instances.
    study=next(obj.parent for obj in c.objects if obj.parent and 'study' in obj.parent.name)
    study.location=(0,0,0)
    if study.name not in c.objects:c.objects.link(study)
    for o in c.objects:
        if not o.animation_data or 'control' not in o:continue
        old=o.animation_data.action
        o.animation_data.action=bpy.data.actions.new(asset+' • '+o.name+' • '+o['control'])
        phases=[1+48*pose.get(o['control'],0) for pose in data['stays']]
        for ch in old.fcurves:
            values=[ch.evaluate(u) for u in phases]
            if max(values)-min(values)<1e-6:
                getattr(o,ch.data_path)[ch.array_index]=values[0]
            else:curve(o,ch.data_path,ch.array_index,values)
    for station in (range(642,810,12) if asset=='rail' else (647,) if asset=='stays' else (762,)):
        inst=new(asset+' • '+str(station),None)
        inst.instance_type='COLLECTION'
        inst.instance_collection=c
        inst.location.y=station-origin
col=collection('02 • Fosse et berges • échelle')
rod((0,-69,-27),(0,110,-27),50,4,'Carbon',4)
for s in (-1,1):
    for i in range(22):
        y=-66+8*i
        rod((s*24,y,-26),(s*(25+3*cos(i)),y,6*sin(i*.24)-7),6,9,dark,6)
col=collection('03 • Caméras')
def camera(name,eye,target,lens):
    c=bpy.data.cameras.new(name)
    c.lens=lens
    c.clip_end=350
    obj=new(name,c)
    obj.location=eye
    obj.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    return obj
front=camera('A • Traversée',(0,0,0),(0,1,0),17.76)
front.data.sensor_fit='VERTICAL';front.data.sensor_height=24
front.animation_data_create()
front.animation_data.action=bpy.data.actions.new('Chemin • distance du master')
curve(front,'location',1,[v-origin for v in data['channel']])
S.camera=front
views=[
    ('travee',camera('B • Deux piles',(-48,-35,24),(0,24,-3),37),6817),
    ('coupe',camera('C • Face',(-2,-24,2.4),(-2,.5,1.9),25),7094),
    ('dessous',camera('D • Sous le bras',(-4,-6,-.6),(-1,4,3.55),19),7094),
    ('joint',camera('E • Tampon',(10,10.07,3),(3.47,10.07,1.73),38),7094),
    ('agile',camera('F • Tendeurs',(22,47,10),(7.7,64,3.9),30),7439),
    ('profil',camera('G • Profil',(-25,0,1.8),(-7,0,1.8),30),7094),
    ('contrepoids',camera('H • Rebond',(10,6,.35),(3.47,10.07,-.47),19),7103),
    ('effort',camera('I • Compression',(10,10.07,3),(3.47,10.07,1.73),38),7097),
    ('arriere',camera('G • Retour',(-16,18,8),(-1,.5,2.1),29),7071)]
bay=camera('J • Berceau',(-18,-16,11),(-8,0,.8),27)
drum=camera('K • Chambre',(10,4,3.8),(3.47,10.07,-.3),23)
for f,name in [(6817,'Frappe gauche'),(7094,'Traverse • peau'),(7115,'Réponse'),(7208,'Agile'),(7346,'Alternance'),(7439,'Sortie')]:S.timeline_markers.new(name,frame=f)
col=collection('04 • Gabarit de contrôle • hors rendu')
col.hide_render=True
g=rod((0,-.55,0),(0,.55,0),1.414,1.697,'Ion',4)
g.display_type='WIRE'
g.parent=None
g.animation_data_create()
g.animation_data.action=front.animation_data.action
S.render.engine='BLENDER_WORKBENCH'
S.render.resolution_x=960;S.render.resolution_y=540;S.render.resolution_percentage=100
S.render.image_settings.file_format='JPEG'
S.render.image_settings.quality=93
S.display.shading.light='STUDIO'
S.display.shading.color_type='MATERIAL'
S.display.shading.show_cavity=True
S.display.shading.cavity_type='BOTH'
S.display.shading.background_type='WORLD'
S.world=bpy.data.worlds.new('Bleu atelier')
S.world.color=(.088,.125,.203)
S.frame_set(7094)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.overlay.show_overlays=False
            v.shading.color_type='MATERIAL'
            v.region_3d.view_distance=18
            v.region_3d.view_location=(-2,1,1)
            v.region_3d.view_rotation=views[1][1].rotation_euler.to_quaternion()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/viaduc91-scene.blend'),compress=True)
if '--shots' in sys.argv:
    for name,obj,f in views:
        S.frame_set(f)
        S.camera=obj
        S.render.filepath=str(root/('docs/orpheon91/viaduc/'+name+'.jpg'))
        bpy.ops.render.render(write_still=True)

    S.frame_set(7094)
    for label,cam in [('bassin',bay),('timbale',drum)]:
        S.camera=cam
        hidden=[]
        for state in ['complet','retrait']:
            if state=='retrait':
                for o in bpy.data.collections['porter'].objects:
                    if o.type!='MESH':continue
                    idx=o.parent['index']
                    if label=='bassin':
                        remove=idx not in (0,9,10,15,16)
                    else:
                        remove=idx in (9,10) or (idx==0 and o.name.startswith('Bague') and o.data.vertices[0].co.x>0)
                    if remove:
                        hidden.append(o)
                        o.hide_render=True
                        o.hide_viewport=True
            S.render.filepath=str(root/('docs/orpheon91/viaduc/'+label+'-'+state+'.jpg'))
            bpy.ops.render.render(write_still=True)
        for o in hidden:o.hide_render=o.hide_viewport=False
