"""blender -b -t 2 -P offline/caldera100.py from the game root.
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
        ob.keyframe_insert('location',frame=3247);ob.keyframe_insert('rotation_euler',frame=3247)
        ob.rotation_euler[1]+=motion;ob.location[0]+=motion*3
        ob.location[2]+=R(-.6,.65)
        ob.keyframe_insert('location',frame=3274);ob.keyframe_insert('rotation_euler',frame=3274)
        frames.append(pose())
    out[m.name]['copies'].append([[round(s,4) for s in ob.scale],frames])
for side in [-1,1]:
    for j in range(66):
        z=R(-50,-13)
        place(crag,side*R(12,45),-5,z,R(2,7),R(8,17),R(3,8),R(0,tau),R(-.32,.32))
    for j in range(78):
        z=R(-12,29)
        x=R(8.7,14)+max(0,4-z)*.27
        place(crag,side*x,-4,z,R(1,3),R(6,11),R(1,3),R(0,tau),-side*.14)
    for j in range(58):
        z=R(3,26)
        place(prism,side*R(5.1,7.8),-2,z,R(.25,.65),R(2.2,5.7),R(.25,.78),R(0,tau),-side*.08)
    for i in range(3):
        for j in range(24):
            z=-12+j*1.65
            place(glass,side*(1.12+i*1.43+R(-.19,.19)),-.92+R(-.18,.08),z,R(.83,1.04),.96,R(1,1.45),R(-.4,.4),R(-.1,.1),side*R(.25,.95) if i<2 else 0)
    # Curved rock vault over the low passage. The middle is open sky above the throat.
    for j in range(20):
        x=side*R(1.7,4.4)
        place(crag,x,-2,9+R(-.9,.9),R(.55,1.12),R(4.5,5.15),R(.7,1.2),0,-side*.21)
for x,z,base in [(-6,0,0),(6,-2,.1),(-1.85,-10,1.3)]:
    for j in range(43):
        u=R(0,tau);rr=R(1.5,3.7)
        place(prism if j%3 else crag,x+cos(u)*rr,-4,z+sin(u)*rr,R(.36,1.05),base+R(4.6,6.5)+max(0,-sin(u))*2,R(.4,.96),R(0,tau),R(-.18,.18))
for j in range(38):
    place(crag,R(-2,2),2.87+R(-.25,.25),R(8.2,13.7),R(.82,1.35),R(.56,1.0),R(.8,1.6),R(0,tau))
scene.frame_set(1)
b.ops.object.camera_add(location=(0,-16,5.3));cam=b.context.object
cam.rotation_euler=(Vector((0,2,6))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=34;scene.camera=cam
scene.render.resolution_x=1280;scene.render.resolution_y=720
b.ops.object.light_add(type='SUN',rotation=(.65,.5,.5));b.context.object.data.energy=3
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/caldera100.blend'),compress=True)
json.dump(out,open('tracks/myboy/crust.json','w'),separators=(',',':'))
