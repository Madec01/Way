"""blender -b art/city.blend --python-exit-code 1 -P offline/city-verify.py -- "$PWD" """
import json,sys,bpy
from pathlib import Path
src=Path(sys.argv[-1])
models=json.loads((src/'tracks/boss1/city.json').read_text())
scene=bpy.context.scene
print('objects',len(bpy.data.objects),'collections',len(bpy.data.collections),'actions',len(bpy.data.actions))
assert not bpy.data.libraries
for name,m in models.items():
    if 'source' in m:continue
    rigs=m['rigs']
    by_index={o['index']:o for o in bpy.data.collections[name].objects if 'index' in o}
    assert len(by_index)==len(rigs)<=48
    error=0
    for frame in range(1,50,2):
        scene.frame_set(frame)
        for i,clip in enumerate(rigs):
            o=by_index[i]
            assert o['control']==clip['channel']
            if clip['parent']>=0:assert by_index[clip['parent']]==o.parent
            transformed=[float(x) for row in list(o.matrix_basis)[:3] for x in row]
            expected=clip['frames'][0 if len(clip['frames'])==1 else (frame-1)//2]
            error=max(error,max(abs(a-b) for a,b in zip(transformed,expected)))
    print(name,len(rigs),'pivots × 25 · max component error',error)
    assert error<.0000051
