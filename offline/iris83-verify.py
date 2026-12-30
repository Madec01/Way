"""Reopen iris83.blend OR partners83.blend and compare all animation samples.
Set IRIS_STUDY=/tmp/study to also render diagnostic views, never saved to the .blend.
"""
import bpy,json,sys,os
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[-1])
stem=Path(bpy.data.filepath).stem
meta=json.loads((root/'tracks/attraction2'/(stem+'.json')).read_text())
scene=bpy.context.scene
assert not bpy.data.libraries
rigs={}
for name,m in meta.items():
    if 'source' in m:continue
    nodes=sorted([o for o in bpy.data.collections[name].objects if 'index' in o],key=lambda o:o['index'])
    assert len(nodes)==len(m['rigs'])<=48
    for i,(o,r) in enumerate(zip(nodes,m['rigs'])):
        assert o.name==r['name'] and o['control']==r['channel']
        assert r['parent']<i and (r['parent']==-1 or nodes[r['parent']]==o.parent)
        assert o.animation_data.action.fcurves
        rigs[o]=r
err=0
for k in range(25):
    scene.frame_set(1+2*k)
    for o,r in rigs.items():
        err=max(err,max(abs(x-y) for x,y in zip(r['frames'][k],[v for row in list(o.matrix_basis)[:3] for v in row])))
print(stem,len(rigs),'pivots × 25 · max component error',err,flush=True)
assert err<.0000051
if os.getenv('IRIS_STUDY'):
    folder=Path(os.environ['IRIS_STUDY'])
    folder.mkdir(parents=True,exist_ok=True)
    if stem=='partners83':
        Z=(0,0,0)
        exec((root/'offline/iris83-camera.py').read_text())
    scene.render.resolution_percentage=80
    scene.cycles.samples=8
    scene.cycles.use_denoising=False
    for m in bpy.data.materials:
        if m.use_nodes:
            bs=m.node_tree.nodes.get('Principled BSDF')
            if bs:
                bs.inputs['Emission Strength'].default_value=0
                bs.inputs['Transmission Weight'].default_value=0
    actions={o:o.animation_data.action for o in rigs}
    for o in rigs:o.animation_data_clear()
    def shot(name,pose,view,zoom=57):
        phase=dict(gazeX=.5,gazeY=.5,bend=.5,glide=.5)
        phase.update(pose)
        u=min(1,phase.get("upper",0)/.8)
        phase["closed"]=(1-u*u*(3-2*u))*(1-phase.get("bloom",0))
        for o,a in actions.items():
            for f in a.fcurves:
                getattr(o,f.data_path)[f.array_index]=f.evaluate(1+48*phase.get(o['control'],0))
        scene.camera=bpy.data.objects[view]
        if view!='Intrados':scene.camera.data.lens=zoom
        scene.render.filepath=str(folder/(name+'.png'))
        bpy.ops.render.render(write_still=True)
    views=['Face','Trois quarts','Profil','Intrados']
    if stem=='iris83':
        poses=[{},dict(upper=.32,lower=.15,gazeX=.17),dict(upper=1,lower=1,unfold=1,gyro=.64),
               dict(upper=.63,lower=.56,tension=1,gazeX=.85,sector1=1,pullA=1,pullB=1),
               dict(upper=.61,lower=.46,split=1,bass=.6),dict(bud=1),dict(bud=1,bloom=.52),
               dict(bud=1,bloom=1,branch=1)]
        for n,p in enumerate(poses):
            if os.getenv("IRIS_REFRESH") and n in (2,7):continue
            for v,view in enumerate(views if n in [2,7] else views[:1]):
                shot('iris%d%d'%(n,v),p,view,51 if n>=4 else 61)
    else:
        for name in ['amethyst','aureole']:
            for n in ['amethyst','aureole']:bpy.data.collections[n].hide_render=n!=name
            for k in [0,1]:
                for v,view in enumerate(views[:3]):
                    shot(name+str(k)+str(v),dict(wing=k,fan=k),view,89)
