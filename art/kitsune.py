"""Kitsune, the messenger. Run blender -b --python art/kitsune.py to rebuild.
All dimensions below use game coordinates: right X, up Y, near Z.
A compact single-skin export shares the same weights and joint animation
as the Blender file. No interchange libraries or external assets needed.
"""
import bpy, bmesh, json
from math import sin,cos,pi,atan2,sqrt,acos
from mathutils import Vector,Quaternion
from pathlib import Path

out=Path(__file__).resolve().parent
T=2*pi
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=60
scene.tool_settings.use_keyframe_insert_auto=False
bpy.context.preferences.filepaths.save_version=0
def blender(v): return Vector((v[0],-v[2],v[1]))
def game(v): return [v.x,v.z,-v.y]
def rgb(c):return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))

ink='101027';shade='212143';blue='353966';hair='15122b'
white='fff7da';pearl='e1d9ba';gold='e7a143';sand='ffd366';brown='704128'
red='f5211c';dark='a1072a';blush='ff5340';black='07081b';light='71fff4'
palette=[ink,shade,blue,hair,white,pearl,gold,sand,brown,red,dark,blush,black,light]
materials=[]
for c in palette:
    m=bpy.data.materials.new('#'+c)
    m.diffuse_color=(*rgb(c),1)
    m.metallic=.47 if c in (gold,sand) else .06
    m.roughness=.47
    materials.append(m)

# Skeleton. Child offsets are stored relative to the parent's origin in bind pose.
bones=[]; parents=[]; origin={}; offsets=[]; ends=[]
def joint(name,parent,offset,tail):
    bones.append(name)
    parents.append(bones.index(parent) if parent else -1)
    origin[name]=Vector(offset)+origin.get(parent,Vector((0,0,0)))
    ends.append(origin[name]+Vector(tail))
    offsets.append(list(offset))
joint('hips',None,(0,1.08,0),(0,.14,0))
joint('chest','hips',(0,.04,0),(0,.57,0))
joint('mask','chest',(0,.571,0),(0,.27,0))
joint('crest','mask',(-.137,.251,0),(-.291,.13,0))
joint('mantle','chest',(-.18,.059,0),(-.45,-.31,0))
for n,z in [('R',1),('L',-1)]:
    joint('braid'+n,'chest',(-.173,0,.155*z),(-.12,-.35,.058*z))
    joint('leg'+n,'hips',(0,0,z*.104),(0,-.51,0))
    joint('shin'+n,'leg'+n,(0,-.51,0),(0,-.51,0))
    joint('tabi'+n,'shin'+n,(0,-.51,0),(.22,-.059,0))
    joint('arm'+n,'chest',(0,.439,z*.21),(0,-.337,0))
    joint('elbow'+n,'arm'+n,(0,-.337,0),(0,-.306,0))
    joint('hand'+n,'elbow'+n,(0,-.306,0),(0,-.13,0))
    for i in range(9):
        joint('silk'+n+str(i),'chest' if not i else 'silk'+n+str(i-1),
              (-.132,.541,z*.055) if not i else (-.272,0,0),(-.272,0,0))

# Mesh primitives are custom lofts, folded cloth and brushed tapered strokes.
points=[]; weights=[]; polygons=[]; colors=[]
def vertex(b,v,w=None):
    points.append(blender(origin[b]+Vector(v)))
    weights.append(w or [(bones.index(b),1)])
    return len(points)-1
def face(c,*ids):
    polygons.append(ids)
    colors.append(palette.index(c))
def strip(c,a,b):
    for j in range(len(a)):
        k=(j+1)%len(a)
        face(c,a[j],a[k],b[k],b[j])
def loft(b,c,rows,n=10):
    prev=None
    for row in rows:
        y,rx,rz,x,z,tilt=(*row,0,0,0)[:6]
        ids=[]
        for i in range(n):
            a=T*i/n
            ids.append(vertex(b,(x+rx*cos(a),y+tilt*cos(a),z+rz*sin(a))))
        if prev:strip(c,prev,ids)
        else:face(c,*ids)
        prev=ids
    face(c,*reversed(ids))
