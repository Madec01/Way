exec((root/'offline/iris83-forms.py').read_text())
def body(j,m,rings,n=9):
    profile('Carapace',j,m,[[Vector((x,y+r*cos(h*tau/n),z+w*sin(h*tau/n))) for h in range(n)]
        for x,y,z,r,w in rings],True)
def sail(j,m,pts,widths,spine,thickness=.24):
    rows=[]
    for i,(p,w) in enumerate(zip(pts,widths)):
        d=pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]
        u=Vector((d.y,-d.x,0)).normalized()*w
        z=Vector((0,0,w*thickness))
        rows.append([p+u,p+z,p-u,p-z])
    profile('Voile',j,m,rows,True)
    wire(j,spine,[r[1] for r in rows],.023,'Crête')
    wire(j,spine,[r[3] for r in rows],.015)
def strand(j,m,start,end,arch,w,spine):
    pts=[Vector(start).lerp(Vector(end),t)+Vector(arch)*sin(pi*t) for t in (0,.23,.54,.79,1)]
    sail(j,m,pts,[.018,w*.76,w,w*.6,.005],spine)
asset('amethyst')
keel=joint('Élan','lift',r=(0,-.08,.46),start=(0,.08,-.46))
thorax=joint('Poitrine','bass',keel,s=(.935,1.24,1.15))
neck=joint('Encolure','bend',thorax,(.52,0,0),r=(0,-.17,.42),start=(0,.17,-.42))
head=joint('Dard','pullA',neck,(1.27,0,0),(.18,.02,0),(0,0,-.14))
tether=joint('Tether A','kick',head,(2.16,.11,0),(-.11,0,0))
body(thorax,1,[(-.95,0,0,.14,.12),(-.45,0,0,.42,.49),(.4,0,0,.49,.5),(1,.05,0,.25,.23)])
body(head,2,[(.59,.07,0,.27,.25),(1.2,.09,0,.38,.4),(1.63,.18,0,.23,.27),(2.14,.11,0,.014,.025)])
for q in [-1,1]:
    # Fluted cheeks and carmine pearl at the seam.
    strand(head,5,(.72,-.03,.22*q),(1.88,.18,.12*q),(.07,-.09,.21*q),.083,8)
    body(head,8,[(1.18,.16,.36*q,.01,.01),(1.38,.16,.36*q,.084,.085),(1.51,.19,.3*q,.03,.03)],6)
    strand(tether,7,(1.29,.21,.27*q),(2.16,.11,0),(.04,.04,.13*q),.078,9)
    strand(head,2,(1.58,.27,.16*q),(.24,.91,.39*q),(.17,.13,.08*q),.148,4)
    for i in range(5):
        x=1.37-i*.32
        strand(neck if i<2 else thorax,3,(x,.28,.18*q),(x-.49,.69+.13*cos(i),.29*q),(0,.1,0),.105,9)
    for sign in [-1,1]:
        shoulder=joint('Omoplate','rise' if sign==1 else 'fall',thorax,(.51,0,.2*q),
            r=(q*sign*.31,0,0),start=(q*sign*1.35,0,sign*.91))
        wrist=joint('Poignet','glide' if sign==1 else 'counter',shoulder,(.04,.71*sign,.44*q),
                    r=(.27,0,-.17),start=(-.27,0,.17))
        for i in range(5):
            arm=joint('Rayon','fold'+str(i),wrist,(.29,.23*sign,.28*q),
                r=(0,.115*i*q,sign*i*.095),start=(0,0,-sign*.11*i))
            strand(arm,[3,2,1,2,3][i],(.56-i*.14,0,.26*q),
                   (-.29-.53*i,sign*(2.38-.12*i),q*(.42+.13*i)),
                   (.36-.04*i,sign*.19,.14*q),.31-.023*i,9 if i==0 else 4 if i==4 else 3)
        # A crescent of scalloped skin beneath the dorsal rays.
        strand(wrist,2,(.46,.04*sign,.28*q),(-1.92,.17*sign,.57*q),(-.11,sign*1.04,.57*q),.41,7)
