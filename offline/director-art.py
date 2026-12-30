"""Orphéon • The carillon at the head of the valley.
Authored in metres, +Y up, +Z towards the approach. Independent tracks have
their own local time. Their names map to the master's envelope in the game.
"""
asset('director')

def key(t,z=0,x=0,y=0,d=Z,s=U):
    return t,d,(x,y,z),s

def panel(p,name,outline,z,d,m,b=0):
    n=len(outline)
    vs=[(x,y,h) for h in (z,z-d) for x,y in outline]
    fs=[tuple(range(n)),tuple(reversed(range(n,n*2)))]
    for i in range(n):
        j=(i+1)%n
        fs.append((i,n+i,n+j,j))
    mesh(name,vs,fs,m,p,b)

def box(p,x,y,z,w,h,d,m,name='Gallery'):
    panel(p,name,[(x-w,y-h),(x+w,y-h),(x+w,y+h),(x-w,y+h)],z,d,m)

def tube(p,name,path,r,m,n=6,ends=True):
    points=list(map(Vector,path))
    vs=[];fs=[]
    normal=Vector((0,0,1))
    for k,c in enumerate(points):
        tangent=(points[min(k+1,len(points)-1)]-points[max(0,k-1)]).normalized()
        if abs(normal.dot(tangent))>.97:normal=Vector((1,0,0))
        v=tangent.cross(normal).normalized()
        normal=v.cross(tangent)
        radius=r[k] if isinstance(r,list) else r
        for i in range(n):
            angle=tau*i/n
            vs.append(c+radius*(normal*cos(angle)+v*sin(angle)))
            if k:
                a=(k-1)*n+i;b=(k-1)*n+(i+1)%n
                fs.append((a,b,b+n,a+n))
    if ends:fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    mesh(name,vs,fs,m,p)

def disc(p,x,y,z,r,d,m,n=14):
    tube(p,'Bearing',[(x,y,z-d),(x,y,z)],r,m,n)

def arch(p,x,y,z,r,a,b,m,w,n=20):
    tube(p,'Rolled section',[(x+r*cos(a+(b-a)*i/n),y+r*sin(a+(b-a)*i/n),z) for i in range(n+1)],w,m,5)

def gear(p,x,y,z,r,k=10):
    disc(p,x,y,z,r,.2,3)
    disc(p,x,y,z+.06,r*.84,.08,1)
    disc(p,x,y,z+.09,r*.66,.04,0)
    disc(p,x,y,z+.15,r*.31,.07,6,8)
    for i in range(k):
        a=tau*i/k
        panel(p,'Stud • ratchet',[(x+r*f*cos(a+t/k),y+r*f*sin(a+t/k)) for t,f in ((-1.6,.9),(-1.35,1.12),(1.35,1.12),(1.6,.9))],z+.02,.14,6)

base=pivot('01 • Orphéon · Sleeping foundations','rest',Z,[])
# Two inhabited piers and their service decks continue down to the valley.
for x,w,h in [(-4,1.27,3.8),(6,1.34,3.12)]:
    panel(base,'Lower belfry',[(x-w,-15),(x+w,-15),(x+w,1.2),(x+w*.78,h),(x-w*.78,h),(x-w,1.2)],.84,2.1,0,.065)
    for s in (-1,1):
        for j in range(3):
            a=x+s*(w-.2*j)
            top=h-.65*j
            box(base,a,(top-15)/2,1.06,.061,(top+15)/2,.39,1 if j==0 else 6,'Bronze fillet')
        for z in (-.6,.97):
            tube(base,'Steam main',[(x+s*(w-.43),-9,z),(x+s*(w-.43),1.52,z),(x+s*.43,2.26,z)],.115,1)
        for j in range(8):
            box(base,x+s*.38,.87-j*.67,1,.16,.07,.17,2 if j in (0,2,5,7) else 6,'Service window')
    for j in [0,-2.16,-5.27]:
        box(base,x,j,1.4,w+.1,.102,2.8,6,'Maintenance deck')
        box(base,x,j-.12,1.36,w+.04,.026,2.7,1,'Copper binding')
        for v in range(-4,5):box(base,x+v*.31,j+.19,1.4,.022,.1,.047,1,'Stud • balustrade')
        box(base,x,j+.3,1.4,w+.1,.014,.049,1,'Rail')
    for k in range(3):
        box(base,x,h+.13*k,.99,w-.18*k,.066,2.12,[1,3,6][k],'Coffering')
