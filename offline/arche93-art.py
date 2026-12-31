"""Split caissons. Y up, positive Z toward the audience. Units are railway metres."""
exec((root/'offline/orch89-art.py').read_text().split('def hall')[0])
def curve(name,ch,keys,org=Z,parent=None):
    j=pivot(name,ch,org,[(u/24,tuple(Vector(p)-Vector(org)),r,U) for u,p,r in keys],parent)
    for f in j.animation_data.action.fcurves:
        for pt in f.keyframe_points:pt.interpolation='BEZIER'
    return j
def pol(r,a,z): return (r*cos(a),r*sin(a),z)
def bevelArc(j,m,a,b,r,R,z,Z0,n=7,name='Coque'):
    # Closed annular extrusion with receding sections of both edges.
    rows=[]
    for i in range(n+1):
        q=a+(b-a)*i/n
        rows.append([pol(h,q,w) for h,w in ((r,z),(R,z),(R,Z0),(r,Z0))])
    loft(name,rows,m,j)
def wheel(j,x,y,z,r):
    lathe('Jante',x,y,[(r,z-.12),(r,z+.08),(.81*r,z+.13),(.65*r,z+.13),(.6*r,z+.08),(.06,z+.08)],1,j,10)
    prism('Clavette',x,y,z+.155,.23,.09,.09,7,j)
def brace(j,s,m,a,b,r=.075):
    tube('Stud raidisseur',[a,b],r,m,j,5)
# Six curved metal jackets are carried by a pair of articulated return rails.
# Intact deck: each jacket lies on its side, its curved edge forming the flange
# of the outer roadway. The left bank travels over the void, the right below.
asset('diapason')
for side in [-1,1]:
    for k in range(3):
        i=k+(3 if side==1 else 0)
        code=str(i)
        home=(pi if side<0 else 0)
        end=home-pi*.5+(k-1)*pi/3
        def pose(n,a,r,depth,pitch,y=0):
            return n,(r*cos(a),y+r*sin(a),depth),(pitch,0,a)
        startZ=(1-k)*6.8
        j=curve('Voussoir '+code,'flight'+code,[
            pose(0,home,4.27,startZ,pi/2,-2.61),
            pose(3,home,4.27,startZ,pi/2,-2.61),
            pose(6,home,6.1,startZ,pi/2,-2.21),
            pose(8,home,6.28,startZ,pi/2,-2.12),
            pose(10,home-.38,8.52,startZ*1.54,pi/2+.24,-1.03),
            pose(13,home-.89,10.05,startZ*1.68,pi+.34),
            pose(16,home-1.10+(k-1)*.86,9.85,startZ*1.15,pi*1.55),
            pose(18,end+.19,8.87,startZ*.83,pi*1.81),
            pose(20,end+.045,7.53,startZ*.53,pi*1.93),
            pose(22,end,5.98,startZ*.03,tau),
            pose(23,end,5.81,0,tau),
            pose(24,end,5.9,0,tau)])
        # Housing divided into asymmetric vent bands. Sections have actual
        # edge caps so the enamelled back can be read during the flyover.
        def shell(m,a,b,r,R,z,z1,n=7,name='Console'):
            rows=[]
            for h in range(n+1):
                q=a+(b-a)*h/n
                rows.append([(x*cos(q)-5.9,x*sin(q),depth) for x,depth in ((r,z),(R,z),(R,z1),(r,z1))])
            loft(name,rows,m,j)
        q=pi/6
        shell(0,-q,q,5.38,6.5,-.87,.88)
        shell(6,-q,q,5.04,5.38,-1.04,1.05)
        for h in [-1,1]:
            shell(1,-q,q,5.12,5.3,h*1.05,h*1.17)
            shell(4 if h==-1 else 3,-q+.04,q-.04,5.53,6.26,h*.88,h*.94)
            shell(1,-q+.025,q-.025,6.28,6.44,h*.88,h*1.04)
            # Deep-blue vitreous inspection window and two distinctive teeth.
            shell(9,-.15,.15,5.48,6.36,h*.94,h*1.04,3)
            for s in [-1,1]:
                a=s*.31
                shell(7 if i==0 else 1,a-.04,a+.04,5.01,6.62,h*.95,h*1.14,2)
                shell(2,a-.087,a+.087,5.72,5.86,h*1.14,h*1.19,2)
                for e in range(3):
                    a=s*(.38+.04*e)
                    shell(6,a-.009,a+.009,5.42,6.21,h*.94,h*1.01,1,'Stud Claires-voies')
        # Compasses unfold as the bridge starts rolling; latch after docking.
        anchor=axis('Clé '+code,'lock'+code,(.2,0,1.1),move=(.58,0,.13),turn=(0,0,.27),parent=j)
        wheel(anchor,.02,0,1.17,.43)
        for s in [-1,1]:
            brace(j,s,1,(-.84,.25*s,.29),(-1.37,2.38*s,.54))
            m=axis('Tendeur '+code,'lock'+code,(.46,2.5*s,0),turn=(0,0,-.8*s),parent=j)
            prism('Mâchoire',.74,2.43*s,0,1.57,.14,.95,6,m)
            prism('Butée',1.45,2.43*s,0,.34,.28,1.06,1,m)