def oval(b,c,pos,r,n=8):
    x,y,z=pos;rx,ry,rz=r
    loft(b,c,[(y+ry*sin(a),rx*cos(a),rz*cos(a),x,z) for a in (-1.47,-.84,-.24,.35,.94,1.46)],n)
def stroke(b,c,start,end,r,r2=None,n=6):
    if r2 is None:r2=r
    d=Vector(end)-Vector(start)
    u=d.orthogonal().normalized()
    v=u.cross(d).normalized()
    def loop(p,w):
        return [vertex(b,Vector(p)+w*(u*cos(T*i/n)+v*sin(T*i/n))) for i in range(n)]
    l=loop(start,r);h=loop(end,r2)
    strip(c,l,h);face(c,*l);face(c,*reversed(h))
def blade(b,c,path,depth=.011):
    a=[vertex(b,p) for p in path]
    d=[vertex(b,(x,y,z+depth)) for x,y,z in path]
    strip(c,a,d);face(c,*a);face(c,*reversed(d))

# Indigo tunic, overlapping ivory lames and red obi clasp
b='chest'
loft(b,ink,[(-.144,.116,.18),(.051,.162,.19),(.187,.134,.146),(.356,.18,.202),(.476,.144,.216),(.596,.097,.103)],12)
for i in range(3):
    y=.114+i*.066; r=.171+i*.009
    loft(b,blue,[(y,r,.183),(y+.054,r-.013,.18)])
    loft(b,gold,[(y,r+.002,.185),(y+.008,r+.002,.185)])
loft(b,white,[(.245,.159,.191,0,0,-.044),(.355,.204,.216,0,0,-.02),(.48,.171,.234),(.538,.116,.155)],12)
loft(b,gold,[(.242,.162,.195,0,0,-.044),(.267,.177,.204,0,0,-.04)])
loft(b,dark,[(-.029,.193,.211),(.066,.195,.217),(.112,.172,.189)])
loft(b,red,[(0,.196,.221),(.041,.199,.222)])
# Scroll capsule with braided cord and gold end caps strapped behind the shoulders
stroke(b,brown,(-.223,.082,-.084),(-.223,.592,-.084),.081)
for y in (.074,.15,.499,.591):
    stroke(b,sand,(-.223,y-.021,-.084),(-.223,y+.021,-.084),.088)
for z in [-1,1]:
    stroke(b,brown,(-.127,.488,.167*z),(.082,.103,.188*z),.034)
    stroke(b,gold,(-.127,.488,.201*z),(.082,.103,.22*z),.009)
    oval(b,sand,(.035,.039,.229*z),(.052,.052,.022))
    oval(b,ink,(.035,.039,.247*z),(.029,.029,.008))
    b='braid'+('R' if z>0 else 'L')
    stroke(b,red,(0,0,0),(-.082,-.226,.065*z),.016)
    stroke(b,sand,(-.082,-.226,.065*z),(-.082,-.257,.065*z),.024)
    stroke(b,red,(-.082,-.257,.065*z),(-.12,-.362,.058*z),.016,.039)
    # Split swallowtail coat
    b='mantle'
    blade(b,shade,[(.08,.025,.135*z),(-.16,-.056,.221*z),(-.594,-.333,.241*z),(-.177,-.356,.223*z),(.028,-.144,.176*z)],.016*z)
    blade(b,gold,[(-.004,-.141,.2*z),(-.16,-.321,.253*z),(-.491,-.322,.26*z),(-.156,-.338,.253*z)])
    b='chest'
for y,r,x in [(.505,.175,0),(.535,.191,0),(.576,.171,.014),(.606,.165,.023)]:
    loft(b,red if y!=.505 else dark,[(y-.048,r,.207,x,0,-.027),(y,r+.013,.19,x,0,-.018)],12)