# The upper arm articulates on the *front* of the load-bearing truss.
# The crossing below uses permanent arched tie members also visible from inside.
for z in (-1.18,.52):
    panel(base,'Catenary • carriage',[(-3.35,.8),(-2.75,.8),(-2.61,2.66),(-1.65,3.12),(1.6,3.36),(3.8,3.09),(4.65,2.77),(4.8,1.2),(5.4,1.2),(5.4,3.6),(-3.35,3.6)],z,.3,0,.035)
    tube(base,'Crescent • guide',[(-3.3,1.38,z+.04),(-2.68,2.7,z+.04),(-1.65,3.2,z+.04),(1.6,3.42,z+.04),(3.8,3.16,z+.04),(4.69,2.82,z+.04),(5.37,1.11,z+.04)],.067,1)
    box(base,1.23,3.6,z+.02,4.35,.06,.36,6)
    box(base,1.23,3.53,z+.04,4.35,.028,.04,2)
for i in range(11):
    x=i*.75-2.1
    box(base,x,3.46,.54,.145,.12,2.06,1 if i%2 else 6,'Crossmember')
    box(base,x,3.33,.36,.065,.016,1.74,2,'Inspection strip')
    if i<10:tube(base,'Cross brace',[(x,3.43,.31),(x+.75,3.43,-1.34)],.054,6,4)
# Raised underside fittings run across the path at the last contact.
for i in range(-2,5):
    x=i*.82
    tube(base,'Soffit • relay plate',[(x,3.33,-.44),(x,3.24,-.44)],.31,0,8)
    tube(base,'Soffit • braided joint',[(x,3.24,-.44),(x,3.19,-.44)],.24,1,8)
    tube(base,'Soffit • inspection light',[(x,3.19,-.44),(x,3.18,-.44)],.15,2,8)
for x in [-4,6]:
    s=-1 if x<0 else 1
    for j in range(3):
        path=[(x+s*(1.41+j*.3),-10,-.51),(x+s*(1.41+j*.3),-2,-.51),(x+s*(1.41+j*.3),1.4+j*.48,-.51),(x+s*(1.21+j*.3),1.76+j*.48,-.51),(x+s*.74,1.88+j*.48,-.51)]
        tube(base,'Copper main • sweep',path,.115,1,8)
        for floor in (-6.35,-3.3,-1):
            box(base,x+s*1.52,floor,-.27,.64,.12,.58,6,'Conduit clamp')
gear(base,6,2.15,1.22,.91)
box(base,7.16,2.19,-.15,.59,.79,.53,0,"Stepped parapet")
for i in range(3):
    x=6.6+i*.43
    tube(base,'Right rank',[(x,1.5,-.4),(x,3.48,-.4),(x,4.2+i*.45,-.4)], [.19,.14,.035],1,7)
# Axis of the bellows and suspension tower for the left shoulder.
cx=-4
panel(base,'Trapezoid • mantle',[(-6.48,4.47),(-5,4.88),(-3.14,4.66),(-1.53,4.21),(-2.88,2.57),(-4,.91),(-5.4,1.63)],.56,1.63,3,.04)
for side in [-1,1]:
    def rel(coords):return [(cx+side*u,v) for u,v in coords]
    panel(base,'Shoulder • wingwall',rel([(1.46,2.63),(2.32,3.13),(2.66,4.34),(1.8,4.93),(.8,4.29)]),1.27,2.25,0,.045)
    for i in range(4):
        panel(base,'Stepped parapet',rel([(1.04+.28*i,4.14),(1.27+.28*i,4.08),(1.95+.24*i,4.99-.14*i),(1.6+.24*i,4.99-.14*i)]),1.36,.63,1 if i in (0,3) else 6)
    for j in range(2):
        x=cx+side*(1.01+j*.23)
        box(base,x,1.33,-.36,.1,2.43-j*.46,.46,6,'Loading jack')
        box(base,x,1.2,-.33,.047,1.86,.05,2,'Oil slot')
    gear(base,cx+side*2.08,3.85,1.35,.62)