sp=thorax
for i in range(6):
    x=-.49-i*.426
    sp=joint('Rachis','back'+str(i),sp,(x,0,0),r=(0,.12,.32),start=(0,-.12,-.32))
    w=.35-.044*i
    body(sp,1 if i%2 else 2,[(x-.53,0,0,w*.51,w*.51),(x-.22,0,0,w,w),(x+.11,0,0,w*.76,w*.76)],7)
    for k in [-1,1]:
        strand(sp,3,(x,0,w*k*.71),(x-.59,w*1.2,w*k),(.05,w*.43,0),w*.48,9)
for i in range(-2,3):
    tail=joint('Banderole','lash'+str(i+2),sp,(-2.94,0,0),
            r=(0,.26,.81),start=(0,-.26,-.81))
    strand(tail,3 if i%2 else 4,(-2.94,0,0),(-4.84+.23*abs(i),.33*i,.48*i),(-.47,.16,.08),.065,9)

asset('aureole')
keel=joint('Volute','lift',r=(0,.11,.44),start=(0,-.11,-.44))
heart=joint('Cœur','kick',keel,s=(.8,.84,.83),d=(-.15,0,0))
body(heart,6,[(-.88,0,0,.035,.035),(-.48,0,0,.68,.59),(.07,0,0,.79,.78),(.66,0,0,.51,.51),(1,.04,0,.024,.021)])
mantle=joint('Manteau','bass',keel,s=(1.06,1.09,1.08))
neck=joint('Nuque','bend',mantle,(.44,0,0),r=(0,-.21,.56),start=(0,.21,-.56))
tether=joint('Tether B','pullB',neck,(1.54,.21,0),(.24,.09,0))
body(neck,7,[(.3,0,0,.37,.45),(.7,.19,0,.49,.48),(1.06,.27,0,.24,.31),(1.31,.24,0,.09,.1)])
strand(tether,5,(.91,.28,0),(1.54,.21,0),(.07,.1,0),.11,8)
for i in range(12):
    a=tau*i/12
    c,s=cos(a),sin(a)
    def crown(x,r):
        return Vector((x,r*c,r*s))
    hub=joint('Ombrelle','flare'+str(i%3),mantle,crown(.41,.44),r=(0,s*.71,-c*.71),start=(0,-s*.55,c*.55))
    strand(hub,[7,6,5][i%3],crown(.6,.44),crown(-1.28+.17*cos(3*a),1.26),
        crown(.02,.43),.27,8 if i%4==0 else 5)
    wire(hub,5,[Vector((-.38,1.12*cos(a+t),1.12*sin(a+t))) for t in (-.22,0,.22)],.064,'Diadème')
    if i%2==0:
        plume=joint('Feston','silk'+str(i//2),hub,crown(-.37,1.12),
                r=(0,.54*s,-.54*c),start=(0,-.52*s,.52*c))
        strand(plume,7,crown(-.37,1.12),crown(-3.16,.41),crown(.1,.42),.095,5)
for sign in [-1,1]:
    for q in [-1,1]:
        shoulder=joint('Aile','rise' if sign==1 else 'fall',mantle,(.04,.36*sign,.21*q),
            r=(q*sign*.18,0,-sign*.17),start=(q*sign*.9,0,sign*1.12))
        wrist=joint('Plume','glide' if sign==1 else 'counter',shoulder,(.31,.79*sign,.31*q),
            r=(.25,0,.28),start=(-.25,0,-.28))
        for i in range(4):
            flap=joint('Dentelle','fold'+str(i),wrist,(.2,.41*sign,.27*q),
                r=(0,.15*q,sign*i*.14))
            strand(flap,[6,7,4,5][i],(.28,.28*sign,.32*q),
                (.91-i*.53,sign*(2.08+.51*sin(i+q*.5)),(.35+.16*i)*q),
                (.38,sign*.15,.22*q),.23,8 if i==0 else 6)
