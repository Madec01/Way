"""From the repository root, run after node offline/solar-inspect.cjs /tmp.
blender -b art/solar.blend -t 2 --python-exit-code 1 -P offline/solar-compare.py -- /tmp/solar-jaws.json
"""
import bpy,json,sys
from pathlib import Path
src=Path.cwd()
models=json.loads((src/'tracks/finalbattle/solar.json').read_text())
matrices=json.loads(Path(sys.argv[-1]).read_text())
for name,data in matrices.items():
    err=0
    rigs=models[models[name].get('source',name)]['rigs']
    for sample in data['samples']:
        bpy.context.scene.frame_set(sample['frame'])
        allvalues=[]
        world=bpy.data.objects[rigs[0]['name']].parent.matrix_world.inverted()
        for r in rigs:
            o=bpy.data.objects[r['name']]
            con=world@o.matrix_world
            allvalues.extend(x for row in list(con)[:3] for x in row)
        assert len(sample['received'])==len(allvalues)
        err=max(err,max(abs(x-y) for x,y in zip(sample['received'],allvalues)))
    print(name,len(rigs)*3,'world matrices, frame samples 13 25 37, max absolute GPU error vs Blender',err)
    assert err<.00005