oval(b,dark,(-.172,.561,.102),(.084,.076,.071))

# Kitsune mask. The silhouette includes swept ears, a sharp muzzle and three
# lacquer markings on each cheek, all solid meshes so the detail survives closeups.
b='mask'
oval(b,hair,(-.013,.148,0),(.224,.223,.196),12)
loft(b,white,[(.004,.048,.066,.152),(.064,.118,.148,.117),(.137,.136,.183,.107),(.236,.156,.174,.08),(.297,.091,.131,.066),(.32,.047,.084,.064)],14)
loft(b,white,[(.023,.061,.06,.162),(.067,.084,.077,.2),(.122,.054,.054,.2)],8)
oval(b,ink,(.264,.079,0),(.033,.024,.04))
for z in [-1,1]:
    def mark(c,pts,thickness=.007):
        blade(b,c,[(x,y,z*d) for x,y,d in pts],z*thickness)
    loft(b,white,[(.195,.093,.059,.034,z*.108),(.315,.078,.038,-.008,z*.132),(.476,.004,.004,-.099,z*.153)],8)
    mark(red,[(-.09,.44,.155),(-.054,.279,.175),(.049,.281,.169)])
    mark(gold,[(-.05,.31,.183),(-.044,.263,.181),(.013,.271,.181)])
    mark(ink,[(.222,.113,.137),(.206,.166,.154),(.031,.234,.203),(.078,.134,.204),(.166,.105,.174)],.009)
    mark(red,[(.207,.132,.158),(.177,.165,.184),(.067,.19,.222),(.141,.129,.201)],.009)
    mark(sand,[(.191,.138,.19),(.127,.161,.213),(.166,.134,.203)])
    mark(red,[(.239,.18,.099),(.072,.264,.188),(.148,.197,.185)])
    mark(gold,[(.232,.212,.078),(.168,.286,.149),(.122,.274,.164),(.166,.254,.158)])
    mark(red,[(.026,.144,.204),(.078,.085,.186),(.144,.08,.168)])
    mark(red,[(.012,.109,.197),(.07,.049,.171),(.119,.047,.155)])
    mark(white,[(.032,.16,.191),(-.083,.038,.182),(.078,.074,.167)])
    mark(hair,[(-.128,.255,.144),(-.187,.088,.151),(-.043,-.013,.159),(.018,.286,.174)])
    stroke(b,gold,(-.045,.114,z*.193),(-.045,.119,z*.206),.032)
    stroke(b,red,(-.045,.095,z*.193),(-.092,-.025,z*.212),.007,.022)
# Brush of black hair with gold tie
stroke(b,gold,(-.124,.253,0),(-.219,.307,0),.066)
for i in range(6):
    z=(i-2.5)*.038
    tip=(-.374-i*.025,.046+.139*sin(i*1.07),z*1.5)
    stroke('crest',hair if i%2 else ink,(-.088,.061,0),(-.236,.147,z),.051,.079)
    stroke('crest',hair if i%2 else ink,(-.236,.147,z),tip,.081,.004)

