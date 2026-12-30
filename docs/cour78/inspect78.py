import bpy,json,sys
from pathlib import Path
p=Path(sys.argv[-1])
for name in ['atlas','sanctuary']:
 bpy.ops.wm.open_mainfile(filepath=str(p/'art'/f'{name}.blend'))
 print(name,len(bpy.data.objects),len(bpy.data.actions),list(bpy.data.collections.keys()),flush=True)
 if name=='atlas':continue
 data=json.loads((p/'tracks/finalbattle/sanctuary.json').read_text())
 for f in [1,13,25,37,49]:
  bpy.context.scene.frame_set(f)
  for n,m in data.items():
   for r in m.get('rigs',[]):
    o=bpy.data.objects[r['name']]
    v=[x for row in list(o.matrix_basis)[:3] for x in row]
    assert max(abs(x-y) for x,y in zip(v,r['frames'][min((f-1)//2,len(r['frames'])-1)]))<.00002
 print('verified',f)
