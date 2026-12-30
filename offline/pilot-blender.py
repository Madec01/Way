"""Run from repo root: blender -b -t 2 -P offline/pilot-blender.py"""
import bpy, math, json, os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
dest=os.path.abspath('assets/pilot')
models={}
offsets={}
mats=[]
for name,hexval in [('Obsidian','18203f'),('Titanium','556689'),('Steel','8797ae'),('Carbon','080d21'),('Ion','61fffe'),('Beacon','ff465a'),('Gold','ffba64')]:
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=tuple((int(hexval[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    mats.append(mat)

def start(name,dx):
    global group,offset
    group=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    models[name]=group
    offset=dx
    offsets[name]=dx

def finish(obj,mat,bevel):
    for col in list(obj.users_collection): col.objects.unlink(obj)
    group.objects.link(obj)
    obj.data.materials.append(mats[mat])
    obj.name=group.name+' • '+mats[mat].name
    if bevel:
        mod=obj.modifiers.new('Chamfer','BEVEL')
        mod.width=bevel
        mod.segments=2
        mod.limit_method='ANGLE'

def panel(points,z,depth,mat,b=.04):
    mesh=bpy.data.meshes.new('Plate')
    n=len(points)
    pts=[(x+offset,-z+i*depth/2,y) for i in [1,-1] for x,y in points]
    faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    mesh.from_pydata(pts,[],faces)
    mesh.update()
    finish(bpy.data.objects.new('Panel',mesh),mat,b)

def box(x,y,z,w,h,d,m,b=.03):
    panel([(x-w/2,y-h/2),(x+w/2,y-h/2),(x+w/2,y+h/2),(x-w/2,y+h/2)],z,d,m,b)

def pipe(x,y,z,r,h,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=r,depth=h,location=(offset+x,-z,y))
    finish(bpy.context.object,m,.025)

start('Lock',0)
panel([(0,-1.7),(.7,-3.3),(.7,-7),(8,-7),(8,7),(.7,7),(.7,3.3),(0,1.7)],0,1.45,0,.12)
box(.15,0,.79,.2,3.42,.19,4)
for i in [-1,1]:
    def mirrored(pts):
        return [(x,y*i) for x,y in pts[::i]]
    panel(mirrored([(.32,.08),(4,.08),(3.1,2.1),(3.1,6.9),(1,6.9),(1,3.3),(.32,1.65)]),.8,.24,1)
    panel(mirrored([(.68,.35),(2.3,.35),(1.2,1.65)]),.95,.11,3)
    panel(mirrored([(.8,.5),(1.85,.5),(1.15,.84)]),1.03,.05,6,0)
    panel(mirrored([(.07,1.75),(.2,1.75),(.85,3.25),(.71,3.25)]),.77,.12,4,.015)
    for k in range(9): box(2.1,i*(3+.4*k),.96,1.42,.21,.17,3)
for j in range(3): pipe(4.5+.68*j,0,.7,.25,13.8,1+j%2)
for i in [-1,0,1]:
    box(5.5,i*4,1,4,.56,.52,1,.08)
    box(5.4,i*4,1.28,3,.1,.04,5,0)
start('Viaduct',24)
box(0,1.55,0,24,1.1,3.6,0,.15)
for i in [-1,1]:
    box(0,.15,1.75*i,24,.3,.28,2)
    box(0,1.14,1.86*i,24,.09,.1,4,0)
    for j in range(-6,6):
        x=j*2
        panel([(x,.22),(x+.22,.22),(x+1,1.06),(x+.78,1.06)],i*1.76,.18,1)
        panel([(x+1.78,.22),(x+2,.22),(x+1.22,1.06),(x+1,1.06)],i*1.76,.18,1)
        box(x+.88,1.67,i*1.81,1.74,.22,.07,6 if j%3 else 3,0)
    box(8*i,-3.1,0,1.5,9,3.4,1,.14)
    box(7.36*i,-3.1,1.76,.12,8.6,.1,5,0)
for i in range(-5,6):
    box(2*i,.74,0,.45,.53,3.52,3)
    box(2*i,.44,0,.16,.07,2.6,4,0)
start('Pylon',44)
box(0,0,0,2.6,16,2.5,0,.2)
for s in [-1,1]:
    pipe(s*1.22,0,0,.32,16,1)
    box(s*1.17,0,1.21,.12,15.8,.18,5)
for j in range(-3,4):
    box(0,j*2,1.25,1.9,1.86,.28,1,.11)
    box(0,j*2,1.4,1.45,1.46,.12,3,.08)
    for k in range(3): box(0,j*2-.38+.38*k,1.47,1.16,.11,.08,6 if k==1 else 2,0)

# Camera-local half canopy, with recessed instruments and a swept wing.
start('Canopy',60)
panel([(0,-1.22),(1.2,-1.22),(1.15,.88),(.975,.89),(.942,-.36),(.81,-.65),(.37,-.89),(.18,-.845),(0,-.872)],0,.15,3,.018)
panel([(.12,-1.15),(.55,-.825),(.81,-.71),(.967,-.42),(1.03,-.52),(.97,-.86),(.59,-1.1)],.068,.09,1,.012)
panel([(.39,-.927),(.79,-.696),(.94,-.44),(.8,-.729)],.125,.015,4,0)
panel([(.14,-1.1),(.29,-.887),(.48,-.89),(.35,-1.06)],.09,.04,0,.006)
for i in range(7):
    box(.25+i*.021,-.978+i*.009,.121,.011,.036,.014,6 if i>4 else 4,0)
panel([(.72,1.14),(.925,.58),(.979,-.16),(1.07,-.19),(1.08,1.17)],0,.1,1,.012)
panel([(.76,1.14),(.934,.59),(.976,.14),(.956,.64)],.058,.01,4,0)
start('Fin',65)
panel([(0,0),(.9,.32),(1,.57),(.69,.33),(.21,.17)],0,.18,2,.014)
panel([(0,0),(.67,.14),(.91,.34),(.21,.16)],.093,.052,0,.01)
panel([(.14,.08),(.81,.256),(.74,.204)],.13,.02,4,0)
start('Crown',85)
for s in [-1,1]:
    def plate(pts,z,d,m): panel([(x*s,y) for x,y in pts],z,d,m,.055)
    plate([(0,2.1),(2.5,1.2),(3,.4),(1.5,-1.6),(0,-2.16)],0,3,0)
    plate([(0,1.68),(2.67,1),(3.25,2.4),(2.32,-.3),(.91,-.76)],1.49,.62,2)
    plate([(.23,.82),(2.53,.61),(2.04,.22),(.64,.02)],1.83,.18,5)
    plate([(.32,-.42),(2.45,.02),(1,-1.96),(.18,-2.56)],1.48,.65,1)
    for j in range(4):box(s*(.55+j*.24),-.94+j*.1,1.83,.12,.43,.09,3,.02)
panel([(0,1.22),(.47,.1),(0,-1.52),(-.47,.1)],2,.39,6,.05)
start('Blade',100)
panel([(0,1),(2.8,1.63),(8,3.8),(6.9,.26),(4,-.54),(.16,-.69)],0,1.76,0,.09)
for i in range(5):
    u=1.36*i
    panel([(u,.72+u*.36),(u+1.6,1.41+u*.4),(u+1.14,-.24+u*.13),(u,-.6+u*.12)],.84,.44,1,.06)
    box(u+.42,-.33+u*.13,1.08,.7,.12,.1,5,0)
    panel([(u,-.6),(u+1.29,-.28),(u+1.98,-3.18+i*.43),(u+.66,-2.39+i*.32)],0,.55,2,.05)
start('Cannon',115)
box(0,0,0,1.7,1.38,1.83,0,.18)
for s in [-1,1]:
    box(s*.58,.07,.85,.58,.85,2.65,1,.11)
    box(s*.58,.07,2.2,.32,.49,.08,5,.02)
    box(s*.28,-.38,1.1,.07,.12,.42,6,0)
start('Express',123)
panel([(-1.5,-1.7),(1.5,-1.7),(1.5,.9),(.9,1.7),(-.9,1.7),(-1.5,.9)],0,10,1,.13)
box(0,.35,5,2.6,1,.4,3)
for s in [-1,1]:
    box(s*1.52,-.72,0,.07,.09,9.96,6,0)
    for j in range(7):box(s*1.51,.34,j*1.33-4,.08,.72,1.12,4,0)
    box(s*.92,-.42,5.1,.65,.16,.13,4,0)
start('Iris',140)
for i in range(12):
    a=math.pi*i/6
    def arc(r,d):return (r*math.cos(a+d),r*math.sin(a+d))
    panel([arc(8,-.25),arc(8,.25),arc(8.8,.22),arc(8.8,-.25)],0,.78,1)
    panel([arc(8,-.24),arc(8,.21),arc(8.1,.21),arc(8.1,-.24)],.44,.05,4,0)

# Physical instruments and yoke, in camera coordinates. Z points at the pilot.
def dial(x,y,z,r,d,m,n=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=1,depth=d,rotation=(math.pi/2,0,0),location=(offset+x,-z,y))
    obj=bpy.context.object
    for v in obj.data.vertices:
        v.co.x*=r*.49
        v.co.y*=r
    finish(obj,m,.0018)
def casing(x,y,z,w,h,d,m,b=.004):
    k=min(.022,w*.11,h*.16)
    a=x-w/2;c=x+w/2;u=y+h/2;l=y-h/2
    panel([(a,u-2*k),(a+k,u),(c-k,u),(c,u-2*k),(c,l+2*k),(c-k,l),(a+k,l),(a,l+2*k)],z,d,m,b)
start('Dashboard',165)
for s in [-1,1]:
    def face(pts,z,d,m,b=.004): panel([(x*s,y) for x,y in pts],z,d,m,b)
    face([(0,-.353),(.188,-.353),(.33,-.547),(.64,-.452),(.91,-.32),(1.2,-.55),(1.2,-1.45),(0,-1.45)],.16,.22,0,.014)
    face([(0,-.335),(.197,-.335),(.33,-.516),(.64,-.425),(.94,-.295),(.94,-.36),(.64,-.482),(.319,-.57),(.186,-.394),(0,-.394)],.273,.05,1)
    face([(.005,-.366),(.184,-.366),(.289,-.502),(.18,-.385),(.005,-.385)],.302,.008,3,0)
    # banks of breaker switches and upper visor
    face([(.72,-.45),(.915,-.364),(1.08,-.43),(1.08,-1.1),(.689,-1.1)],.298,.066,3)
    for i in range(5):
        x=s*(.757+i*.043)
        box(x,-.518+i*.013,.345,.033,.1,.036,1,.003)
        box(x,-.518+i*.013,.374,.024,.065,.028,0,.002)
        box(x,-.5+i*.013,.39,.02,.018,.014,6 if i%2 else 4,0)
        box(x,-.934,.356,.026,.092,.03,2,.003)
    for j in range(3):
        x=s*(.765+j*.077)
        dial(x,-.67,.35,.066,.048,1)
        dial(x,-.67,.394,.055,.064,0)
        box(x,-.635,.432,.007,.029,.012,6,0)
        for k in range(3):box(x,-.802-k*.034,.356,.05,.021,.025,1 if k!=1 else 4,.002)
    face([(.57,1.08),(.76,.876),(.93,.374),(1.025,.18),(1.1,1.12)],.08,.114,0,.01)
    face([(.71,1.05),(.805,.869),(.938,.517),(.971,.492),(.83,.938),(.735,1.07)],.165,.063,2)
    for j in range(4):
        dial(s*(.827+j*.039),.904-j*.096,.215,.018,.035,3,8)
    face([(.326,1.08),(.81,1.08),(.754,.907),(.365,.907)],.061,.071,3)
    for j in range(6):
        box(s*(.38+j*.046),.969,.114,.032,.038,.045,1,.002)
    # auxiliary instrument hoods
    x=s*.502
    casing(x,-.71,.31,.36,.443,.082,3)
    casing(x,-.71,.354,.339,.415,.038,1)
    casing(x,-.71,.391,.321,.383,.052,0)
    casing(x,-.695,.423,.301,.304,.019,3)
    for j in range(8):
        box(x-.126+j*.036,-.882,.442,.025,.037,.04,2 if j%3 else 6,.003)
    for j in [-1,1]:
        dial(x+j*.148,-.542,.424,.012,.02,2,8)
        dial(x+j*.148,-.867,.424,.012,.02,3,8)
casing(0,-.572,.322,.429,.381,.066,3)
casing(0,-.572,.381,.398,.359,.064,1)
casing(0,-.572,.414,.375,.327,.039,3)
for s in [-1,1]:
    for j in range(5):
        box(s*.21,-.47-j*.052,.427,.019,.035,.043,0,.003)
        box(s*.21,-.47-j*.052,.451,.011,.011,.008,4 if j==2 else 2,0)
start('Yoke',169)
# Two open horns and a machined central hub with illuminated thumb switches
for s in [-1,1]:
    def face(pts,z,d,m,b=.004):panel([(s*x,y) for x,y in pts],z,d,m,b)
    face([(0,.097),(.113,.068),(.231,.214),(.284,.169),(.23,-.111),(.062,-.143),(0,-.122)],0,.115,0,.012)
    face([(.059,.034),(.213,.147),(.21,.005),(.113,-.066),(.077,-.064)],.067,.049,1)
    face([(.086,.004),(.185,.085),(.177,.048),(.088,-.028)],.096,.017,3)
    face([(.189,.185),(.214,.334),(.26,.359),(.298,.292),(.291,.131),(.276,-.06),(.234,-.172),(.203,-.121),(.218,.093)],.067,.147,3,.011)
    face([(.194,.188),(.21,.302),(.255,.335),(.271,.279),(.26,.153),(.222,.102)],.148,.033,1)
    dial(s*.233,.225,.179,.063,.046,0)
    dial(s*.233,.225,.21,.048,.03,5 if s>0 else 6)
    for j in range(5):
        box(s*(.252-j*.004),.091-j*.049,.145,.06,.021,.018,0,.003)
    box(s*.147,.133,.109,.041,.045,.04,3,.004)
    box(s*.147,.139,.135,.029,.016,.02,4,0)
    box(s*.247,.351,.059,.046,.026,.08,6,.003)
dial(0,0,.075,.191,.132,3,12)
dial(0,0,.147,.162,.061,1,12)
dial(0,0,.19,.134,.043,0,12)
panel([(-.046,.029),(0,.084),(.046,.029),(0,.054)],.223,.01,4,0)
panel([(-.033,.001),(0,.038),(.033,.001),(0,.014)],.223,.01,2,0)

bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=dest+'/Boss1.blend',compress=True)

# A second export shares the silhouette but drops bevel loops for Lite.
for quality in ['structures','structures-lite']:
    if quality.endswith('lite'):
        for obj in bpy.context.scene.objects:
            for mod in obj.modifiers: mod.show_viewport=False
        bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    output={}
    for name,collection in models.items():
        dx=offsets[name]
        verts=[]; indices=[]; colors=[]
        for ob in collection.objects:
            obj=ob.evaluated_get(deps)
            mesh=obj.to_mesh()
            mesh.calc_loop_triangles()
            base=len(verts)//3
            for v in mesh.vertices:
                p=obj.matrix_world@v.co
                verts.extend(round(x,4) for x in (p.x-dx,p.z,-p.y))
            for tri in mesh.loop_triangles:
                indices.extend(base+j for j in tri.vertices)
                colors.append(mats.index(ob.data.materials[0]))
            obj.to_mesh_clear()
        output[name]=[verts,indices,colors]
    with open(dest+'/'+quality+'.json','w') as f: json.dump(output,f,separators=(',',':'))
