"""blender -b -t 3 -P offline/sentinels-blender.py -- /absolute/path/to/repo"""
import bpy, math, sys, struct
from math import sin,cos,pi
from pathlib import Path
root=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
mats=[]
for name,col in [('Basalt','34283e'),('Hammered electrum','d69545'),('Solar glass','ffdf92'),('Obsidian','100b20'),('Copper','854338'),('Lava','ff4119'),('Stone','69505a')]:
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=tuple(i/255 for i in bytes.fromhex(col))+(1,)
    mats.append(mat)
def mesh(name,verts,faces,mat,bevel=0,jaw=False):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.materials.append(mats[mat])
    o=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(o)
    o['jaw']=int(jaw)
    if bevel:
        b=o.modifiers.new('Chased edges','BEVEL')
        b.width=bevel
        b.segments=1
    return o

def shell(name,rows,mat,bevel=.012,jaw=False,n=20):
    verts=[(x+rx*sin(i*2*pi/n),y,z+rz*cos(i*2*pi/n)) for y,rx,rz,z,x in rows for i in range(n)]
    faces=[tuple(range(n)),tuple(range(len(verts)-1,len(verts)-1-n,-1))]
    for j in range(len(rows)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            faces.append((a,a+n,b+n,b))
    return mesh(name,verts,faces,mat,bevel,jaw)
def panel(name,pts,mat,d=.065,b=.009,jaw=False):
    n=len(pts)
    v=pts+[(x,y,z-d) for x,y,z in pts]
    return mesh(name,v,[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],mat,b,jaw)
def jewel(x,y,z,w,h,m):
    mesh('Prism',[(x,y+h,z),(x-w,y,z),(x,y-h,z),(x+w,y,z),(x,y,z+w*.6)],[(i,(i+1)%4,4) for i in range(4)],m)
def ring(r,w,z,m,n=72):
    v=[(a*cos(i*2*pi/n),a*sin(i*2*pi/n)+.15,z+b) for i in range(n) for a,b in [(r-w,0),(r,w),(r+w,0),(r,-w)]]
    mesh('Sun disc',v,[(i*4+j,i*4+(j+1)%4,((i+1)%n)*4+(j+1)%4,((i+1)%n)*4+j) for i in range(n) for j in range(4)],m)
ring(1.13,.027,-.6,1)
ring(1.23,.009,-.61,2)
for i in range(36):
    a=2*pi*i/36
    panel('Ray',[(r*cos(a+b),.15+r*sin(a+b),-.57) for r,b in [(1.13,-.028),(1.13,.028),(1.44 if i%3==0 else 1.22,0)]],1 if i%3 else 2,.02,0)
shell('Effigy',[(.96,.28,.32,0,0),(.72,.67,.61,0,0),(.29,.76,.69,0,0),(.025,.705,.62,0,0),(-.21,.68,.67,0,0),(-.48,.46,.61,.09,0),(-.55,.37,.525,.13,0)],6)
shell('Throat',[(-.37,.39,.39,.09,0),(-.88,.275,.26,.12,0)],3)
shell('Mandible',[(-.55,.49,.59,.056,0),(-.72,.44,.55,.09,0),(-.93,.26,.385,.21,0),(-.98,.16,.29,.26,0)],6,.012,True)
shell('Nose',[(.29,.085,.075,.644,0),(-.19,.114,.139,.712,0),(-.295,.181,.121,.735,0),(-.35,.105,.067,.71,0)],1,.008,False,8)
shell('Crown',[(1.18,.24,.25,-.1,0),(.86,.735,.68,-.08,0),(.43,.79,.745,-.047,0),(.23,.775,.742,-.04,0)],0)
for y in [.27,.38,.72]:
    shell('Diadem',[(y+.054,.797,.76,-.028,0),(y,.797,.76,-.028,0)],1,.006)
for s in [-1,1]:
    def plate(name,pts,m,*args):
        return panel(name,[(s*x,y,z) for x,y,z in pts],m,*args)
    for i in range(2):
        x=.56+i*.098
        plate('Wing',[(x,.18,.43-i*.12),(x+.155,1.08-i*.18,.22-i*.12),(x+.38,1.46-i*.23,.03-i*.11),(x+.24,.03,.24-i*.1),(x+.31,-.85+i*.16,.07-i*.11),(x+.11,-.54,.25-i*.11)],1 if i!=1 else 0,.122,.016)
    plate('Temple',[(.47,.31,.615),(.77,.5,.402),(.76,-.22,.43),(.52,-.72,.451),(.5,-.4,.554)],0)
    plate('Orbit',[(.057,.115,.687),(.535,.229,.554),(.596,.078,.547),(.274,-.087,.667),(.095,-.046,.692)],3)
    plate('Eye',[(.136,.056,.705),(.277,.084,.69),(.49,.117,.61),(.329,.005,.681),(.241,-.003,.707)],2,.025,.003)
    plate('Brow',[(0,.13,.765),(.087,.281,.754),(.607,.374,.565),(.683,.309,.517),(.511,.18,.631),(.136,.102,.744)],1,.103,.015)
    plate('Cheek',[(.165,-.095,.7),(.58,.062,.57),(.61,-.155,.564),(.352,-.45,.62)],4)
    plate('Tear',[(.286,-.064,.708),(.36,-.036,.685),(.392,-.33,.656)],1)
    plate('Jawline',[(.573,-.23,.55),(.41,-.49,.62),(.327,-.54,.63),(.404,-.302,.654)],1)
    plate('Upper lip',[(0,-.483,.761),(.103,-.456,.754),(.302,-.537,.611),(0,-.545,.767)],4,.085,.006)
    plate('Lower lip',[(0,-.57,.753),(.301,-.548,.61),(.131,-.64,.703),(0,-.649,.721)],4,.08,.006,True)
    plate('Chin',[(0,-.976,.59),(.397,-.71,.536),(.478,-.577,.448),(.269,-.91,.488)],1,.054,.007,True)
    for j in range(3):
        x=.712+j*.072
        plate('Tassel',[(x,-.06,.46-j*.064),(x+.04,-.05,.46-j*.064),(x+.076,-1.2+j*.135,.36-j*.064),(x+.037,-1.05+j*.135,.36-j*.064)],1 if j!=1 else 5,.052,.006)
    jewel(s*.739,.028,.53,.127,.21,1)
    jewel(s*.739,.028,.586,.071,.134,5)
    for i in range(1,5):
        x=.121*i
        jewel(s*x,.47+.04*i,.733-x*x*.7,.044,.48-i*.08,1)
jewel(0,.69,.741,.16,.624,1)
jewel(0,.544,.815,.103,.326,3)
jewel(0,.526,.862,.062,.22,2)
shell('Resonator',[(-.52,.24,.1,.414,0),(-.63,.285,.13,.416,0),(-.77,.16,.09,.39,0)],5,.007,False,12)
# The neck and recessed stepped capital stay rigid when the face bows.
shell('Neck',[(-.32,.42,.49,-.19,0),(-1.04,.46,.49,-.175,0),(-1.24,.63,.64,-.145,0)],0,.02,2,12)
shell('Plinth',[(-1.18,.74,.72,-.14,0),(-1.27,.79,.78,-.14,0),(-1.46,.65,.63,-.14,0),(-2.04,.86,.81,-.14,0)],0,.018,2,8)
for y,r in [(-1.21,.796),(-1.34,.775),(-1.52,.69)]:
    shell('Collar',[(y,r,r,-.14,0),(y-.048,r,r,-.14,0)],1,.008,2,8)
# Right-hand bay of the basilica. Metres, +Y up, camera travels along -Z.
# 3 = structure, 4 = opening rib, 5 = luminous inlay, 6 = organ pipes.
def beam(name,path,width,depth,mat,group=3):
    verts=[]
    for j,(x,y,z) in enumerate(path):
        a,b=path[max(0,j-1)],path[min(len(path)-1,j+1)]
        angle=math.atan2(b[1]-a[1],b[0]-a[0])
        verts.extend((x-i*sin(angle)*width,y+i*cos(angle)*width,z+k*depth) for i,k in [(-1,-1),(1,-1),(1,1),(-1,1)])
    faces=[(3,2,1,0),tuple(range(len(verts)-4,len(verts)))]
    for j in range(len(path)-1):
        for i in range(4):
            a=4*j+i;b=4*j+(i+1)%4
            faces.append((a,b,b+4,a+4))
    mesh(name,verts,faces,mat,0,group)

for j in range(3):
    y=-2.24+.17*j
    beam('Processional stair',[(4.12+j*.38,y,0),(10,y,0)],.098,6,0)
    beam('Gilded edge',[(4.13+j*.38,y+.075,0),(4.18+j*.38,y+.075,0)],.014,6,1,5)
for x in [3.6,3.8]:
    beam('Canal',[(x,-2.29,0),(x+.045,-2.29,0)],.024,6,2,5)
for z in [-5.3,5.3]:
    for j in range(3):
        x=6.9+.68*j
        shell('Cluster column',[(9+j,.14,.12,z,x),(7+j,.34,.33,z,x),(5,.29,.26,z,x),(-1,.37,.31,z,x),(-2,.53,.42,z,x)],0,0,3,8)
        for y in [-1,4.8,5.15,6.6+j]:
            shell('Bronze fillet',[(y,.4,.37,z,x),(y-.11,.4,.37,z,x)],1,0,3,8)
        beam('Flute',[(x-.37,-1,z),(x-.29,4.8,z)],.036,.05,2,5)
    path=[(6.78,4.85,z),(6.58,6,z),(5.85,7.15,z),(4.86,7.93,z),(3.3,8.58,z),(1.35,9.17,z),(0,10.05,z)]
    beam('Pointed arcade',path,.42,.29,0,4)
    for h in [-.43,.43]:
        beam('Archivolt',[(x,y+h,d+.28) for x,y,d in path],.072,.09,1,4)
    beam('Vault fire',[(x,y-.25,d+.31) for x,y,d in path],.036,.022,2,4)
    for j in range(5):
        x=2+j*.82
        beam('Finial',[(x,9.6-.42*j,z),(x,11.9-.18*j,z)],.09,.12,4,4)
for j in range(-5,6):
    z=j*.88
    y=8.5+4*cos(j*.57)
    x=10.4-abs(j)*.24
    shell('Organ',[(y+.95,.05,.04,z,x),(y,.39,.39,z,x),(-2.5,.4,.4,z,x)],0,0,6,8)
    beam('Pipe light',[(x-.4,-1,z),(x-.4,y,z)],.045,.04,2,6)
    shell('Lip',[(y,.42,.42,z,x),(y-.15,.42,.42,z,x)],1,0,6,8)
for j in range(2):
    # Radial fan of gilded tracery behind each crown.
    path=[(9.12-j*.21,2.1+4.66*sin(i*pi/20),4.66*cos(i*pi/20)) for i in range(21)]
    for a,b in zip(path,path[1:]):
        x,y,z=a
        mesh('Lancet',[(x,y,z),b,(b[0],b[1]-.16,b[2]*.966),(x,y-.16,z*.966)],[(0,1,2,3)],1 if j else 5,0,5)

# Two mirrored leaves and the rising lintel. The middle stays open to the horizon.
for i in range(6):
    x=1.65+i*.93
    y=4.75+i*.43
    beam('Portcullis',[(x,-2.55,0),(x,y,0),(x+.34,y+1.1,0)],.385,.27,0,7)
    beam('Solar channel',[(x,-2.4,.285),(x,y,.285),(x+.34,y+1.1,.285)],.037,.018,2,7)
    for k in (-1,1):
        beam('Intaglio',[(x+.32*k,-2.38,.29),(x+.32*k,y,.29)],.033,.022,1,7)
for y in (-1.6,1.8):
    beam('Tie',[(1.36,y,.34),(3.1,y+.84,.34),(6.95,y+1.12,.34)],.18,.08,4,7)
    beam('Inlay',[(1.36,y,.43),(3.1,y+.84,.43),(6.95,y+1.12,.43)],.042,.016,1,7)
for j in range(3):
    y=4.25+.39*j
    beam('Crown rail',[(0,y,0),(2.6,y,0),(4.9,y+1.45,0),(8.2,y+1.45,0)],.22,.39,0,8)
    beam('Gold edge',[(0,y,.4),(2.6,y,.4),(4.9,y+1.45,.4),(8.2,y+1.45,.4)],.04,.04,2 if j==0 else 1,8)
for j in range(8):
    x=2.65+.65*j
    beam('Halo feather',[(x,5.25,0),(x+.68,7+j*.52,0),(x+.82,7.88+j*.52,0)],.18,.17,4,8)
    beam('Burnished edge',[(x,5.25,.18),(x+.68,7+j*.52,.18),(x+.82,7.88+j*.52,.18)],.025,.018,1,8)

# Separate pivots retained in the editable scene. Runtime evaluates their rotations from the master.
rig=bpy.data.objects.new('Atlas',None)
jaw=bpy.data.objects.new('Jaw hinge',None)
for e in [rig,jaw]:bpy.context.collection.objects.link(e)
jaw.parent=rig
jaw.location=(0,-.35,0)
deps=bpy.context.evaluated_depsgraph_get()
vertices={}
indices=[]
for o in sorted(bpy.context.scene.objects,key=lambda o:o.get("jaw",-1),reverse=True):
    if o.type!='MESH':continue
    data=o.evaluated_get(deps).data
    data.calc_loop_triangles()
    for tri in data.loop_triangles:
        for i in tri.vertices:
            v=data.vertices[i].co
            key=struct.pack('<3h3bBBx',*(round(x*2000) for x in v),*(round(x*127) for x in tri.normal),mats.index(o.data.materials[0]),o['jaw'])
            indices.append(vertices.setdefault(key,len(vertices)))
    if o['jaw']>=3:continue
    o.parent=jaw if o['jaw']==1 else rig
    if o['jaw']==1:o.location.y=.35
with (root/'tracks/finalbattle/atlas.bin').open('wb') as f:
    f.write(struct.pack('<I',len(vertices)))
    f.write(b''.join(vertices))
    f.write(struct.pack('<%dH'%len(indices),*indices))
print(len(vertices),len(indices)//3)
rig.scale=(2.92,)*3
rig.rotation_euler.y=-1.99
rig.location=(6.8,1.92,0)
portal=bpy.data.collections.new("Gate • right leaf")
bpy.context.scene.collection.children.link(portal)
bay=bpy.data.collections.new('Atlas • right bay')
bpy.context.scene.collection.children.link(bay)
for o in list(bpy.context.scene.collection.objects):
    (portal if o.get("jaw",0)>=7 else bay).objects.link(o)
    bpy.context.scene.collection.objects.unlink(o)
for o in [*bay.objects,*portal.objects]:
    if not o.parent:
        o.rotation_euler.rotate_axis('X',pi/2)
        x,y,z=o.location
        o.location=(x,-z,y)
mirror=bpy.data.objects.new('Western leaf',None)
bpy.context.scene.collection.objects.link(mirror)
mirror.instance_type='COLLECTION'
mirror.instance_collection=portal
mirror.scale.x=-1
for row in range(5):
    for side in (-1,1):
        if row==0 and side==1:continue
        obj=bpy.data.objects.new('Antiphon',None)
        bpy.context.scene.collection.objects.link(obj)
        obj.instance_type='COLLECTION'
        obj.instance_collection=bay
        obj.scale.x=side
        obj.location.y=row*12
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/atlas.blend'))
