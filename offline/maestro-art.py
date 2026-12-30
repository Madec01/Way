"""District IV • the Shinkansen conductor. Coordinates in the city's upright rest frame."""

def conductor():
    from mathutils import Vector
    from math import tau,pi,sin,cos
    asset('maestro')
    zero=(0,0,0)
    one=(1,1,1)
    def pose(p,r=zero,t=zero,s=one):
        return p,t,r,s
    tower=pivot('Central relay','wake',(0,-7,0),[])
    tower=pivot('Sky elevator','lift',zero,[pose(0),pose(1,t=(0,5.2,0))],tower)
    chest=pivot('Bellows','bass',(0,-1.34,0),[pose(0),pose(1,t=(0,.064,0),s=(1.017,1.017,1.017))],tower)
    neck=pivot('Visor • wake','wake',(0,.92,0),[pose(0,(.59,0,0)),pose(.68,(-.08,0,0)),pose(1)],chest)
    head=pivot('Visor • downbeat','conduct',(0,.92,0),[
        pose(0),pose(.28,(0,.15,.045)),pose(.61,(-.17,-.16,-.02)),
        pose(.8,(.237,-.13,-.057)),pose(1)],neck)
    def slab(label,xy,z,d,m,rig,b=.0):
        n=len(xy)
        v=[(x,y,z-a) for a in (0,d) for x,y in xy]
        f=[tuple(range(n)),tuple(reversed(range(n,n*2)))]
        f.extend((i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n))
        return mesh(label,v,f,m,rig,b)
    def plate(label,pts,z,d,m,rig,b=0):
        return slab(label,[(side*x,y) for x,y in pts],z,d,m,rig,b)
    def box(x,y,z,w,h,d,m,rig):
        slab('Band',[(x-w,y-h),(x+w,y-h),(x+w,y+h),(x-w,y+h)],z,d,m,rig)
    def hull(name,rows,m,rig):
        v=[]
        for y,w,d,z in rows:
            v.extend((w*a,y,z+d*b) for a,b in [(-.68,1),(.68,1),(1,.58),(1,-.58),(.68,-1),(-.68,-1),(-1,-.58),(-1,.58)])
        f=[tuple(range(8)),tuple(range(len(v)-1,len(v)-9,-1))]
        for i in range(len(v)-8):
            k=i+1 if i%8!=7 else i-7
            f.append((i,i+8,k+8,k))
        mesh(name,v,f,m,rig)
    def disk(label,x,y,profile,m,rig,n=16):
        v=[(x+r*cos(tau*i/n),y+r*sin(tau*i/n),z) for r,z in profile for i in range(n)]
        f=[]
        for i in range(len(v)-n):
            k=i+1 if i%n!=n-1 else i-n+1
            f.append((i,k,k+n,i+n))
        mesh(label,v,f,m,rig)
    def hinge(x,y,z,r,rig):
        disk('Bearing',x,y,[(r*.76,z-.72*r),(r,z-.52*r),(r,z+.52*r),(r*.76,z+.72*r),(0,z+.72*r)],3,rig)
        disk('Tension rim',x,y,[(.88*r,z+.63*r),(.77*r,z+.76*r),(.52*r,z+.76*r)],1,rig)
        disk('Lamp',x,y,[(.32*r,z+.77*r),(.22*r,z+.8*r),(0,z+.8*r)],5,rig,10)

    # The tower tapers into an engine block. Amber stacking floors are visible
    # through the vents from oblique approach angles.
    hull('Spine', [(-8,2.38,1.56,-.52),(-6.34,2,1.34,-.42),(-5.95,1.61,1.23,-.33),
        (-3.81,1.61,1.23,-.33),(-3.17,1.27,.94,-.21),(-2.2,1.27,.94,-.21),
        (-1.6,.81,.72,-.12),(-.49,.77,.58,-.12)],0,tower)
    for i in range(13):
        y=-3.85-i*.166
        box(0,y,.946,1.04,.053,.092,3,tower)
        box(0,y,.957,.78 if i%3==0 else .44,.016,.026,2 if i%4==0 else 6,tower)
    for y in [-7.58,-7.12,-6.66,-6.2,-3.62,-3.34,-2.61,-2.15]:
        w=1.36 if y<-6 else .91
        box(0,y,1.1 if y<-6 else .983,w,.051,.23,6,tower)
    for side in (-1,1):
        for i in range(3):
            x=.86+i*.4
            top=-1.69-.66*i
            plate('Rail pier',[(x-.13,-8),(x+.18,-8),(x+.18,top-.58),(x-.13,top)],1.2-.17*i,.68,4 if i==0 else 6,tower)
            plate('Strip',[(x,-7.89),(x+.04,-7.89),(x+.04,top-.52),(x,top-.4)],1.225-.17*i,.043,5 if i!=1 else 2,tower)
        plate('Folding plinth',[(1.45,-8),(4.2,-8),(3.3,-7.05),(1.54,-5.27)],.44,1.6,0,tower)
        for i in range(3):
            y=-6.66-.43*i
            plate('Deck',[(1.8,y+.14),(3.03+.36*i,y-.38),(3.22+.36*i,y-.58),(1.8,y-.05)],.53,.28,1,tower)
        # Upper power cables and cooling fins
        for i in range(4):
            x=1.76+.195*i
            plate('Header',[(x,-2.96),(x+.143,-2.96),(x+.143,.9-.25*i),(x,.9-.25*i)],-.66,.49,4 if i%2 else 1,tower)
    # Shoulder rail, resonant engine with central spindle and flared piping
    hull('Jacket',[(-1.72,.89,.73,0),(-1.22,1.32,.82,0),(.36,1.74,.94,0),(.72,1.47,.76,0),(.91,.59,.56,0)],0,chest)
    disk('Engine',0,-.394,[(.834,.76),(.785,1.05),(.618,1.254),(.52,1.268),(.438,1.075),(.0,1.075)],3,chest,32)
    disk('Bezel',0,-.394,[(.762,1.101),(.653,1.242),(.591,1.291),(.532,1.291)],1,chest,32)
    disk('Ion glass',0,-.394,[(.436,1.117),(.346,1.255),(.19,1.355),(.001,1.363)],5,chest,24)
    disk('Inductor',0,-.394,[(.229,1.357),(.141,1.37),(.001,1.37)],7,chest)
    for side in (-1,1):
        for i in range(3):
            y=.23-.394*i
            plate('Lamella',[(.88,y-.12),(1.6-i*.11,y+.08),(1.27-i*.11,y-.43),(.838,y-.39)],1.01,.31,4 if i==0 else 6,chest,.029)
            plate('Chevron',[(.88,y-.176),(1.41-i*.11,y+.0),(1.34-i*.11,y-.1),(.884,y-.24)],1.045,.055,2 if not i else 1,chest)
        plate('Collar',[(.04,.48),(.47,.67),(1.79,1.02),(1.31,.453),(.794,.253)],1.159,.545,7,chest,.039)
        plate('Racing stripe',[(.31,.499),(1.45,.862),(1.39,.76),(.515,.435)],1.173,.02,4,chest)

    # Kabuto helmet, one black wraparound visor, jaw vents and articulated crest.
    hull('Neck',[(.69,.448,.43,0),(1.38,.486,.447,0)],3,chest)
    hull('Helmet',[(1.02,.315,.45,.08),(1.24,.704,.742,.025),(1.85,.927,.767,0),
         (2.31,.872,.751,-.05),(2.64,.58,.574,-.09),(2.72,.22,.31,-.1)],0,head)
    slab('Visor',[(-.79,2),(.79,2),(.548,1.628),(0,1.51),(-.548,1.628)],.886,.42,3,head)
    visor=pivot('Vocoder slit','voice',(0,1.788,.88),[pose(0,s=(1,.56,1)),pose(1,s=(1,1.12,1))],head)
    slab('Unison',[(-.751,1.929),(.751,1.929),(.48,1.711),(0,1.671),(-.48,1.711)],.917,.057,5,visor)
    slab('Reticle',[(-.155,1.904),(.155,1.904),(0,1.712)],.938,.026,7,visor)
    slab('Jaw',[(-.415,1.558),(.415,1.558),(.271,1.094),(0,.998),(-.271,1.094)],.882,.28,6,head,.021)
    for i in range(3):
        box(0,1.45-i*.117,.907,.26-i*.034,.028,.045,3,head)
    for side in (-1,1):
        hinge(side*.855,1.806,.08,.374,head)
        plate('Visor rail',[(.01,2.148),(.504,2.36),(1.067,2.163),(.643,1.962),(.01,2.003)],.967,.44,4,head,.019)
        plate('Jaw vane',[(.392,1.52),(.863,1.79),(.95,1.15),(.656,.976)],.773,.63,7,head,.027)
        plate('Visor trim',[(.407,1.56),(.735,1.742),(.659,1.585),(.386,1.45)],.922,.172,1,head)
        crown=pivot('V crest','brass',(side*.222,2.343,.64),[pose(0),pose(1,(0,-.19*side,-.13*side))],head)
        plate('Swept horn',[(.09,2.123),(.308,2.48),(.87,2.53),(1.659,2.99),(1.106,2.326)],.773,.272,1,crown,.015)
        plate('Gilt cut',[(.342,2.35),(.77,2.49),(1.39,2.795),(1.022,2.4)],.789,.04,2,crown)
    slab('Mon',[(-.198,2.35),(0,2.87),(.198,2.35),(0,1.876)],1.038,.68,1,head,.023)
    slab('Beacon',[(-.081,2.37),(0,2.59),(.081,2.37),(0,2.13)],1.066,.093,8,head)

    # The bilateral gestures share one metric downbeat. Counter-rotation at
    # the wrists keeps the baton outside the helmet and the open palm readable.
    controls=[]
    for side in (-1,1):
        a,b,c=2.09,4.07,5.97
        y=.18
        def rotator(name,x,profile,parent,channel='conduct'):
            return pivot(name,channel,(side*x,y,.49),[pose(t,(rx,0,side*angle)) for t,angle,rx in profile],parent)
        wing=rotator('Unfold',a,[(0,0,0),(1,.34,0)],chest,'reveal')
        arm=rotator('Humerus',a,[(0,-.68,0),(.29,-.53,0),(.61,.07,0),(.8,-.928,0),(1,-.68,0)],wing)
        fore=rotator('Radius',b,[(0,1.10,0),(.28,.99,0),(.59,1.13,0),(.8,.716,0),(1,1.1,0)],arm)
        wrist=rotator('Carpus',c,[(0,-.23,0),(.29,-.37,0),(.615,-.86,0),(.8,-.075,0),(1,-.23,0)],fore)
        controls.append((side,[arm,fore,wrist],[a,b,c,6.65]))
        hinge(side*a,y,.49,.59,arm)
        plate('Drive',[(a+.32,.53),(b-.18,.44),(b-.18,-.086),(a+.32,-.27)],.695,.685,0,arm,.036)
        plate('Spindle',[(a+.37,.489),(b-.34,.394),(b-.34,.199),(a+.37,.288)],.755,.17,7,arm)
        plate('Servo',[(a+.37,.083),(b-.34,.087),(b-.34,-.008),(a+.37,-.16)],.769,.183,2,arm)
        hinge(side*b,y,.49,.432,fore)
        plate('Bracer',[(b+.28,.5),(b+.814,.66),(c-.31,.42),(c-.285,-.091),(b+.396,-.216)],.84,.735,4,fore,.043)
        for i in range(3):
            x=b+.48+i*.265
            plate('Shutter',[(x,.46),(x+.195,.483),(x+.3,-.067),(x+.13,-.081)],.889,.09,7 if i==0 else 6,fore)
        box(side*(c-.57),.22,.907,.09,.157,.129,5,fore)
        hinge(side*c,y,.49,.273,wrist)
        plate('Palm',[(c+.17,.507),(c+.59,.526),(c+.72,.24),(c+.65,-.13),(c+.19,-.1)],.796,.572,0,wrist,.023)
        if side==-1:
            # Tapered ivory baton rises out of the left fist
            x=c+.456
            plate('Baton',[(x-.076,.343),(x+.077,.348),(x-.17,3.126),(x-.223,3.206)],.56,.102,5,wrist)
            plate('Tip',[(x-.19,2.893),(x-.097,3.153),(x-.22,3.431),(x-.31,3.168)],.595,.117,7,wrist)
            for i in range(4):
                box(side*(c+.566),-.035+.15*i,.857,.187,.055,.434,7,wrist)
        else:
            for i in range(4):
                yy=.425-i*.147
                xx=c+.579
                reach=[.55,.61,.55,.42][i]
                ang=(1.54-i)*.134
                plate('Digit',[(xx,yy),(xx+reach,yy+ang),(xx+reach+.044,yy+ang-.099),(xx,yy-.123)],.69,.213,7,wrist)
                plate('Knuckle',[(xx+reach,yy+ang),(xx+reach+.295,yy+ang+.18-i*.055),(xx+reach+.339,yy+ang+.084-i*.055),(xx+reach,yy+ang-.111)],.7,.224,1,wrist)
        plate('Thumb',[(c+.25,.344),(c+.324,.574),(c+.645,.756),(c+.73,.608),(c+.458,.22)],.928,.18,1,wrist)

    # Mirrored Blender anatomical chains follow the same empties as the WebGL
    # skin. The basis helpers convert the arm's X-axis to Blender's bone Y-axis.
    data=bpy.data.armatures.new('Conductor')
    skeleton=bpy.data.objects.new('Baton rig',data)
    tower.users_collection[0].objects.link(skeleton)
    bpy.context.view_layer.objects.active=skeleton
    skeleton.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bindings=[]
    for side,rigs,xs in controls:
        previous=None
        for i,control in enumerate(rigs):
            bone=data.edit_bones.new(control.name)
            bone.head=(side*xs[i],.18,.49)
            bone.tail=(side*xs[i+1],.18,.49)
            bone.parent=previous
            bone.use_connect=previous is not None
            previous=bone
            bindings.append((bone.name,control,side))
    bpy.ops.object.mode_set(mode='OBJECT')
    for name,control,side in bindings:
        helper=bpy.data.objects.new('Bone axis',None)
        tower.users_collection[0].objects.link(helper)
        helper.parent=control
        helper.empty_display_size=.06
        helper.rotation_euler.z=-side*pi/2
        constraint=skeleton.pose.bones[name].constraints.new('COPY_TRANSFORMS')
        constraint.target=helper
    skeleton.select_set(False)

conductor()