# Puffed hakama, reinforced shin guards, wrapped soles and lamellar pauldrons
for n,z in [('R',1),('L',-1)]:
    b='leg'+n
    loft(b,shade,[(-.569,.068,.061),(-.434,.122,.094),(-.402,.156,.139,-.029),(-.276,.169,.138,-.011),(-.082,.125,.127),(.042,.101,.115)],10)
    for i in range(3):
        y=-.183+i*.061
        loft(b,blue,[(y,.146,.044,-.019,.133*z,-.043),(y+.074,.127,.038,-.02,.129*z,-.015)],8)
        loft(b,gold,[(y,.152,.047,-.019,.133*z,-.043),(y+.013,.15,.047,-.019,.133*z,-.043)],8)
    loft(b,ink,[(-.489,.105,.094),(-.422,.133,.11)])
    b='shin'+n
    loft(b,ink,[(-.539,.071,.073),(-.321,.081,.069),(-.168,.114,.083,-.023),(.006,.091,.092)])
    oval(b,gold,(.061,.006,0),(.056,.083,.095))
    loft(b,white,[(-.421,.067,.072,.019),(-.159,.108,.101,-.014),(-.068,.103,.097,.004,0,.045)])
    for y,d in [(-.431,.083),(-.361,.092),(-.117,.119)]:
        loft(b,gold,[(y,d,d*.92),(y+.026,d,d*.92)])
    stroke(b,brown,(.018,-.34,z*.084),(.039,-.126,z*.094),.01,.019)
    b='tabi'+n
    loft(b,ink,[(-.087,.173,.088,.083),(-.014,.146,.084,.065),(.065,.081,.067)],10)
    loft(b,red,[(-.101,.168,.085,.08),(-.077,.177,.092,.084)])
    loft(b,gold,[(.012,.097,.081,.01),(.043,.084,.073)])
    b='arm'+n
    loft(b,ink,[(-.398,.059,.057),(-.255,.084,.083),(-.145,.121,.101),(.06,.084,.079)])
    for i in range(3):
        y=-.207+.077*i;d=.145-.005*i
        loft(b,white,[(y,d,d*.84,0,z*.021),(y+.073,d-.017,d*.74,0,z*.018)],10)
        loft(b,gold,[(y-.005,d+.005,d*.87,0,z*.021),(y+.013,d,d*.87,0,z*.021)])
        for k in [-1,1]:oval(b,red,(k*.053,y+.041,z*.125),(.009,.023,.013),5)
    loft(b,pearl,[(.02,.14,.121),(.074,.111,.104),(.103,.066,.072)])
    b='elbow'+n
    loft(b,ink,[(-.337,.059,.062),(-.118,.081,.076),(.041,.073,.064)])
    loft(b,white,[(-.263,.067,.063),(-.072,.092,.087),(-.036,.093,.074)])
    for y,d in [(-.279,.078),(-.085,.101)]:loft(b,gold,[(y,d,d),(y+.033,d,d)])
    stroke(b,red,(.014,-.241,z*.065),(.014,-.092,z*.089),.011,.024)
    b='hand'+n
    oval(b,ink,(0,-.064,0),(.061,.09,.062))
    oval(b,pearl,(-.016,-.047,z*.047),(.05,.052,.016))
    oval(b,brown,(.042,-.065,z*.027),(.029,.05,.028))

# Double-tailed scarf. Each edge ring shares its two nearest joints.
for n,z in [('R',1),('L',-1)]:
    prev=None
    for j in range(18):
        i=j//2; b='silk'+n+str(i)
        wid=(.084 if z>0 else .047)*(1-.43*(j/17)**3)
        if n=='L' and j>13:break
        w=[(bones.index(b),.5),(bones.index(b)+1,.5)] if j%2 and i<8 else None
        ids=[]
        for v,d in [(1,0),(0,.034),(-1,0),(-1,-.014),(0,.019),(1,-.014)]:
            x=-(j%2)*.136
            if j==(17 if z>0 else 13):x+=.073*(1-v)
            ids.append(vertex(b,(x,wid*v,d*z),w))
        if prev:
            k=0
            for c in ([sand,gold,gold,gold,gold,gold] if j==(16 if z>0 else 12) else
                      [red,red,dark,dark,blush,blush] if z>0 else [dark,dark,dark,red,red,red]):
                l=(k+1)%6
                face(c,prev[k],prev[l],ids[l],ids[k]);k+=1
        else:face(red,*ids)
        prev=ids
    face(red,*ids)