# The outrigger has its own independent collar, mounted below the striking
# face of the first drum. Its two cheeks open to reveal a hanging arch.
asset('tambours')
for k in range(2):
    side=1-2*k
    a=k*pi
    j=curve('Éclisse '+str(k),'shell'+str(k),[
        (0,(-5.09,-.91,0),(pi/2,0,a)),
        (5,(-5.09,-.91,0),(pi/2,0,a)),
        (8,(-5.09,-1.05,0),(pi/2,0,a)),
        (12,(-5.09+side*1.53,-3.39,0),(pi/2+.17,0,a)),
        (15,(-4.81+side*3.48,-4.97,0),(pi/2+.28,0,a)),
        (18,(side*4.77,-4.95,0),(pi*.19,0,a)),
        (21,(side*3.0,.07,0),(-.07,0,a)),
        (23,(side*2.52,0,0),(0,0,a)),
        (24,(side*2.58,0,0),(0,0,a))])
    # Half clamp mounted at local radius 2.12.
    for m,r,R,z,depth in [(0,2.03,2.61,0,.66),(1,2.13,2.35,.41,.19),(6,2.18,2.44,-.43,.2)]:
        bevelArc(j,m,-pi/2,pi/2,r,R,z-depth/2,z+depth/2,15)
    for i in range(7):
        theta=(i-3)*.417
        bevelArc(j,4,theta-.135,theta+.135,2.37,2.61,.27,.39,3)
        bevelArc(j,7,theta-.05,theta+.05,1.99,2.65,.39,.45,2)
        x,y,_=pol(2.51,theta,0)
        a=axis('Compas','clamp',(x,y,0),turn=(0,0,theta+.41),parent=j)
        rod(a,(x,y,0),(x+.82,y,.15),.12)
        prism('Stud cran',x+.82,y,.15,.25,.23,.5,6,a)
# Concertina mouth. Tubular sections with open bays between reinforced ribs.
asset('soufflerie')
for k in range(8):
    theta=k*pi/4
    j=axis('Bouche '+str(k),'bell'+str(k),(5*cos(theta),5*sin(theta),-3.98),
        turn=(-.37*sin(theta),.37*cos(theta),0))
    def port(m,p,q,points,n,name):
        rows=[[pol(r,p+(q-p)*i/n,z) for r,z in points] for i in range(n+1)]
        loft(name,rows,m,j)
    p,q=theta-.366,theta+.366
    port(1,p,q,[(5,-4),(5.15,.1),(5.43,2.16),(6.1,3.8),(7.7,4.83),(7.7,5.07),(5.9,3.99),(5.23,2.13),(4.97,0),(4.81,-4)],5,'Évasement')
    port(6,p,q,[(7.42,4.66),(7.91,4.98),(7.88,5.21),(7.46,5.1)],5,'Bourrelet')
    port(3,p+.095,q-.095,[(4.84,-3.69),(4.94,-1.61),(4.85,-1.61),(4.75,-3.69)],4,'Soupape')
    for s in [-1,1]:
        a=theta+.287*s
        tube('Stud Chants',[pol(r,a,z) for r,z in [(4.76,-4),(4.91,.1),(5.17,2.16),(5.84,4.02),(7.63,5.17)]],.074,7,j,5)
        for r,z in [(5.18,2.27),(7.42,5.1)]:
            bevelArc(j,2,a-.036,a+.036,r-.11,r+.14,z-.05,z+.05,2)
# Cable fans rise from fixed corbels, outside the two drum actions.
asset('lyre')
g=pivot('Traverse','rest',Z,[])
for side in [-1,1]:
    x=side*10.8
    stack('Pile',x,0,[(-21,1.23,2.65,.52),(-4,.85,1.21,.36),(4,.55,.72,.24),(10,.38,.53,.2)],0,g)
    for y in [-3.6,4.3,9.73]:
        prism('Collet',x,y,0,1.92,.47,1.87,1,g)
    rod(g,(x,-3.18,0),(side*1.23,-3.18,0),.32,6)
    for i in range(5):
        h=8.14-.89*i
        j=axis('Corde '+str(i),'tie'+str(i),(x,h,0),move=(0,.51,0),parent=g)
        for sign in [-1,1]:
            p=(x,h,0);q=(side*(3.92+.84*i),-3.21,sign*(10.44-1.58*i))
            rod(j,p,q,.062,1)
            brace(j,side,7,Vector(p).lerp(Vector(q),.79),q,.113)
            prism('Ancrage',*q,.72,.47,.51,6,j)
