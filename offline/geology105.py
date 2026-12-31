"""blender -b -t 3 -P offline/geology105.py
The file and the game use metres, all animation times are master seconds.
Author in Y-up, rotate each Blender pivot into Z-up. Reuse 6 closed meshes.
"""
from pathlib import Path
import bpy, math, random, json
from math import sin,cos,tau,pi,radians
from mathutils import Vector, Quaternion
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=30
sc.frame_start=0;sc.frame_end=6077
bpy.context.preferences.filepaths.save_version=0
random.seed(105)
rnd=random.uniform
B=lambda v:(v[0],-v[2],v[1])
Q=lambda q:(q.w,q.x,-q.z,q.y)
def orient(x=0,y=0,z=0):
    return Quaternion((0,1,0),y) @ Quaternion((0,0,1),z) @ Quaternion((1,0,0),x)
basalt=bpy.data.materials.new('Prismes • ombres aubergine')
basalt.diffuse_color=(.044,.047,.093,1)
fire=bpy.data.materials.new('Plans de clivage • verre chaud')
fire.diffuse_color=(.87,.124,.019,1)
meshes=[]
archive=[]
def template(name,vertices,faces,hot):
    g=bpy.data.meshes.new(name)
    g.from_pydata([B(v) for v in vertices],[],faces)
    g.update()
    g.materials.append(basalt);g.materials.append(fire)
    for poly in g.polygons:poly.material_index=int(poly.index in hot)
    g.calc_loop_triangles()
    meshes.append(g)
    archive.append(dict(id=name,v=[round(x,4) for v in vertices for x in v],
        f=[j for tri in g.loop_triangles for j in tri.vertices],
        hot=[int(tri.polygon_index in hot) for tri in g.loop_triangles],clips=[]))

def strips(verts,n,hotbands,pillar=False):
    faces=[];hot=set()
    for i in range(n,len(verts)):
        j=i+1 if (i+1)%n else i+1-n
        if i//n in hotbands or pillar and i%n==1 and i//n>2:hot.add(len(faces))
        faces.append((i-n,j-n,j,i))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
    return faces,hot

for variant in range(3):
    verts=[]
    profile=[(0,.84),(.25,1),(.34,.96),(.348,.81),(.363,.94),(.71,.81),(.83,.73),(.848,.66),(.86,.7),(.965,.63),(1,.42)]
    n=6+variant
    for level,(y,r) in enumerate(profile):
        for k in range(n):
            angle=-tau*k/n-.64+y*.05
            w=r*rnd(.91,1.08)
            verts.append((cos(angle)*w+.13*y,y+rnd(-.005,.005)+.065*cos(angle+variant)*y**6,sin(angle)*w))
    f,h=strips(verts,n,[3,8],True)
    template('Orgue %02d'%variant,verts,f,h)

# Closed slices, with the heated interior exposed below the crust.
for variant in range(2):
    verts=[]
    n=10
    for y,r in [(-1,.78),(-.74,.94),(-.65,.91),(-.62,.965),(-.21,1),(-.093,1),(-.05,.95),(0,.91)]:
        for i,(x,z) in enumerate([(0,.5),(.46,.51),(.77,.49),(.93,.51),(1,.25),(.98,-.38),(.91,-.5),(.6,-.49),(.27,-.48),(0,-.485)]):
            verts.append(((x-.5)*r+.5+rnd(-.009,.009),y+.08*sin(i*1.78+variant)-.049*x,z*r+rnd(-.012,.012)))
    f,h=strips(verts,n,[3,6])
    template('Lèvre %02d'%variant,verts,f,h)

