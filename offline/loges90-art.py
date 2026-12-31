"""Derrière les loges. X into the balcony, Y up, Z behind the player."""
exec((root/'offline/iris83-forms.py').read_text())
def brick(j,m,x,y,z,dx,dy,dz,b=0,n='Caisse'):
    v=[(x+i*dx/2,y+k*dy/2,z+l*dz/2) for l in [-1,1] for i,k in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    mesh(n,v,[(3,2,1,0),(4,5,6,7)]+[(r,(r+1)%4,(r+1)%4+4,r+4) for r in range(4)],m,j,b)
def rib(j,m,path,depth,width,n='Filet'):
    rows=[]
    for i,(x,y,z) in enumerate(path):
        a,b=path[max(i-1,0)],path[min(i+1,len(path)-1)]
        t=math.atan2(b[1]-a[1],b[2]-a[2])
        rows.append([(x+u*depth/2,y+v*width/2*cos(t),z-v*width/2*sin(t)) for u,v in [(-1,-1),(-1,1),(1,1),(1,-1)]])
    profile(n,j,m,rows,True)
def bearing(j,y,z,r):
    # Belt pulley, flanged hub and brass spokes on the service side.
    wheel=joint('Rochet','ratchet',j,(1.02,y,z),r=(.41,0,0))
    def ring(x,m,a,b,n='Poulie'):
        pts=[(x,y+sin(i*tau/12)*(a+b)/2,z+cos(i*tau/12)*(a+b)/2) for i in range(13)]
        rib(wheel,m,pts,.09,b-a,n)
    ring(1.235,2,r*.81,r)
    ring(1.16,6,r*.72,r*.91,'Stud Gorge')
    ring(1.28,5,.03,r*.28,'Stud Axe')
    for i in range(3):
        q=i*pi/3
        rib(wheel,6,[(1.225,y+c*r*cos(q)*.86,z+c*r*sin(q)*.86) for c in [-1,1]],.08,.12,'Stud Rayon' if i==0 else 'Rayon')
def work(name):
    asset(name)
    # A sliding trunnion draws the panel out before its leading edge can
    # enter the play tunnel. This compensation is baked into the clip.
    j=pivot('Échappée • '+name,'flip',(.5,0,0),
            [(i/24,(3.51*sin(pi*i/24),0,0),(0,pi*i/24,0),U) for i in range(25)])
    for c in j.animation_data.action.fcurves:
        for pt in c.keyframe_points:pt.interpolation='LINEAR'
    for k in [-1,1]:
        brick(j,6,.49,3.712*k,0,.92,.3,7.82,.05,'Mortaise')
        brick(j,2,.07,3.64*k,0,.24,.082,7.91)
        brick(j,2,.95,3.64*k,0,.08,.08,7.91,0,'Stud')
    if name not in ['bridge','roof','floor']:
        brick(j,4 if name=='box' else 0,.72,0,0,.24,7.37,7.82)
    for k in [-1,1]:
        brick(j,6,.82,0,k*3.69,.55,7.48,.21,.03)
        rib(j,2,[(1.07,-3.6,k*3.52),(1.07,3.6,-k*3.52)],.066,.062,'Stud diagonale')
    bearing(j,-1.89,2.4,.93)
    bearing(j,1.79,-2.46,.75)
    for k in [-1,1]:
        rib(j,2,[(1.2,-1.89+k*.76,2.4+k*.55),(1.2,1.79+k*.61,-2.46+k*.41)],.038,.052,'Stud courroie')
    if name!='keys':
        for i in range(12):
            n=joint('Lame libre','note'+str(i),j,(.89,-1.8,(i-5.5)*.49),r=(0,0,-.093))
            brick(n,6 if i%3 else 2,.913,-.61+sin(i*.28)*.43,(i-5.5)*.49,.08,2.38+sin(i*.28)*.86,.22)
    return j
def gallery():
    j=work('box')
    bell=joint('Poumon','breath',j,d=(-.14,0,0))
    # Two boxes carved out of the wall, each with a parabolic arch and
    # deeply pleated velvet. Balcony sweeps towards the audience.
    for sign in (-1,1):
        cy=sign*1.79
        drape=joint('Lambrequin','cloth',bell,(.44,cy+1.5,0),s=(1,.94,1))
        profile('Velours',drape,3,[[(.41+.124*cos(a*pi),cy+y,z) for a,z in enumerate([i*.3 for i in range(-10,11)])] for y in [-1.69,1.61]])
        for k in (-1,1):
            rib(bell,1,[(.115,cy-1.6,k*3.36),(.115,cy-.3,k*3.51),(.115,cy+.88,k*3.23),(.115,cy+1.48,k*2.7)],.35,.72)
            rib(bell,2,[(-.07,cy-1.65,k*3.13),(-.07,cy+.74,k*3.07),(-.07,cy+1.34,k*2.55)],.07,.108)
        for x,m,thick,wide,off,n in [(.066,1,.28,.39,-.06,'Porche'),(-.089,2,.098,.117,0,'Chant'),(.005,2,.07,.07,-.32,'Stud Tresse')]:
            rib(bell,m,[(x,cy+.13+off+1.42*sin(i*pi/10)**.81,3.05*cos(i*pi/10)) for i in range(11)],thick,wide,n)
        for x,m,thick,wide,off,n in [(.095,0,.33,.79,-1.23,'Baie'),(-.05,2,.16,.12,-.79,'Lisse'),(-.04,1,.22,.11,-1.62,'Stud Chanfrein')]:
            rib(bell,m,[(x+.24*(i/4)**2,cy+off+.09*(i/4)**2,i*.81) for i in range(-4,5)],thick,wide,n)
        for i in range(-5,6):
            brick(bell,1,-.101+.24*(i/6)**2,cy-1.2,i*.53,.111,.612-.23*abs(i)/5,.24,0,'Stud arcade')
        for side in (-1,1):
            rib(bell,5,[(-.1,cy+1.22,0),(-.114,cy+1.02,side*.26),(-.114,cy+1.42,side*.92),(-.083,cy+1.56,side*1.35)],.054,.077,'Stud Volute')
        brick(bell,2,-.08,cy+1.46,0,.184,.52,.45,.064,'Clef')
def keys():
    j=work('keys')
    for i in range(12):
        z=.57*(i-5.5)
        black=i in (1,3,6,8,10)
        arm=joint('Bascule','note'+str(i),j,(.13,-2.44,z),r=(0,0,-.069))
        x=-.04 if black else .1
        length=3.63 if black else 4.77
        brick(arm,0 if black else 7,x,length*.5-2.44,z,.32,length,.545,.049,'Ébène' if black else 'Ivoire')
        brick(arm,2,x-.17,-2.12,z,.035,.092,.545)
        brick(arm,5,x-.17,length-2.69,z,.044,.08,.446,0,'Stud')
        rod=joint('Abrégé','note'+str(i),j,d=(.236,0,0))
        brick(rod,2,.565,.92,z,.9,.09,.08)
        brick(rod,2 if black else 6,.944,.11,z,.091,4.76-.06*i,.31)
        brick(rod,1,1.025,1.71,z,.102,.41,.32,.035,'Stud Marteau')
    for k in [-1,1]:
        brick(j,3,.267,k*2.89,0,.46,1.19,7.1,.063)
        brick(j,2,-.026,k*2.48,0,.18,.18,7.16,.038)
def deck():
    j=work('floor')
    # Underside. Receding landings, balusters and axle rods show through
    # the widening centreline as the two halves telescope into the flanks.
    for sign in (-1,1):
        for i in range(8):
            brick(j,6 if i%2 else 1,.45+i*.042,sign*(.41+i*.24),sign*(i-3.5)*.81,.129,.61,.8,0,'Gradin')
            brick(j,2,.56,sign*(.68+i*.24),sign*(i-3.5)*.81,.57,.11,.08,0,'Stud Bielle')
    for i in range(6):
        z=(i-2.5)*1.232
        for sign in (-1,1):
            k=i if sign<0 else i+6
            rootK=joint('Trappe','split',j,(.11,sign*3.64,z),r=(0,0,-.045*sign),s=(1,.24,1))
            panel=joint('Dalle','note'+str(k),rootK,(.14,sign*3.5,z),r=(0,0,.084*sign))
            brick(panel,0,.13,sign*1.855,z,.25,3.62,1.201,.029)
            for q in [.34,3.1]:
                brick(panel,2,-.003,sign*q,z,.021,.063,1.17)
            brick(panel,5,-.008,sign*2.94,z,.035,.037,1.097,0,'Stud')
            brick(panel,6,.25,sign*3.58,z,.42,.25,.73,.081,'Stud charnière')
def stairs():
    j=work('stairs')
    for side in (-1,1):
        rib(j,1,[(.49,-3.56,side*1.04),(.49,1.81,side*1.04),(.49,2.52,side*.91),(.49,3.55,0)],.17,.23)
        brick(j,3,.563,-.18,.422*side,.052,5.45,.82)
        brick(j,2,.519,-.1,.176*side,.082,1.46,.06)
    for s in (-1,1):
        turn=joint('Palier','fan',j,(.22,1.77*s,0),r=(0,0,.115*s))
        for i in range(11):
            z=s*(i-5)*.598
            y=s*(.25+i*.283)
            brick(turn,1 if i%2 else 7,.25,y,z,.61,.215,.64,.041,'Marche')
            brick(turn,2,-.07,y+.066*s,z,.06,.076,.586,0,'Stud Nez')
            brick(turn,6,.33,y+.161*s,z+s*.294,.38,.29,.066)
        rib(turn,2,[(-.096,s*.53,-3.12*s),(-.096,s*3.39,3.14*s)],.09,.112)
        brick(turn,2,.151,1.77*s,0,.18,3.12,.164)
def roof():
    j=work('roof')
    for i in range(12):
        q=(i-5.5)/5.5
        blade=joint('Voûtain','fan',j,(.18,q*2.31,-3.73),r=(-.072*q,.046,0))
        rib(blade,1 if i%3 else 3,[(.1+.4*u*u,q*(2.31+.86*u),u*7.45-3.73) for u in [0,.28,.73,1]],.2,.368)
        string=joint('Corde','note'+str(i),blade,(.1,2.31*q,-3.7),d=(-.15,0,0))
        rib(string,2,[(-.06,2.31*q,-3.71),(-.046,3.14*q,3.66)],.056,.059)
    for z in [-3.61,3.56]:
        rib(j,2,[(.776-.28*(i/7)**2,i*.54,z) for i in range(-7,8)],.233,.18)
def bridge():
    j=work('bridge')
    brick(j,0,.14,0,0,.31,3.18,7.84,.086)
    for side in [-1,1]:
        for y in [1.32,1.62]:
            brick(j,2,.035,y*side,0,.203,.09,7.86)
        for i in range(7):
            brick(j,6,.47,side*2.62,(i-3)*1.14,.28,2.61,.18)
            rib(j,2,[(.09,side*1.64,(i-3)*1.14),(.76,side*3.62,(i-3)*1.14+.24)],.097,.084)
        rib(j,1,[(.18+.34*(1-(i/7)**2),side*1.82,i*.55) for i in range(-7,8)],.23,.261)
gallery()
keys()
deck()
roof()
bridge()
stairs()