# Furnace knights. Only joint attachment positions and contact depth are
# inherited from the V91 orchestra, to preserve exact strike geometry.
def knight(name,x,y):
    main=name=='porter'
    red=name=='runner'
    paint=4 if red else 6
    asset(name)
    g=pivot('Tablier','rest',Z,[])
    stack('Haut fourneau',x,-.4,[(-24,2.1,2,.56),(-6,1.8,1.6,.68),(y-3.1,2.78,1.97,.91),(y-2.8,2.29,1.81,.68)],0,g)
    base=axis('Sellette','rest',(x,y-3,0),parent=g)
    spine=axis('Cuirasse','bow',(x,y-3,0),turn=(.13,0,0),parent=base)
    stack('Plastron',x,-.65,[(y-3,1.75,1.26,.62),(y-1,1.38,1.21,.33),(y+1.5,2.52,1.36,.74),(y+2.6,2.36,1.46,.63),(y+3.03,1.08,.87,.38)],paint,spine)
    for s in (-1,1):
        for i in range(5):
            w=1.6+.23*i;h=y-1+i*.7
            cutout('Côte',[(x,h-.4),(x+s*w,h+.46),(x+s*w,h+.94),(x,h-.26)],.94,.39,1 if i%2 else 3,spine)
        tube('Évacuation',[(x+s*1,-22,1.46),(x+s*1,y-4.12,1.46),(x+s*2,y-2.9,-1),(x+s*2,y+5,-1.7)],.32,1,g,8)
        for k in range(5):
            rod(g,(x+s*2,y+4.92-k*.31,-1.7),(x+s*2,y+5.1-k*.31,-1.7),.38,6)
    neck=axis('Cervicale','bow',(x,y+2.56,0),turn=(.21,0,0),parent=spine)
    head=axis('Vigie','bow',(x,y+3.98,0),turn=(.04,-.34 if red else .34,0),parent=neck)
    stack('Masque',x,-.32,[(y+2.64,.42,.71,.24),(y+3.48,1.17,1.21,.49),(y+4.78,1.62,1.25,.78),(y+5.5,.87,.73,.34)],0,head)
    for s in [-1,1]:
        X=x+s*.66
        disc(head,X,y+4.12,.99,.69,1)
        disc(head,X,y+4.12,1.24,.57,3)
        disc(head,X,y+4.12,1.41,.4,5 if red else 2)
        cutout('Visière',[(x,y+4.28),(x+1.72*s,y+4.86),(x+1.68*s,y+5.4),(x,y+4.95)],1.49,.42,paint,head)
        cutout('Cornet',[(X,y+4.68),(x+1.34*s,y+4.42),(x+2.06*s,y+(7.71 if red else 6.05)),(X,y+5.22)],-.18,.89,1,head)
        rod(head,(x+.53*s,y+3.4,.99),(x+1.29*s,y+3.4,-.14),.21,6)
    for i in range(-2,3):
        prism('Fente',x+.19*i,y+3.15,1.04,.119,.75,.22,1,head)
    for i in (0,1):
        k=str(i);s=(-1 if red else 1)*(1-2*i)
        over=main and i==0
        A=(x+s*2.43,y+2.67,0)
        B=(2,4.43,0) if over else (x+s*4.85,y+1.74,1.1)
        C=(4.8,3.35,-2.36) if over else (x+s*4.47,y+.54,2.85)
        D=(3.47,2.17,-10.07) if over else (x+s*2.41,y-.73,5.16)
        carriage=axis('Ressort','dent'+k,A,move=(0,-.24,0),parent=g)
        arm=axis('Biceps','wind'+k,A,turn=(0,0,s*.105),parent=carriage)
        elbow=axis('Avant-bras','arm'+k,B,turn=(.31 if over else -.31,0,0),parent=arm)
        wrist=axis('Masse','wrist'+k,C,turn=(.61 if over else -.61,0,0),parent=elbow)
        for joint,a,b,r in [(arm,A,B,.61),(elbow,B,C,.44),(wrist,C,D,.17)]:
            p,q=Vector(a),Vector(b)
            rod(joint,p,q,r,1 if joint==wrist else paint,8)
            for u in [.12,.24,.63,.74]:
                tube('Stud Manche',[p.lerp(q,u),p.lerp(q,u+.065)],r*1.21,1,joint,8)
            for side in (-1,1):
                e=Vector((0,.63*r,side*1.12*r))
                tube('Stud Piston',[p+e,p.lerp(q,.84)+e],.22*r,7,joint,7)
            disc(joint,*a,r+.34,0)
            disc(joint,a[0],a[1],a[2]+r*.64,r+.06,1)
            disc(joint,a[0],a[1],a[2]+r*.94,r*.62,2)
        if over:
            for j in range(8):
                pt=Vector(A).lerp(Vector(B),.12+j*.104)
                prism('Plaque',pt.x,pt.y-.59,pt.z,.64,.26,1.14,0,arm)
                prism('Lanterne',pt.x,pt.y-.734,pt.z,.42,.06,.71,2,arm)
        u,v,w=D;h=v-.485
        lip=[(.036,w-.44),(.38,w-.28),(.485,w),(.38,w+.28),(.036,w+.44)]
        for n in range(4):lathe('Feutre',u,v,lip[n:n+2],7 if not red else 2,wrist,12)
        skin=axis('Peau','dent'+k,(u,h,w),move=(0,-.24,0),parent=g)
        rod(skin,(u,h-.35,w),(u,h,w),1.71,7,16)
        rod(skin,(u,h-.29,w),(u,h-.2,w),1.81,2,16)
        piston=axis('Rappel','dent'+k,(u,h-3,w),move=(0,.63,0),parent=g)
        rod(piston,(u,h-6.64,w),(u,h-3.13,w),.81,6)
        rod(piston,(u,h-5.67,w),(u,h-4.62,w),1.22,4)
        rod(g,(x,-12,0),(u,h-5.8,w),.75,0)
        rod(g,(u,-22,w),(u,h-5.75,w),1.16,0)
        rod(g,(u,h-3.4,w),(u,h-.38,w),1.09,3,12)
        for j in range(10):
            a=tau*j/10
            def loc(r,z):return (u+r*cos(a),h+z,w+r*sin(a))
            rod(g,loc(1.69,-.54),loc(1.21,-3.36),.12,1 if j%2 else paint)
            rod(skin,loc(1.68,-.11),loc(1.89,-.97),.079,6)
        for d,r,m in [(.69,1.86,1),(2.67,1.23,1),(3.28,1.45,paint)]:
            rod(g,(u,h-d,w),(u,h-d-.29,w),r,m,12)
