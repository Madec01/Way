import bpy,json,os
from pathlib import Path
from mathutils import Vector as V,Matrix
from math import pi
if not bpy.app.background: raise RuntimeError("Utiliser Blender en arrière-plan")
if Path("RIFT_Robots_Danses.blend").exists(): raise FileExistsError("Travailler dans un dossier vide")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=120
names=['UpRightSequence','FancyFootWork','HandStandKicks','Helicopter','EndofBreakDance']
rig=None
for tag,n in zip(['03','04','05','08','10'],names):
 src=Path('85_'+tag+'.bvh'); lines=src.read_text().splitlines();i=lines.index("MOTION"); count=int(lines[i+1].split()[1])
 assert len(lines[i+3:])==count
 dest=Path('RIFT_85_'+tag+'_travail.bvh')
 dest.write_text('\n'.join(lines[:i+1]+['Frames: '+str(count-1),lines[i+2]]+lines[i+4:])+'\n')
 bpy.ops.import_anim.bvh(filepath=str(dest.resolve()),axis_forward='Z',axis_up='Y',rotate_mode='QUATERNION',global_scale=.055)
 ob=bpy.context.object;act=ob.animation_data.action;act.name='CMU 85_'+tag+' • '+n;act.use_fake_user=True
 act.asset_mark();act.asset_data.author='CMU Graphics Lab • BVH Bruce Hahne';act.asset_data.description='CMU 85_'+tag+' • '+n+' | 120 fps • T-pose initiale retirée'
 print(n,act.frame_range,ob.matrix_world,flush=True)
 if rig is None:
  rig=ob;rig.name='RIFT • Étude 85';rig.data.name='CMU 85'
  print([(b.name,tuple(round(k,3)for k in b.head_local))for b in rig.data.bones])
 else:
  assert all((b.head_local-rig.data.bones[b.name].head_local).length<1e-4 for b in ob.data.bones)
  bpy.data.objects.remove(ob,do_unlink=True)
 rig.animation_data.action=act
 sc.frame_set(100)
 print('pose',[(b.name,tuple(round(k,3) for k in rig.matrix_world@b.head))for b in rig.pose.bones if b.name in ('Hips','Head','LeftFoot','LeftToeBase')])
