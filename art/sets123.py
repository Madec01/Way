"""node offline/set123.mjs && blender -b -t 2 -P art/sets123.py"""
import bpy,json,math
from pathlib import Path
from mathutils import Matrix
root=Path(__file__).resolve().parents[1]
C=Matrix.Rotation(math.pi/2,4,'X')
def tr(v):return C@Matrix([v[i:i+4] for i in range(0,16,4)]).transposed()
for row in json.loads(Path('/tmp/phoenix-sets.json').read_text()):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 S=bpy.context.scene
 S.name=row['name'];S.render.fps=100
 S.frame_start=int(row['path'][0][0]*100);S.frame_end=int(row['path'][-1][0]*100)
 S.render.resolution_x,S.render.resolution_y=1600,900
 for name,vs,ind,mats in row['pieces']:
  g=bpy.data.meshes.new(name)
  g.from_pydata(vs,[],[ind[i:i+3] for i in range(0,len(ind),3)])
  mat=bpy.data.materials.new(name)
  mat.diffuse_color=(.86,.31,.06,1) if name=='Plumage' else (.52,.26,.1,1) if name in ['Penna','Maillon'] else (.12,.058,.17,1)
  g.materials.append(mat)
  for m in mats:
   o=bpy.data.objects.new(name,g);S.collection.objects.link(o);o.matrix_world=tr(m)
 bpy.ops.object.camera_add()
 c=S.camera=bpy.context.object;c.rotation_mode='QUATERNION'
 for t,*k in row['path']:
  c.matrix_world=tr(k[:16]);c.data.angle=2*math.atan(math.tan(math.radians(k[-1])/2)*16/9)
  for key in ['location','rotation_quaternion']:c.keyframe_insert(key,frame=round(t*100))
  c.data.keyframe_insert('lens',frame=round(t*100))
 S.frame_set(round(row['t']*100))
 S.render.engine='BLENDER_WORKBENCH'
 for a in bpy.context.screen.areas:
  if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA'
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(root/('art/set'+row['name']+'123.blend')),compress=True)
