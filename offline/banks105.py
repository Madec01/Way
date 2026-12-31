"""blender -b -t 2 -P offline/banks105.py from the game root.
Metres, +Z up in Blender. Every linked copy becomes one GPU instance.
"""
import bpy, math, random, json, os
from mathutils import Vector
from math import sin,cos,tau
r=random.Random(346)
R=r.uniform
b=bpy
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.fps=30
scene.frame_end=6077
out={}
def rock(key,n,rings,jitter):
    v=[]; f=[]
    a=[(i+R(-.12,.12))*tau/n for i in range(n)]
    radii=[R(.74,1.14) for i in a]
    for j,(y,w,off) in enumerate(rings):
        for i,u in enumerate(a):
            k=j*n+i
            rr=w*radii[i]*R(.96,1.05)
            v.append((rr*cos(u)+off,rr*sin(u),y+cos(u+.4)*jitter*y+R(-.013,.013)))
            if j:
                h=k+1 if i+1<n else k+1-n
                f.extend([(k-n,h-n,k),(k,h-n,h)])
    f.extend([tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))])
    mesh=b.data.meshes.new(key);mesh.from_pydata(v,[],f);mesh.update()
    mat=b.data.materials.new(key);mat.diffuse_color=(.043,.056,.092,1);mesh.materials.append(mat)
    mesh.calc_loop_triangles()
    out[key]=dict(v=[round(x,4) for x,y,z in v for x in (x,z,-y)],f=[x for tri in mesh.loop_triangles for x in tri.vertices],copies=[])
    return mesh
crag=rock('Strata',8,[(0,1.2,0),(.48,1,.05),(.82,.85,.14),(.95,.74,.27),(1,.51,.28)],.13)
prism=rock('Organ',6,[(0,1,0),(.94,1,.05),(1,.8,.06)],.055)
glass=rock('Raft',7,[(0,.8,0),(.78,1,0),(1,.95,0)],.04)
def place(m,x,y,z,w,h,d,az=0,tilt=0,motion=0):
    ob=b.data.objects.new(m.name,m);scene.collection.objects.link(ob)
    ob.location=(x,-z,y);ob.scale=(w,d,h);ob.rotation_euler=(0,tilt,az)
    def pose():return [round(j,4) for j in (*ob.location,*ob.rotation_euler)]
    frames=[pose()]
    if motion:
        ob.keyframe_insert('location',frame=1282);ob.keyframe_insert('rotation_euler',frame=1282)
        ob.rotation_euler[1]+=motion;ob.location[0]+=motion*18
        ob.location[2]+=R(-.6,.65)
        ob.keyframe_insert('location',frame=1354);ob.keyframe_insert('rotation_euler',frame=1354)
        frames.append(pose())
    out[m.name]['copies'].append([[round(s,4) for s in ob.scale],frames])
# The east curtain slides on the second voice. Keep a corridor for the lake descent.
for side in [-1,1]:
    for j in range(53):
        z=R(-46,41)
        place(crag,side*R(23,39),-11,z,R(3,8),R(15,35),R(2,7),R(-2,2))
    for j in range(36):
        place(prism,side*R(9,24),-11,R(-29,-22),R(.8,2),R(13,19),R(.9,2),R(-2,2),R(-.12,.12))
    for j in range(20):
        place(glass,side*R(2,16),-.61,R(25,41),R(.6,3),R(.55,1.15),R(.6,3),R(-2,2))
for x,z,n,h in [(-15,3,36,13),(-9,-5,18,8),(13,-8,24,14),(-6,-18,14,12),(3,-19,18,5),(-15,17,18,8),(-3,19,12,4),(-1,27,12,3)]:
    for j in range(n):
        place(prism,x+R(-2,2),-10,z+R(-4,4),R(.44,1),10+h*R(.25,1.15),R(.5,1.4),R(-.5,.5),R(-.07,.07))
for i in range(7):
    place(prism,4.7+i*.49,-10,-8,.75,R(17,21),1.25,0,.01,.23)
for i in range(6):
    place(prism,13.4,4.7+.23*i,1.4+.22*i,.58,5.6-i*.2,.54,0,-1.34)
    place(prism,13.5,-11,1.45+.23*i,1.35,18,.77,0,-.045)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/banks105.blend'),compress=True)
json.dump(out,open('tracks/myboy/banks105.json','w'),separators=(',',':'))