sc.frame_set(1);sc.frame_end=2555
rig.animation_data.action=bpy.data.actions[1]
import bpy,math,os
from mathutils import Vector as V,Matrix as M
from math import pi,cos,sin
sc=bpy.context.scene
rig=next(o for o in sc.objects if o.type=='ARMATURE')
actions=sorted(bpy.data.actions,key=lambda a:a.name)
B=rig.data.bones
sc.frame_set(380)
rig.data.pose_position='REST'
bpy.context.view_layer.update()
for o in bpy.context.selected_objects:o.select_set(False)
def mat(n,hex,m=.3,ro=.33,glow=0):
 c=tuple((int(hex[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 ma=bpy.data.materials.new(n);ma.diffuse_color=c;ma.use_nodes=True;bs=ma.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=c;bs.inputs['Metallic'].default_value=m;bs.inputs['Roughness'].default_value=ro
 if glow:bs.inputs['Emission Color'].default_value=c;bs.inputs['Emission Strength'].default_value=glow
 return ma
white=mat('Porcelaine','FFF1D6',.18);ink=mat('Graphite','243043');brass=mat('Acier','747D91',.7);glass=mat('Verre','0D1425',.25,.25)
gold=mat('Orange','F96A1C',.24,.32,.28);lit=mat('Signal','FF6408',.1,.3,2.4);spark=mat('Iris','FFE391',.15,.24,2.1)
base=mat('Sol','253047',.1,.65)
def shape(n,pos,size,ma,bev=0,rot=None,kind='box'):
 if kind=='box':bpy.ops.mesh.primitive_cube_add(size=1)
 if kind=='ball':bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=.5)
 if kind=='cyl':bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.5,depth=1)
 ob=bpy.context.object;ob.name=(n or 'Plateau')+' • '+ma.name
 ob.data.transform(M.Diagonal((*size,1.)));ob.data.materials.append(ma)
 if bev:
  mod=ob.modifiers.new('Biseau','BEVEL');mod.width=bev;mod.segments=4;mod.harden_normals=True
  ob.modifiers.new('Normales','WEIGHTED_NORMAL')
 elif kind=='ball':
  for p in ob.data.polygons:p.use_smooth=True
 w=M.Translation(pos)
 if rot is not None:w=w@rot.to_4x4()
 if n:
  ob.parent=rig;ob.parent_type='BONE';ob.parent_bone=n
  w=(B[n].matrix_local@M.Translation((0,B[n].length,0))).inverted()@w
 ob.matrix_basis=w
 return ob
def at(n,v):return B[n].head_local+V(v)
def box(n,v,*args):return shape(n,at(n,v),*args)
def ball(n,v,d,ma):return shape(n,at(n,v),(d,)*3,ma,kind='ball')
def axle(n,v,d,h,ma,axis='Y'):return shape(n,at(n,v),(d,d,h),ma,.003,M.Rotation(pi/2,3,axis),'cyl')
def rod(n,n2,width):
 p=B[n].head_local;d=B[n2].head_local-p
 for a,b,w,ma in [(.0,.97,.56,brass),(.14,.79,1,white),(.68,.76,1.022,gold),(.17,.24,1.015,ink)]:
  shape(n,p+d*(a+b)/2,(w*width,.92*w*width,d.length*(b-a)),ma,min(.022,(b-a)*d.length*.18),d.to_track_quat('Z','Y').to_matrix())
for e,side in [(-1,'Left'),(1,'Right')]:
 for s,s2,r in [('UpLeg','Leg',.115),('Leg','Foot',.118),('Arm','ForeArm',.091),('ForeArm','Hand',.10)]:
  n=side+s
  rod(n,side+s2,r);ball(n,(0,0,0),r*1.1,ink)
  if s=='Leg':
   axle(n,(0,0,0),.087,.14,brass);axle(n,(e*.071,0,0),.05,.006,gold)
 n=side+'Arm';ball(n,(0,0,0),.128,white);axle(n,(e*.049,0,0),.08,.04,ink);axle(n,(e*.072,0,0),.042,.009,gold)
 n=side+'Foot';ball(n,(0,0,0),.101,ink)
 box(n,(0,.038,-.015),(.121,.174,.082),white,.026);box(n,(0,.04,-.055),(.125,.184,.024),ink,.011)
 box(n,(0,.117,-.015),(.108,.025,.048),gold,.011)
 n=side+'Hand';ball(n,(0,0,0),.073,brass)
 box(n,(e*.042,0,0),(.085,.084,.085),ink,.018)
 box(n,(e*.04,0,.033),(.059,.073,.028),gold,.01)
 for q in range(3):box(n,(e*.092,.025*(q-1),-.009),(.049,.021,.049),white,.009)
 box(n,(e*.047,.049,-.016),(.05,.024,.033),brass,.01)
box('Hips',(0,0,-.041),(.245,.16,.13),ink,.038);box('Hips',(0,.061,-.03),(.194,.046,.09),white,.02)
for i in range(3):box('LowerBack',(0,0,.025+.032*i),(.161,.135,.027),brass if i!=1 else ink,.011)
box('Spine',(0,0,.078),(.30,.184,.184),white,.042)
box('Spine',(0,.082,.08),(.191,.054,.126),ink,.024)
axle('Spine',(0,.115,.08),.09,.018,gold,'X');axle('Spine',(0,.127,.08),.066,.012,lit,'X')
box('Spine',(0,-.104,.086),(.178,.070,.144),ink,.024)
for i in range(3):box('Spine',(0,-.142,.05+i*.036),(.095,.009,.009),gold,.002)
box('Neck1',(0,0,.015),(.095,.10,.123),brass,.02)
box('Head',(0,0,.068),(.31,.252,.245),white,.069)
box('Head',(0,.057,.058),(.309,.177,.181),ink,.056)
box('Head',(0,.086,.061),(.297,.15,.166),glass,.051)
for e in [-1,1]:
 axle('Head',(e*.153,-.009,.061),.14,.033,ink)
 axle('Head',(e*.174,-.009,.061),.10,.018,gold)
 axle('Head',(e*.185,-.009,.061),.063,.01,brass)
 box('Head',(e*.054,.159,.068),(.029,.017,.065),spark,.008)
box('Head',(0,.152,-.002),(.044,.014,.009),gold,.004)
box('Head',(-.086,-.035,.21),(.015,.015,.082),ink,.004)
ball('Head',(-.086,-.035,.248),.038,lit)
box('Head',(0,.014,.19),(.03,.134,.005),gold,.002)
shape('',(0,0,-.069),(24,24,.10),base)
for radius in [1.73,1.77,2.54]:
 bpy.ops.mesh.primitive_torus_add(major_segments=128,minor_segments=6,major_radius=radius,minor_radius=.004,location=(0,0,-.019))
 bpy.context.object.data.materials.append(gold if radius==1.73 else brass)
rig.data.pose_position='POSE';rig.hide_set(True)
sc.world=bpy.data.worlds.new("Atelier");sc.world.color=(.20,.23,.32);sc.world.cycles.sampling_method="NONE"
def point(o,target):o.rotation_euler=(V(target)-o.location).to_track_quat('-Z','Y').to_euler()
for j,(loc,col,pow) in enumerate([((4,2,6),(1,.82,.62),3.7),((-4,-3,3),(1,.49,.21),4.4),((1,-3,3),(.48,.69,1),2.6)]):
 l=bpy.data.lights.new('Source '+str(j),'SUN');l.energy=pow;l.color=col;l.angle=.14
 o=bpy.data.objects.new(l.name,l);sc.collection.objects.link(o);o.location=loc;point(o,(0,0,0))
cam=bpy.data.cameras.new("Aperçu");o=bpy.data.objects.new(cam.name,cam);sc.collection.objects.link(o);o.location=(6,1.35,2.12);point(o,(0,0,.72));cam.type='ORTHO';cam.ortho_scale=3.45;sc.camera=o
sc.render.engine='CYCLES';sc.cycles.samples=4;sc.cycles.max_bounces=0;sc.cycles.use_denoising=False;sc.cycles.use_adaptive_sampling=False
sc.render.resolution_x=720;sc.render.resolution_y=540;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=93
sc.render.use_persistent_data=True
rig.animation_data.action=actions[1]
sc.frame_end=int(actions[1].frame_range[1]);sc.frame_set(405)
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.overlay.show_overlays=False
  a.spaces.active.shading.color_type='MATERIAL';a.spaces.active.shading.show_cavity=True
bpy.context.preferences.filepaths.save_version=0
bpy.data.texts.new('LIRE • RIFT').write("""ROBOTIC DANCE BATTLE  /  Étude de danse • Blender 4.3.2
Le mannequin mécanique sert à vérifier les silhouettes et les contacts. Ses pièces sont attachées aux os. Il ne représente pas le personnage final.
Les cinq actions proviennent du sujet 85 de CMU Graphics Lab, conversion BVH par Bruce Hahne. Repère Blender Z vertical, échelle d’import 0,055, 120 images/s. La première pose de calibration a été écartée. Les trajets de bassin sont conservés.
Les prises incluent des attentes et des mouvements de sortie. Extraire les motifs, adapter les contacts et synchroniser dans le projet de jeu. Aucun calage sur le master dans cette bibliothèque.
Pour changer de prise, réafficher le squelette avec Alt H dans la vue 3D, sélectionner RIFT • Étude 85, puis Feuille d’exposition > Éditeur d’actions. Ajuster la plage à la durée de la prise.
"""+'\n'.join(a.name+' • images 1–'+str(int(a.frame_range[1])) for a in actions)+"""
BVH  https://github.com/una-dinosauria/cmu-mocap/tree/master/data/085
Droits et conversion  https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt
The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
""")
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('RIFT_Robots_Danses.blend'),compress=True)