def pivot(kind,name,scale,keys,socket=None):
    g=meshes[kind]
    ob=bpy.data.objects.new(name,g)
    sc.collection.objects.link(ob)
    ob.scale=scale[0],scale[2],scale[1]
    ob.rotation_mode='QUATERNION'
    frames=[];prev=None
    for t,pos,q in keys:
        if prev and q.dot(prev)<0:q.negate()
        prev=q
        ob.location=B(pos)
        ob.rotation_quaternion=Q(q)
        ob.keyframe_insert('location',frame=t*30)
        ob.keyframe_insert('rotation_quaternion',frame=t*30)
        frames.append([round(x,5) for x in [t,*pos,q.x,q.y,q.z,q.w]])
    archive[kind]['clips'].append(dict(name=name,scale=[round(x,5) for x in scale],keys=frames,socket=socket))

# Two rows shear, peel away on their roots and incline into an elliptical
# crown. Long axes point toward the centre, tangentially offset.
for i in range(42):
    side=1 if i%2 else -1
    k=i//2
    z=-23+1.98*k
    x=side*(18.7+rnd(-.7,1.4)+.065*max(z,0))
    h=rnd(7.6,11.8)
    width=rnd(.89,1.25)
    y=rnd(-2,-.55)
    if 11<k<18:h*=.74
    a=pi*(k+.5)/21-pi/2
    theta=a if side>0 else pi-a
    lag=.042*(k%7)+.094*(i%3)
    rest=orient(rnd(-.05,.05),rnd(-.12,.12),-.03*side)
    def ring(turn):
        angle=theta+turn
        point=(19.2*cos(angle),15.85+4.31*sin(angle)+.48*cos(4*angle),-5+19.2*sin(angle))
        return point,orient(.27,-angle,pi*.50)
    b,r=ring(0)
    q,v=ring(.24)
    fall=rnd(.4,2.1)
    keys=[
        (0,(x,y,z),rest),
        (74.7+lag,(x,y,z),rest),
        (75.85+lag,(x-.69*side,y+.65,z),orient(.02,0,.12*side)),
        (76.69+lag,(x,y+3.1,z),orient(.23,-theta*.36,.46*side)),
        (78.18+lag,b,r),(82.66+.26*lag,q,v),
        (85.62+fall,(x+side*1.18,7.9,z),orient(.37,side*1.47,side*.37)),
        (87.34+fall,(x,y,z),orient(.12,side*.59,-side*.54)),
        (88.07+fall,(x,y-.35,z),orient(.17,side*.48,-side*rnd(.4,1.19)))]
    pivot(i%3,'Diadème.%02d'%i,(width,h,width*.93),keys)

# The two hinge lines are outside the trench. Positive local X points
# toward the fault. The vent socket is registered before any animation.
for row in range(12):
    for side in (-1,1):
        z=3.6+row*2.08
        y=-.07+rnd(-.064,.09)
        x=side*9.1
        length=8.97+rnd(-.125,.05)
        orientY=0 if side==-1 else pi
        def slab(roll):return orient(0,orientY,roll)
        f=abs(z-12)*.043 + rnd(.015,.188)
        swell=rnd(.035,.13)
        keys=[(0,(x,y,z),slab(0)),(100.9+f,(x,y,z),slab(0)),
              (101.35+f,(x,y+.12,z),slab(swell)),(101.84+f,(x,y-.08,z),slab(-.034)),
              (102.49+f,(x,y,z),slab(.002)),(108.35+f,(x,y,z),slab(.002)),
              (108.58+f,(x+side*.36,y+.21,z),slab(.019)),
              (109.39+f,(x,y,z),slab(-rnd(.60,1.09))),
              (110.64+f,(x,y-.17,z),slab(-rnd(1.0,1.48))),
              (111.2+f,(x,y-.31,z),slab(-rnd(1.04,1.39)))]
        socket=[.86,-.04,.05] if row%3!=0 else None
        pivot(3+(row+(side==1))%2,'Rift.%02d.%s'%(row,side),(length,rnd(1.4,2.9),2.08),keys,socket)
