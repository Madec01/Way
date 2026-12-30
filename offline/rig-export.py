"""Shared V76 articulated export. Run sacred-blender.py or city-blender.py."""
import bpy, math, sys, struct, json
from math import sin,cos,pi,tau
from mathutils import Vector, noise as mineral
from pathlib import Path
root=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.frame_end=49
out=root/'tracks'/track
mats=[]
for name,hexcode in palette:
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    col=tuple((v/255)**2.2 for v in bytes.fromhex(hexcode))+(1,)
    mat.diffuse_color=col
    nodes=mat.node_tree.nodes
    shader=nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=col
    shader.inputs['Metallic'].default_value=.82 if name in ['Old gold','Verdigris','Copper','Titanium'] else .26
    shader.inputs['Roughness'].default_value=.32
    noise=nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=37
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.23
    bump.inputs['Distance'].default_value=.012
    mat.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    mat.node_tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    if len(mats) in [2,5,8]:
        shader.inputs['Emission Color'].default_value=col
        shader.inputs['Emission Strength'].default_value=1.6
        shader.inputs['Transmission Weight'].default_value=.28
    if name=='Glass':shader.inputs['Transmission Weight'].default_value=.8
    mats.append(mat)

models={}
def asset(name):
    global collection,rigs,objects
    collection=bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    rigs,objects=[],[]
    models[name]=(collection,rigs,objects)

Z=(0,0,0)
U=(1,1,1)
def pivot(name,channel,origin,keys,parent=None):
    rig=bpy.data.objects.new(name,None)
    collection.objects.link(rig)
    rig['origin']=origin
    rig['control']=channel
    rig.empty_display_size=.13
    rig.parent=parent
    rig['index']=len(rigs)
    rigs.append(rig)
    offset=Vector(origin)-Vector(parent['origin'] if parent else Z)
    rig.location=offset
    for phase,loc,rot,scale in keys:
        rig.location=offset+Vector(loc)
        rig.rotation_euler=rot
        rig.scale=scale
        for path in ('location','rotation_euler','scale'):
            rig.keyframe_insert(data_path=path,frame=1+phase*48)
    return rig

def mesh(name,verts,faces,mat,rig,bevel=0):
    data=bpy.data.meshes.new(name)
    org=Vector(rig['origin'])
    data.from_pydata([Vector(v)-org for v in verts],[],faces)
    data.materials.append(mats[mat])
    o=bpy.data.objects.new(name,data)
    collection.objects.link(o)
    o.parent=rig
    if bevel:
        b=o.modifiers.new('Chased edges','BEVEL')
        b.width=bevel
        b.segments=1
    objects.append((o,mat,rig['index']))
    return o

def art(file):
    exec((root/'offline'/file).read_text(),globals().copy())
for file in modules:art(file)
# Sample actual Blender animation curves rather than reconstructing them in GLSL.
meta={}
for name,(_,rigs,_) in models.items():
    assert len(rigs)<=48,(name,len(rigs))
    meta[name]=dict(rigs=[dict(name=r.name,channel=r['control'],parent=r.parent['index'] if r.parent else -1,frames=[]) for r in rigs])
for frame in range(1,50,2):
    scene.frame_set(frame)
    for name,(_,rigs,_) in models.items():
        for r,clip in zip(rigs,meta[name]['rigs']):
            if frame>1 and not r.animation_data:continue
            clip['frames'].append([round(x,5) for row in list(r.matrix_basis)[:3] for x in row])
scene.frame_set(49)
deps=bpy.context.evaluated_depsgraph_get()
# Batch decimation before extraction to reuse one evaluated dependency graph.
proxies={}
if stem=='sanctuary' or globals().get('simplify'):
    for source in globals().get('simplify') or ['wheel','bird','titan','keystone','door','dome','court','belvedere','ruin','choirLoft','crypt','suspension']:
        col,_,items=models[source]
        for o,m,g in items:
            if globals().get("simplify") and o.parent["control"]=="bloom":continue
            if len(o.data.polygons)<=(16 if globals().get('simplify') else 7):continue
            tmp=bpy.data.objects.new('Simplify',o.data)
            col.objects.link(tmp)
            tmp.modifiers.new('Light','DECIMATE').ratio=.33
            proxies[o]=tmp
    deps.update()
with (out/(stem+'.bin')).open('wb') as stream:
    exports=list(models)+[k+'Low' for k in lowModels]
    for name in exports:
        low=name.endswith('Low')
        source=name.removesuffix('Low')
        col,rigs,objects=models[source]
        if low:meta[name]=dict(source=source)
        verts={}
        indices=[]
        for o,m,g in objects:
            if low and o.name.startswith(("Bolt","Stud")):continue
            data=o.data if low else o.evaluated_get(deps).data
            if low and (stem=="sanctuary" or globals().get('simplify')):
                if o.name.startswith(('Cabochon','Stud','Bolt','Rivet')):continue
                if source in ('court','belvedere','dome') and o.name.startswith('Crescent') and m==1:continue
                if o in proxies:data=proxies[o].evaluated_get(deps).data
            data.calc_loop_triangles()
            for tri in data.loop_triangles:
                for i in tri.vertices:
                    xyz=data.vertices[i].co
                    if low and o in proxies and globals().get('simplify'):
                        xyz=Vector([max(o.bound_box[0][j],min(o.bound_box[6][j],xyz[j])) for j in range(3)])
                    # Bake mineral variation and recesses into the last byte.
                    grain=mineral.noise(xyz*7.2,noise_basis='PERLIN_NEW')
                    patina=round(128+118*min(1,max(-1,grain)))
                    key=struct.pack('<3h3bBBB',*(round(x*1000) for x in xyz),*(round(x*127) for x in tri.normal),m,g,patina)
                    indices.append(verts.setdefault(key,len(verts)))
        print(name,len(rigs),len(verts),len(indices)//3,flush=True)
        meta[name].update(start=stream.tell(),count=len(verts),length=len(indices))
        stream.write(b''.join(verts))
        stream.write(struct.pack('<%dH'%len(indices),*indices))
        if low:continue
        studio=bpy.data.objects.new(name+' • study',None)
        scene.collection.objects.link(studio)
        studio.rotation_euler.x=pi/2
        studio.location.x=spacing*list(models).index(name)
        for r in rigs:
            if not r.parent:r.parent=studio
(out/(stem+'.json')).write_text(json.dumps(meta,separators=(',',':'))+'\n')
if proxies:bpy.data.batch_remove(ids=list(proxies.values()))
scene.frame_set(30)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/(stem+'.blend')),compress=True)