# Fluted sternum opens in two speeds across a breathing cavity.
lung=pivot('Low register • diaphragm','bass',(-4,2.32,1.19),[key(0),key(1,d=(0,.06,.16),s=(1.03,1.12,1.04))],base)
disc(lung,-4,2.32,1.3,1.11,.48,3,22)
for j in range(7):
    y=2.32+(j-3)*.255
    box(lung,-4,y,1.42,.97-abs(j-3)*.105,.074,.2,1,'Accordion reed')
    box(lung,-4,y,1.435,.85-abs(j-3)*.11,.026,.02,2,'Reed throat')
for side in [-1,1]:
    for j in range(3):
        wing=pivot('03 • Breastplate · row '+str(j),'chest',(-4,2.2,1.6),[key(0),key(.1*j+.03),key(.84+.08*j,side*.08,d=(side*(.95-.17*j),.18*j,0))],base)
        panel(wing,'Shield • louvre',[(-4+side*x,y-.53*j) for x,y in ((.05,3.59),(1.33-.13*j,3.78),(.88-.13*j,3.01),(.05,2.68))],1.81+j*.095,.079,[6,1,6][j],.019)
        tube(wing,'Reeded edge',[(-4+side*.08,2.73-.53*j,1.82+j*.095),(-4+side*(.87-.13*j),3.05-.53*j,1.82+j*.095)],.038,1,5)

# Cast mask, a mechanical eye slit and split cheekplates. The pitch changes
# first, followed by eye direction and the short nod on the ictus.
tube(base,'Universal neck bearing',[(-4,3.54,.6),(-4,4.14,.6),(-4,4.64,.6)],[.49,.62,.44],1,12)
neck=pivot('02 • Neck · emergence','head',(-4,4.24,.81),[key(0,x=.48),key(.2,x=.43),key(.78,x=-.05,d=(0,.08,0)),key(1,x=.025)],base)
neck=pivot('06 • Neck · answer brass','call',(-4,5.17,1.19),[key(0),key(.4,y=-.26),key(1,y=-.19)],neck)
look=pivot('Eye line • soloist','gaze',(-4,5.17,1.19),[key(0,y=-.17),key(.5,y=.07),key(1,y=.32)],neck)
head=pivot('05 • Downbeat · chin','conduct',(-4,4.9,1.12),[key(0),key(.54,x=-.09),key(.8,x=.17),key(.93,x=-.02),key(1)],look)
outline=[(-.36,3.94),(-.83,4.5),(-1.04,5.12),(-.88,5.9),(-.56,6.25),(.56,6.25),(.88,5.9),(1.04,5.12),(.83,4.5),(.36,3.94)]
panel(head,'Cast mask',[(cx+x,y) for x,y in outline],1.68,1.35,0,.086)
for side in [-1,1]:
    def rel(coords):return [(cx+side*u,v) for u,v in coords]
    panel(head,'Hollow • visor',rel([(0,5.62),(.96,5.82),(.85,5.01),(.14,4.89),(0,5.09)]),1.81,.17,3,.037)
    panel(head,'Cheek • lamella',rel([(.11,4.93),(.8,5.09),(.59,4.58),(.3,4.33)]),1.94,.26,7,.035)
    panel(head,'Chin • wing',rel([(.3,4.32),(.59,4.53),(.47,4.16),(.12,3.88),(.08,4.19)]),1.82,.21,1,.022)
    panel(head,'Arcade • brow',rel([(0,5.37),(.92,5.68),(.84,6.08),(.44,6.38),(0,6.49)]),1.91,.54,6,.038)
    panel(head,'Visor • rim',rel([(.02,5.34),(1.01,5.74),(.94,5.49),(.13,5.2)]),1.99,.18,1,.015)
    panel(head,'Slit • amber',rel([(.12,5.1),(.74,5.35),(.57,5.1),(.18,4.995)]),1.85,.049,2)
    if side==-1:lid=pivot('02 • Shutter · eye','head',(-4,5.05,1.87),[key(0),key(.47),key(1,d=(0,.23,0))],head)
    panel(lid,'Shutter',rel([(.08,5.04),(.8,5.28),(.81,5.51),(.06,5.24)]),1.9,.035,3)
    for i in range(3):
        x=.26+i*.18
        panel(head,'Fluting',rel([(x,5.54+x*.35),(x+.07,5.58+x*.35),(x+.035,6.54-x*.58)]),1.955,.058,1)
    for i in range(2):
        x=.74+i*.14
        panel(head,'Temple • vane',rel([(x,4.48+.12*i),(x+.24,4.87),(x+.35,6.38+.22*i),(x+.07,6.1)]),1.68-i*.17,.49,[1,6][i])
    disc(head,-4+side*.96,5.18,1.56,.231,.71,1,10)
    disc(head,-4+side*.96,5.18,1.59,.131,.05,3,8)