# The terraces continue below the waterline so a dive exposes real strata.
# Islands are centred on the same anatomical datums as hands105.js.
verts=[]
N=12
for band,(h,w) in enumerate([(-1,1.67),(-.74,1.57),(-.64,1.23),(-.57,1.45),(-.55,1.41),(-.51,1.23),(-.31,1.06),(-.24,1.32),(-.226,1.29),(-.19,1.19),(-.05,.95),(0,.81)]):
    for k in range(N):
        a=-k*tau/N+.05*sin(h*12)
        scale=w*(1+.1*sin(4*a+1.23)+rnd(-.047,.047))
        verts.append((scale*cos(a),h+(.32 if h==0 else .7)*(.019*sin(2*a)+.026*sin(3*a+1)+rnd(-.009,.009)),scale*sin(a)))
f,h=strips(verts,N,[4,8])
template('Escarpement',verts,f,h)
for actor,(x,y,z,yaw) in enumerate([(-8,0,0,.65),(8,1,-4,-.75),(-1,3,-14,.22)]):
    for j in range(7):
        a=-.8*pi+j*1.6*pi/6
        lx=sin(a)*2.1
        lz=cos(a)*1.58-.41
        mid=x+cos(yaw)*lx+sin(yaw)*lz
        deep=z+cos(yaw)*lz-sin(yaw)*lx
        top=y+rnd(.38,1.15)
        pose=(mid,top,deep),orient(0,a+yaw,.028*cos(j))
        pivot(5,'Socle.%d.%d'%(actor,j),(1.54,top+11,1.27),[(0,*pose),(202.56,*pose)])
    for side in (-1,1):
        keys=[]
        for t,shift in [(0,0),(32.57,0),(32.71,.34),(33.2,.34),(42.85,.34),(45.1,.34),(65.08,.34),(69.3,.34),(75.72,.34),(75.85,.34),(156.63,.34),(161.95,.34),(162.02,.34),(162.14,.56),(163.48,.56)]:
            dx=0;dy=0;dz=0
            if actor==0:
                dy=-shift;dz=.14 if t>=33.2 else 0
            if actor==1:
                k=1.47 if t>=161.95 else 1 if t>=45.1 else 0
                dx=.68*side*k;dz=-.43*k;dy=-.22 if t>=162.14 else 0
            if actor==2:
                dy=(.32 if t>=69.3 else 0)-(.45 if t>=75.85 else 0)-(4.6 if t>=163.48 else 0)
            lx=3.2*side+dx;lz=2.55+dz
            keys.append((t,(x+cos(yaw)*lx+sin(yaw)*lz,y+1.15+dy,z+cos(yaw)*lz-sin(yaw)*lx),orient(0,yaw)))
        pivot(5,'Corniche.%d.%d'%(actor,side),(1.53,y+12.6,1.58),keys)

# Inner wall of the fissure. The two lips are fed by the lake upstream.
for i in range(-5,6):
    x=1.69*i
    at=(x,-.75+.17*sin(i),.2+.22*cos(i*4))
    pivot(5,'Brèche.%02d'%i,(1.86,12.5,2.1),[(t,at,orient(0,i*.68)) for t in (0,202.56)])

# The east curtain reveals a perched basin screened by cut basalt.
for j,(x,h,z,w) in enumerate([(4.3,8.48,-9.8,.89),(5.24,8,-9.19,1.34),(6.1,8.33,-9.56,.69)]):
    pivot(5,'Source de Roux.%d'%j,(w,20,1.61),[(t,(x,h,z),orient(0,.35*j)) for t in (0,202.56)])

for t,label in [(75.85,'Décollement'),(78.18,'Couronne'),(86.67,'Gradins'),(101.35,'Secousse'),(108.35,'Cisaillement'),(110.64,'Gouffre')]:
    sc.timeline_markers.new(label,frame=round(t*30))
sc.frame_set(2360)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/geology105.blend'),compress=True)
(root/'tracks/myboy/geology105.json').write_text(json.dumps(archive,separators=(',',':')))