# Create a real weighted armature in the native Blender file.
mesh=bpy.data.meshes.new('Kitsune couture')
mesh.from_pydata(points,[],polygons)
mesh.update()
obj=bpy.data.objects.new('Kitsune • Messager',mesh)
scene.collection.objects.link(obj)
for m in materials:obj.data.materials.append(m)
for p,c in zip(mesh.polygons,colors):p.material_index=c
bm=bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(mesh)
bm.free()
mesh.calc_loop_triangles()
arm=bpy.data.armatures.new('Kitsune')
rig=bpy.data.objects.new('Kitsune • Rig',arm)
scene.collection.objects.link(rig)
arm.display_type='STICK'
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for i,b in enumerate(bones):
    eb=arm.edit_bones.new(b)
    eb.head=blender(origin[b])
    eb.tail=blender(ends[i])
    if parents[i]>=0: eb.parent=arm.edit_bones[bones[parents[i]]]
bpy.ops.object.mode_set(mode='OBJECT')
for b in bones:obj.vertex_groups.new(name=b)
for i,W in enumerate(weights):
    for j,w in W:obj.vertex_groups[j].add([i],w,'REPLACE')
obj.parent=rig
mod=obj.modifiers.new('Kitsune','ARMATURE')
mod.object=rig
# Integer positions at 0.1 mm. Triangles grouped by palette index, two joint
# influences per vertex for the silk, one everywhere else.
data=dict(bones=bones,offsets=offsets,parents=parents,colors=palette,
          xyz=[round(x*10000) for v in mesh.vertices for x in game(v.co)],
          skin=[j for W in weights for j in (W[0][0],W[-1][0])],
          faces=[[] for c in palette],clips={})
for p in mesh.loop_triangles:
    data['faces'][p.material_index].extend(p.vertices)

# Pose design. Root movement comes from the road, never from keyframe drift.
# At 6 m/s a 36-frame cycle moves exactly 3.6 m. The contacting foot travels
# backward by the same distance as the road. Roll over the toe on release.
def clamp(t):return max(0,min(1,t))
def ease(t):t=clamp(t);return t*t*(3-2*t)
def arc(a,b,t):return a+(b-a)*ease(t)
def curve(keys,p):
    for i in range(1,len(keys)):
        x,v=keys[i]
        if p<=x:
            last,start=keys[i-1]
            t=(p-last)/(x-last)
            return tuple(arc(a,b,t) for a,b in zip(start,v))
    return keys[-1][1]
def footpath(p):
    p=p%1
    if p<.25:
        r=-.684*ease((p-.147)/.103)
        # Track the toe starting at x=.45+.248.
        x=.45-3.6*p+.248*(1-cos(r))-.101*sin(r)
        return x,.101*cos(r)-.248*sin(r),r
    knots=[
        (.25,(-.33,.235,-.684),(-3.6,0,0)),
        (.404,(-.758,.619,-1.52),(0,1.9,-2)),
        (.54,(-.357,.773,-1.48),(5.3,0,2)),
        (.76,(.62,.514,-.61),(3.24,-2.43,4.2)),
        (.864,(.761,.262,-.078),(0,-1.9,3)),
        (1,(.45,.101,0),(-3.6,0,0))]
    for k in range(1,len(knots)):
        a,x,v=knots[k-1];b,y,w=knots[k]
        if p<=b:
            f=b-a;t=(p-a)/f
            return tuple(arc(m,n,t)+f*t*(1-t)*((1-t)*o-t*r) for m,n,o,r in zip(x,y,v,w))
def rotation(rx=0,ry=0,rz=0):
    return Quaternion((0,0,1),ry) @ Quaternion((1,0,0),rx) @ Quaternion((0,-1,0),rz)