knight('porter',-8.,1.5)
knight('runner',7.6,2.5)
knight('sentinel',-7.5,1)
# Instrument supports projecting into the gorge
asset('pompe')
g=pivot('Console','rest',Z,[])
stack('Berceau',0,-.36,[(-21,1.42,1.3,.52),(-4,1.13,1.11,.47),(-1,2,1.56,.81),(1.24,2.05,1.64,.72),(2.2,1.24,1.34,.45)],0,g)
for i in range(3):
    y=i*1.3-1.6
    j=axis('Évent','low'+str(i),(0,y,1.23),move=(0,0,.81),parent=g)
    for s in (-1,1):rod(j,(s*.75,y,1.02),(s*.75,y,1.99),.19,1)
    prism('Clapet',0,y,2,3.15,.84,.22,6,j)
    prism('Clignotant',0,y,2.12,2.63,.18,.1,2,j)
asset('fanfare')
g=pivot('Soupape','rest',Z,[])
stack('Jambage',0,-2.62,[(-21,1.31,1.3,.73),(-4,1.21,.99,.5),(1,1.74,1.71,.73),(3,1.57,1.44,.91)],6,g)
j=axis('Pavillon','inflate',(0,0,-1),move=(0,.37,.72),turn=(.22,0,0),parent=g)
for i in range(12):
    a=tau*i/12
    b=a+.49
    rows=[]
    for t in (a,(a+b)*.5,b):
        rows.append([pol(r,t,z) for r,z in [(.57,-1.62),(.81,1.1),(1.24,2.1),(2.09,2.74),(2.36,2.84),(2.37,3.01),(2.05,2.89),(1.09,2.18),(.66,1.15),(.39,-1.62)]])
    loft('Lèvre',rows,1 if i%2 else 7,j)
    bevelArc(j,2,a,b,2.29,2.43,2.81,3.06,2)
lathe('Gorge',0,0,[(.01,-.74),(.76,-.77),(.76,-.86)],3,j,16)
for i in range(3):
    x=i-1
    k=axis('Registre','piston'+str(i),(x,-3,0),move=(0,-.8,0),parent=g)
    tube('Trompe',[(x,0,-1.3),(x,-2,.12),(x,-5,.12),(x,-5.7,-.42),(x,-5.7,-3.19)],.21,1,g,8)
    rod(k,(x,-2,.12),(x,-3.17,.12),.37,0)
    rod(k,(x,-3.17,.12),(x,-3.41,.12),.39,7)