panel(head,'Keystone • ridge',[(-4.18,5.54),(-4,6.8),(-3.82,5.54),(-3.84,4.78),(-4,4.63),(-4.16,4.78)],2.12,.28,1,.029)
for j in range(3):
    box(head,-4,4.49-.094*j,1.93,.245-j*.026,.026,.29,6,'Voice • grille')

# The quarter chimes deploy from a spoke wheel behind the mask.
hub=(-4,5.13,-.45)
disc(base,-4,5.13,-.18,.81,.72,1)
load=pivot('04 • Counterweight · recoil','prepare',(-4,2.44,-1.23),
    [key(0),key(.62,d=(0,.88,0)),key(1,d=(0,.69,0))],base)
for sign in [-1,1]:
    # The ledge behind the arm supports a guided equalising weight.
    x=-4+sign*1.14
    tube(base,'Counterweight • guide',[(x,2.01,-1.23),(x,4.03,-1.23)],.056,6)
    box(base,x,4.02,-.81,.16,.12,.58,1,'Counterweight • clevis')
    box(base,x,2.04,-.81,.16,.12,.58,1,'Counterweight • stop')
    tube(load,'Counterweight • block',[(x,2.21,-1.23),(x,2.67,-1.23)],.19,1,8)
    tube(load,'Counterweight • girdle',[(x,2.4,-1.23),(x,2.48,-1.23)],.21,6,8)
for s in [-1,1]:
    mount=pivot('08 • Carillon • hinged comb','fan',hub,[key(0,-s*.01,y=s*.82,s=(.86,.8,1)),key(.22,-s*.005,y=s*.67,s=(.89,.83,1)),key(.88,s*.021,y=s*.03),key(1)],base)
    for j in range(3):
        arch(mount,-4,5.13,-.41+j*.086,1.67+j*.24,pi/2+s*.015,pi/2+s*1.41,[6,1,1][j],[.11,.073,.031][j],14)
    for j in range(12):
        a=.067+j*.112
        pt=lambda u,r,z:(-4+s*r*sin(a+u),5.13+r*cos(a+u),z)
        panel(mount,'Escapement • tooth',[pt(u,r,0)[:2] for u,r in [(-.036,1.93),(.036,1.93),(.033,2.14),(-.033,2.14)]],-.11,.26,6)
    for j in range(5):
        a=.16+j*.299
        pt=lambda u,r,z:(-4+s*r*sin(a+u),5.13+r*cos(a+u),z)
        h=3.12-.12*j if j%2==0 else 3.65-.15*j
        panel(mount,'Quill • hour mark',[pt(u,r,0)[:2] for u,r in [(-.08,.41),(.08,.41),(.033,h+.3),(0,h+.66),(-.033,h+.3)]],-.35,.15,6)
        tube(mount,'Stud • needle',[pt(0,1.9,-.31),pt(0,h+.26,-.31)],.037,2,4)
        a+=.138
        tube(mount,'Fan • bell stem',[pt(0,r,z) for r,z in [(.5,-.4),(1.42,-.45),(2.14,-.4),(h-.52,-.22),(h-.22,.05),(h,.28)]],[.115,.087,.13,.14,.23,.47],1,10,False)
        tube(mount,'Bell • recess',[pt(0,h-.19,.06),pt(0,h,.28)],[.19,.416],3,10,False)
        tube(mount,'Bell • lip',[pt(0,h-.04,.24),pt(0,h,.28)],[.472,.485],7,10,False)
        tube(mount,'Bell • amber',[pt(0,h-.18,.05),pt(0,h-.136,.1)],.164,2,8)