def choreography(mode,t):
    run=mode=='Sprint'
    p=t if run else .083
    breath=sin(2*T*p); swing=cos(T*(p+.073))
    hip=.974-.054*breath
    lean=-.486+.048*breath
    yaw=-.162*swing
    bank=.043*swing
    head=.063*sin(2*T*(p+.23))-.05
    bodyX=0;scarf=.0;roll=0;reach=0
    if mode=='Bond':
        hip,lean,bodyX,scarf=curve([
            (0,(.927,-.51,0,0)),(.105,(.703,-.79,.024,-.12)),
            (.289,(1.855,-.363,.062,-.16)),(.51,(2.217,-.615,.133,.124)),
            (.709,(1.891,-.428,.085,.35)),(.861,(.974,-.42,.012,.075)),
            (.933,(.689,-.88,.037,-.21)),(1,(.927,-.51,0,0))],t)
        yaw=-.186*cos(T*t)
    if mode=='Glissade':
        hip,lean,bodyX,scarf=curve([
            (0,(.886,-.423,0,0)),(.142,(.491,.483,.058,.162)),
            (.295,(.229,.911,.128,.289)),(.706,(.223,.968,.15,.204)),
            (.882,(.47,.09,.102,.192)),(1,(.917,-.514,0,0))],t)
        yaw=-.161
    if mode in ('Droite','Gauche'):
        s=1 if mode=='Droite' else -1
        d=sin(pi*t)
        bank=s*(.493*d-.16*sin(2*T*t));roll=-.102*s*d
        hip=.907-.193*d;lean=-.593-.192*d;yaw=-s*.176*d
    if mode=='Tir':
        reach,kick=curve([(0,(0,0)),(.179,(1,0)),(.297,(1,1)),(.672,(1,.08)),(1,(0,0))],t)
        yaw=.164*reach;lean=-.468+.192*kick
    q={'hips':rotation(roll),'chest':rotation(bank,yaw,lean),
       'mask':rotation(-bank*.5,-yaw*.83-.119,head-lean),
       'crest':rotation(0,.12*sin(T*p),.114*sin(2*T*p+.24)+.26*scarf),
       'mantle':rotation(0,.16*cos(T*p),.161*sin(2*T*p)-.392-lean*.84-.725*ease(lean))}
    for n,z in [('R',1),('L',-1)]:
        q['braid'+n]=rotation(0,0,-.479-lean-.136*sin(2*T*p+z)-.896*ease(lean))
        x,y,r=footpath(p+(0 if z>0 else .5))
        A=.141-1.531*swing*z; E=1.254-.216*swing*z; W=-.046
        pad=0
        if mode=='Bond':
            lift,extend=curve([(0,(0,0)),(.119,(0,0)),(.307,(1,.04)),(.584,(1,.3)),(.773,(.711,.905)),(.861,(0,1)),(1,(0,1))],t)
            x=(.303*z*(1-2*extend))*(1-lift)+lift*(.219 if z>0 else -.795)
            y=.101+lift*(hip-(.332 if z>0 else .431)-.101)
            r=lift*(-.37 if z>0 else -1.2)
            A=-.157+z*(.743-2.092*lift);E=1.144-.23*z
        elif mode=='Glissade':
            stretch=sin(pi*t)**.55
            x=.257+(.747 if z>0 else .183)*stretch
            r=(.77 if z>0 else .17)*stretch
            y=.101*cos(r)+.088*sin(r)
            A=(-1.014 if z>0 else .97)-lean
            E=(.312 if z>0 else .641)
            W=-.61
        elif mode in ('Droite','Gauche'):
            x=.42*z-.05;r=-.13;y=.101*cos(r)-.248*sin(r)+.104*z*sin(roll)
            A=(-1.06 if s==z else .879);E=.971;pad=s*.094
        elif mode=='Tir':
            A=(.68+1.36*reach-.695*kick) if z>0 else -.911
            E=(1.19*(1-reach)+.769*kick) if z>0 else 1.733
            W=-.073*kick;pad=-.023*reach if z>0 else 0
        h=hip-y
        bend=acos(clamp(sqrt(x*x+h*h)/1.02))
        angle=atan2(x,h)+bend
        q['leg'+n]=rotation(-roll,0,angle)
        q['shin'+n]=rotation(rz=-2*bend)
        q['tabi'+n]=rotation(rz=r-angle+2*bend)
        q['arm'+n]=rotation(-.115*z+pad,0,A)
        q['elbow'+n]=rotation(rz=E)
        q['hand'+n]=rotation(rz=W)
        wave=0
        for j in range(9):
            target=-.139-.117*z-.406*sin(j*1.27-T*t*2+z)-scarf*.74
            bend=.203*sin(j*.452+T*t)
            if j==0:
                local=q['chest'].inverted() @ rotation(-.152*z, .114*z,target)
            else:
                local=rotation(bend,.083*cos(j*.655+T*t),target-wave)
            q['silk'+n+str(j)]=local;wave=target
    return q,(bodyX,hip-1.08,0)

