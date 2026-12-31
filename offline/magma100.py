"""blender -b -t 2 -P offline/magma100.py (from Way).
Z-up Blender, +Y towards summit, -Y towards lens. Continuous frames at 30Hz.
"""
import bpy, random, struct, json, os
from math import *
from mathutils import Vector
from mathutils.noise import noise_vector
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=30
sc.frame_start=0;sc.frame_end=6077
bpy.context.preferences.filepaths.save_version=0
random.seed(100)
u=random.uniform
basalt=bpy.data.materials.new('Obsidienne • cendre bleue')
basalt.diffuse_color=(.05,.072,.15,1)
basalt.use_nodes=True
attr=basalt.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name="Cendre"
basalt.node_tree.links.new(attr.outputs[0],basalt.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
fire=bpy.data.materials.new('Coulée • altération thermique')
fire.diffuse_color=(1,.109,.016,1)
win=[]
def mesh(name,verts,faces,colors,loc=(0,0,0),anim=(),uv=None):
    g=bpy.data.meshes.new(name)
    g.from_pydata(verts,[],faces)
    o=bpy.data.objects.new(name,g)
    sc.collection.objects.link(o)
    g.materials.append(fire if uv else basalt)
    if uv:
        layer=g.uv_layers.new(name='Trajectoire')
        for loop in g.loops: layer.data[loop.index].uv=uv[loop.vertex_index]
    else:
        gcolor=g.color_attributes.new(name="Cendre",type='FLOAT_COLOR',domain="POINT")
        for i,k in enumerate(colors): gcolor.data[i].color=(.055*k,.084*k,.155*k,1)
    o.location=loc
    for t,x,y,z,rx,ry,rz in anim:
        o.location=Vector(loc)+Vector((x,y,z))
        o.rotation_euler=tuple(radians(a) for a in (rx,ry,rz))
        o.keyframe_insert('location',frame=t*30)
        o.keyframe_insert('rotation_euler',frame=t*30)
    win.append(o)
    return o

def terrain(a,f):
    p=Vector((cos(a),sin(a),f))
    h=1-f
    detail=noise_vector(p*7)[0]*.78+noise_vector(p*26)[1]*.27
    relief=.82*sin(a*22+f*1.1)+.72*sin(a*11-f*4)+.52*cos(a*31+f*4)+.45*sin(a*6+f*8)
    ridge=(sin(a*44+f*5.2)*.24+sin(a*56-f*7)*.22+detail+relief)
    r=4.5+25*(h**1.65)+ridge*(1.15+h*.7)
    return Vector((r*cos(a),r*sin(a),15.4*f+detail+.52*relief))
v=[];faces=[];c=[]
N=184;L=28
for j in range(L+1):
    for i in range(N):
        a=tau*i/N
        pt=terrain(a,j/L)
        v.append(pt)
        c.append(.38+.45*sin(a*7)**2+.32*noise_vector(pt*.9)[0]+.14*u(0,1))
        if j:
            k=i+j*N;h=j*N+(i+1)%N
            faces.extend(((k-N,h-N,h),(h,k,k-N)))
mesh('Strates',v,faces,c)
# Branching rivers sampled exactly on the same triangles as the slope.
def ribbon(v,faces,uv,line,widths,phase):
    k=len(v)
    for i,(p,w) in enumerate(zip(line,widths)):
        d=line[min(len(line)-1,i+1)]-line[max(0,i-1)]
        perp=d.cross(Vector((p.x,p.y,p.z*.7))).normalized()
        for side in (-1,1):
            v.append(p+perp*side*w)
            uv.append(((side+1)*.5,phase+i/(len(line)-1)))
        if i: faces.append((k-2,k-1,k+1,k))
        k+=2
def project(a,f):
    ix=a/tau*N; iy=f*L; i=int(ix)%N;j=min(L-1,int(iy)); x=ix-floor(ix);y=iy-j
    k=j*N+i;h=j*N+(i+1)%N
    p=v[k]*(1-max(x,y))+v[h+N]*min(x,y)+v[h]*max(0,x-y)+v[k+N]*max(0,y-x)
    return p+p.normalized()*.12
for group,angles in enumerate(((4.62,), (4.11,4.78,5.1,3.8,5.46),(3.1,4.45,4.26,4.98,5.88,2.1),(5.32,3.65,4.87,3.97,4.68,6.12,1,1.5))):
    pts=[];ff=[];uv=[]
    for a0 in angles:
        gl=u(-.23,.23)
        length=u(.84,1)
        for k in range(3):
            amp=(.47 if k==0 else .19)*u(.65,1.4)
            offset=u(.11,.47) if k else 0
            branch=u(-.22,.22) if k else 0
            line=[];ww=[]
            for j in range(101):
                f=offset+(length-offset)*j/100
                a=a0+gl*f+.015*sin(f*27+a0*21)+.018*cos(f*53+a0)+.004*sin(f*130)+branch*(f-offset)
                line.append(project(a,1-f))
                ww.append(amp*(.67+.27*cos(44*f+a0*3)+.2*sin(73*f))*min(1,(100-j)*.22))
            ribbon(pts,ff,uv,line,ww,0)
    mesh('Laves'+str(group),pts,ff,[],uv=uv)
# closed cross sections of an inclined tooth separated by a common split.
quiet=(0,0,0,0,0,0)
for side in [-1,1]:
    p=[];cs=[];ff=[]
    for j in range(17):
        f=j/16
        cx=2.5*f+.24*sin(j*2.7)+.07*sin(j*9)
        w=(3 if side<0 else 2.4)*(1-.91*f**1.6)+u(.05,.4)
        l=2.1-1.6*f
        for i,(x,y) in enumerate([(0,-1),(.48,-1.23),(1,-.82),(1,.5),(.72,1.16),(0,1)]):
            p.append((cx+side*w*x,y*l+f*.79,f*10.15+u(-.35,.34)*x))
            cs.append(.22 if i in (0,5) else .55+u(-.18,.4))
            k=len(p)-1;h=j*6+(i+1)%6
            if j:ff.append((k-6,h-6,h,k))
    ff.extend([(5,4,3,2,1,0),tuple(range(96,102))])
    if side<0: ff=[tuple(reversed(f)) for f in ff]
    anim=[(0,*quiet),(32.71,*quiet),(33.2,.116*side,0,0,0,side*.8,0),(34.5,.08*side,0,0,0,side*.4,0),(86.67,.08*side,0,0,0,side*.4,0),(87.3,.16*side,0,0,0,side*1,0),(151.35,.16*side,0,0,0,side*1,0),(156.63,.18*side,0,0,0,side*2,0),(162.14,.32*side,0,0,0,side*4,0),(162.58,.65*side,.36,.33,7,side*22,5),(163.5,side*1.5,.25,-2,14,side*76,side*-5),(165.1,side*2,.25,-5,18,side*97,side*3)]
    mesh('Dent'+str(side),p,ff,cs,(0,1.45,13.85),anim)
# basalt slabs along the crown, and fracture fragments
for i in range(21):
    a=tau*i/21
    r=4.7+u(-.45,.65)
    t0=162.14+u(.01,.48)
    h=u(3.1,5.6)
    if i==12:t0=86.74;h=8.3
    if i in (15,16):h=2.6
    loc=(r*cos(a),r*sin(a),12.5)
    p=[];cs=[];ff=[]
    for j in range(5):
        for k in range(8):
            b=k*tau/8
            w=(1.74-.18*j)*u(.9,1.23)*(1-.19*j if i==12 else 1)
            p.append((w*cos(b)+cos(a)*j*.12+(.37*j if i==12 else 0),w*sin(b)+sin(a)*j*.12,j*h/4+u(-.36,.32)))
            cs.append(u(.36,1.18))
            m=j*8+k;n=j*8+(k+1)%8
            if j:ff.append((m-8,n-8,n,m))
    ff.append(tuple(range(32,40)))
    anim=[(0,*quiet),(27.5,*quiet),(32.68,cos(a)*.18,sin(a)*.18,.14,0,0,0),(32.95,cos(a)*.32,sin(a)*.32,.37,1,2,0),(34.2,.14*cos(a),.14*sin(a),.1,0,0,0),(t0,.14*cos(a),.14*sin(a),.1,0,0,0),(t0+.38,cos(a)*.81,sin(a)*.81,.88,(-13 if i==12 else 13)*sin(a),(13 if i==12 else -13)*cos(a),18),(t0+1.6,cos(a)*1.3,sin(a)*1.3,-1.2,(-68 if i==12 else 68)*sin(a),(68 if i==12 else -68)*cos(a),27),(t0+2.6,cos(a)*1.44,sin(a)*1.44,-2,(-92 if i==12 else 92)*sin(a),(92 if i==12 else -92)*cos(a),31)]
    mesh('Couronne%02d'%i,p,ff,cs,loc,anim)
# Fracture core and reservoir
for name,r,depth,loc,anim in [
    ('Fente',.58,9.92,(0,1.45,13.85),[(0,*quiet),(162.14,*quiet),(162.6,0,0,-6,14,0,0),(163.7,0,0,-11,80,0,0)]),
    ('Lac',5,.93,(0,0,13.75),[(0,*quiet),(162.14,*quiet),(163.7,0,0,.57,0,0,0)])]:
    p=[];ff=[];uv=[]
    for j in range(17):
        f=j/16
        for k in range(18):
            a=k*tau/18
            rad=r*(1-.65*f if name=='Fente' else 1)
            cx=2.5*f+.24*sin(j*2.7)+.07*sin(j*9) if name=='Fente' else 0
            p.append((cx+rad*cos(a),rad*sin(a)-1.6+f*2.15 if name=='Fente' else rad*sin(a),f*depth))
            uv.append((.5,f))
            m=j*18+k;n=j*18+(k+1)%18
            if j:ff.append((m-18,n-18,n,m))
    ff.append(tuple(range(288,306)))
    mesh(name,p,ff,[],loc,anim,uv)
for t,label in [(32.71,"Fracture"),(75.85,"Les voix"),(86.74,"Chute de basalte"),(108.21,"Chambre"),(156.63,"Affaissement"),(162.14,"Effondrement"),(163.7,"Couronne brisée")]:
    sc.timeline_markers.new(label,frame=round(t*30))
sc.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/magma100.blend'),compress=True)
# packed i16 positions, RGB or 2D motion coordinates, indexed triangles
meta=[];buf=bytearray()
for o in win:
    g=o.data
    g.calc_loop_triangles()
    uv=g.uv_layers.active
    if uv:
        data={lp.vertex_index:uv.data[lp.index].uv for lp in g.loops}
    for i,v in enumerate(g.vertices):
        x,y,z=v.co
        a,b=data[i] if uv else (g.color_attributes['Cendre'].data[i].color[2]/.31,0)
        buf.extend(struct.pack('<hhhBB',round(x*920),round(z*920),round(-y*920),round(max(0,min(1,a))*255),round(b*255)))
    for t in g.loop_triangles:buf.extend(struct.pack('<HHH',*t.vertices))
    clip=[]
    frames=sorted(set(k.co.x for c in o.animation_data.action.fcurves for k in c.keyframe_points)) if o.animation_data else [0]
    for f in frames:
        sc.frame_set(int(f),subframe=f-int(f))
        x,y,z=o.location
        rx,ry,rz=o.rotation_euler
        clip.append([round(q,5) for q in (f/30,x,z,-y,rx,rz,-ry)])
    meta.append([o.name,len(g.vertices),len(g.loop_triangles),clip])
open('tracks/myboy/magma.bin','wb').write(buf)
json.dump(meta,open('tracks/myboy/magma.json','w'),separators=(',',':'))