tube(base,'Carillon • central needle',[(-4,4.83,-.4),(-4,7.63,-.4),(-4,9.21,-.4)],[.16,.11,.015],1,7)

# Distinct gestures. The baton hand moves across the arch. The other
# elbow unfolds upward to call the brass. Timing offsets start at the shoulder.
for side in [-1,1]:
    leader=side==1
    x=cx+side*2.08
    y=3.85
    z=2.16
    shoulder=(x,y,z)
    a=3.5 if leader else 2.85
    b=2.75 if leader else 1.86
    elbow=(x+a*side,y,z)
    wrist=(x+(a+b)*side,y,z)
    pre=pivot('04 • Scapula · take breath','prepare',shoulder,[
        key(0),key(.44,side*.116),key(1,side*.095)],base)
    hinge=pivot('07 • Crane · take weight','spread',shoulder,
        [key(0,.14 if leader else .91),key(.22,.15 if leader else .83),
         key(.87,.037 if leader else .26),key(1,.052 if leader else .31)],pre)
    # The shoulders engage independently. The bass arm never follows the complete downbeat.
    limb=pivot('05 • Proximal · stroke','conduct',shoulder,[
        key(0),key(.4,.1*side),key(.58,.14*side),key(.8,-.086 if leader else .033),key(.92,.032*side),key(1)],hinge)
    elbow_lift=pivot('04 • Elbow · follow','prepare',elbow,[key(0),key(.25),key(.76,side*.20),key(1,side*.135)],limb)
    elbow_rise=pivot('07 • Elbow · folding lock','spread',elbow,[
        key(0,.64 if leader else -2.54),key(.32,.54 if leader else -2.31),key(.91,.18 if leader else -.7),key(1,.208 if leader else -.85)],elbow_lift)
    if leader:
        lower=pivot('05 • Elbow · ictus','conduct',elbow,[
            key(0),key(.21,.02),key(.57,.25),key(.8,-.196),key(.9167,.072),key(1)],elbow_rise)
    else:
        lower=pivot('06 • Elbow · brass','call',elbow,[
            key(0),key(.26,-.04),key(.87,-.57),key(1,-.51)],elbow_rise)
    pre_wrist=pivot('04 • Carpus · anticipation','prepare',wrist,[key(0),key(.38),key(.9,.26*side),key(1,.22*side)],lower)
    if leader:
        pre_wrist=pivot('05 • Wrist · baton','conduct',wrist,[key(0),key(.35,-.06),key(.67,.245),key(.8,-.44),key(.94,.15),key(1)],pre_wrist)
    else:
        pre_wrist=pivot('06 • Wrist · opening','call',wrist,[key(0,z=-.23),key(.37,z=-.19,y=.14),key(1,z=-.51,y=.24)],pre_wrist)
    hand=pivot('09 • Wrist · cut off','coda',wrist,[key(0),key(.55,side*.092),key(1,-side*.28)],pre_wrist)
    # The stroke cables move with the joint at both ends and bow with
    # their own control. Both anchors lie on the local Y scale pivot line.
    bow=pivot('07 • Countertension · cable','spread',shoulder,[key(0),key(1,s=(1,.34,1))],limb)
    for dz in [-.24,.24]:
        tube(bow,'Arm • tensioner',[(x+side*a*i/12,y-.81*sin(pi*i/12),z+dz) for i in range(13)],.042,1,5)
    for j,(root,length,axis) in enumerate([(shoulder,a,limb),(elbow,b,lower)]):
        X,Y,H=root
        gear(axis,X,Y,H+.39,.51 if j==0 else .44,12)
        disc(axis,X,Y,H+.57,.134,.03,2,8)
        disc(axis,X,Y,H+.12,.51-j*.064,.74,6)
        for i in [-1,1]:
            tube(axis,'Bronze ram',[(X,Y+i*.19,H),(X+side*length,Y+i*.19,H)],.092,1,8)
            tube(axis,'Hydraulic sleeve',[(X+side*length*.15,Y+i*.19,H),(X+side*length*.47,Y+i*.19,H)],.148,6,8)
        def local(dx,dy):return X+side*dx,Y+dy
        for sign in [-1,1]:
            panel(axis,'Vambrace • slotted jaw',[local(u,sign*v) for u,v in ((.33,.08),(.44,.49),(.98,.44),(length-.32,.23),(length-.49,.068),(.74,.16))],H+.315,.29,0,.023)
            panel(axis,'Vambrace • brass',[local(u,sign*v) for u,v in ((.46,.375),(.45,.456),(.93,.405),(length-.41,.204),(length-.55,.166))],H+.35,.067,1)
            for i in range(3):
                panel(axis,'Stud • coolers',[local(.65+i*.171+u,sign*v) for u,v in ((0,.307),(.086,.308),(.163,.19),(.072,.18))],H+.356,.049,6)
        tube(axis,'Conduit',[(X+side*.36,Y,H+.33),(X+side*(length-.3),Y,H+.33)],.061,2 if j else 1,6)
    # Each phalanx has two tapered sections split by a bronze knuckle.
    X,Y,H=wrist
    disc(hand,X,Y,H+.316,.33,.62,6,10)
    disc(hand,X,Y,H+.366,.23,.063,1,8)
    panel(hand,'Palm • metacarpal',[(X+side*u,Y+v) for u,v in ((.07,.19),(.41,.44),(.92,.395),(.95,-.29),(.52,-.41),(.13,-.17))],H+.28,.5,6,.037)
    for i in range(3):
        tube(hand,'Palm • tendon',[(X+side*.2,Y,H+.31),(X+side*.83,Y+.25*(i-1),H+.31)],.046,1,5)
    knuckles=pivot('09 • Metacarpals · release','coda',(X+side*.85,Y,H),
        [key(0),key(.42),key(.95,y=-side*.76),key(1,y=-side*.72)],hand)
    for i in range(5):
        thumb=i==4
        knuckle=X+side*(.4 if thumb else .85)
        ky=Y+(.33 if thumb else .309-i*.19)
        kz=H+(.21 if thumb else 0)
        origin=(knuckle,ky,kz)
        angle=(1.03 if thumb else .4-i*.265)
        if leader:
            phalanx=pivot('05 • Grip '+str(i),'conduct',origin,[key(0,z=angle*.48),key(.59,z=angle),key(.8,z=angle*.33),key(1,z=angle*.48)],hand if thumb else knuckles)
        else:
            phalanx=pivot('06 • Reach '+str(i),'call',origin,[key(0,z=-angle*.375),key(.35+i*.047,z=-angle*.43),key(1,z=-angle*1.58)],hand if thumb else knuckles)
        L=[.8,.85,.77,.57,.6][i]
        def joint(u,v):return (knuckle+side*u,ky+v,kz)
        disc(phalanx,knuckle,ky,kz+.126,.12,.246,1,7)
        tube(phalanx,'Finger • proximal',[joint(0,0),joint(.52*L,.02)],[.104,.086],7,6)
        disc(phalanx,knuckle+side*.52*L,ky+.02,kz+.091,.094,.18,1,7)
        tube(phalanx,'Finger • falx',[joint(.52*L,.02),joint(.88*L,-.02),joint(L,-.109)],[.086,.072,.036],6,6)
    if leader:
        # Ivory conductor's wand. The ferrule is locked in the palm.
        tube(hand,'Baton • counterpoise',[(X+1.14,Y-.61,H+.151),(X+.97,Y+.18,H+.151)],[.121,.073],1,8)
        tube(hand,'Baton • ivory',[(X+.97,Y+.18,H+.151),(X+.43,Y+2.32,H+.151)],[.067,.023],7,7)
        tube(hand,'Baton • tip',[(X+.43,Y+2.32,H+.151),(X+.4,Y+2.42,H+.151)],.047,2,7)