# Blender bone-local rest axes differ from the portable Y-up joint axes.
basis={name:arm.bones[name].matrix_local.to_quaternion() for name in bones}
rig.animation_data_create()
for name,frames in [('Sprint',36),('Bond',33),('Glissade',34),('Droite',16),('Gauche',16),('Tir',18)]:
    act=bpy.data.actions.new(name)
    act.use_fake_user=True
    rig.animation_data.action=act
    clip=[]
    density=2 if name=='Sprint' else 1
    for tick in range(frames*density+1):
        f=tick/density
        orientations,offset=choreography(name,f/frames)
        key=[round(x,5) for x in offset]
        for i,b in enumerate(bones):
            pb=rig.pose.bones[b];R=basis[b]
            q=R.inverted() @ orientations[b] @ R
            if f and q.dot(pb.rotation_quaternion)<0:q.negate()
            pb.rotation_quaternion=q
            pb.keyframe_insert(data_path='rotation_quaternion',frame=1+f,group=b)
            if b=='hips':
                pb.location=R.inverted() @ blender(offset)
                pb.keyframe_insert(data_path='location',frame=1+f,group=b)
            # Same keys as the rig, returned to Y-up game coordinates.
            a=R @ pb.rotation_quaternion @ R.inverted()
            key.extend(round(x*32767) for x in (a.x,a.z,-a.y,a.w))
        clip.append(key)
    for fc in act.fcurves:
        for k in fc.keyframe_points:k.interpolation='LINEAR'
        if name=='Sprint':fc.modifiers.new('CYCLES')
    data['clips'][name]=clip
rig.animation_data.action=bpy.data.actions['Sprint']
scene.frame_start=1;scene.frame_end=36;scene.frame_set(3)
(out.parent/'kitsune.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

# Save a clean, named inspection view, lighting and an orthographic portrait camera.
def point(cam,at):
    cam.rotation_euler=(Vector(at)-cam.location).to_track_quat('-Z','Y').to_euler()
camera=bpy.data.cameras.new('Portrait')
cam=bpy.data.objects.new('Portrait',camera)
scene.collection.objects.link(cam)
cam.location=(2.32,-8,2.49)
point(cam,(-.44,0,1.14))
camera.type='ORTHO';camera.ortho_scale=4.66
scene.camera=cam
scene.render.resolution_x=1440
scene.render.resolution_y=900
scene.render.resolution_percentage=100
world=bpy.data.worlds.new('Aube')
scene.world=world
world.color=(.09,.12,.194)
for label,loc,c,e in [('Warm',(3,-4,5),(1,.85,.65),730),('Edge',(-2,2,4),(.37,.87,1),1000),('Cool',(-2,-4,2),(.51,.73,1),435)]:
    sun=bpy.data.lights.new(label,type='AREA')
    sun.energy=e;sun.color=c;sun.size=4
    lamp=bpy.data.objects.new(label,sun)
    scene.collection.objects.link(lamp)
    lamp.location=loc
    point(lamp,(0,0,1.14))
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        sp=area.spaces.active
        sp.region_3d.view_perspective='ORTHO'
        sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
        sp.region_3d.view_location=(-.47,0,1.16)
        sp.region_3d.view_distance=4.66
        sp.overlay.show_overlays=False
        sp.shading.color_type='MATERIAL'
        sp.shading.show_cavity=True
        sp.shading.cavity_type='WORLD'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'kitsune.blend'))
print(len(points),'vertices',len(mesh.loop_triangles),'triangles')
