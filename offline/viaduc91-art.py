"""The hammer bridge. All coordinates in player-world metres relative to each bridge bay."""
exec((root/'offline/orch89-art.py').read_text().split('def hall')[0])
def band(g,c,h,r,m,n=12):
    x,y,z=c
    tube('Bague',[(x,y-h*.5,z),(x,y+h*.5,z)],r,m,g,n)
def edge(g,a,b,width,h,m):
    v=Vector(b)-Vector(a); D=v.normalized(); L=D.cross(Vector((0,0,1)))
    if L.length<.05:L=D.cross(Vector((1,0,0)))
    L.normalize(); R=D.cross(L)
    loft('Profil forgé',[[Vector(a)+t*v+f*(x*L*width+y*R*h) for x,y in [(1,.7),(.7,1),(-.7,1),(-1,.7),(-1,-.7),(-.7,-1),(.7,-1),(1,-.7)]] for t,f in [(0,.72),(.18,1),(.81,.83),(1,.65)]],m,g)
def boss(g,c,r):
    x,y,z=c
    disc(g,x,y,z,r,6)
    for s in (-1,1):
        lathe('Joue',x,y,[(r*.88,z+s*r*.225),(r*.85,z+s*r*.41),(r*.72,z+s*r*.56),(.11,z+s*r*.58)],1,g,14)
        disc(g,x,y,z+s*r*.55,r*.38,0)
        disc(g,x,y,z+s*r*.72,r*.18,2)
def service(g,x,y,z,w):
    prism('Palier',x,y,z,2*w,.18,1,6,g)
    for k in range(6):
        prism('Montant',x+w*(.4*k-1),y,z+.48,.052,.63,.052,1,g)
    for h in (.28,.6):prism('Lisse',x,y+h,z+.48,2*w,.051,.056,1,g)
    for s in (-1,1):
        rod(g,(x+s*w,y,z+.48),(x+s*w,y-1.25,z-.47),.079,0)
def player(kind,x,y,hero=False):
    agile=kind=='runner'
    asset(kind)
    g=pivot('Pile','rest',Z,[])
    # Socket, buried keel and double pumping columns occupied by the automaton.
    stack('Bâti',x,-.85,[(-26,2.1,1.56,.52),(-8,1.94,1.86,.52),(y-3.54,2.71,2.27,.85),(y-2.7,2.64,2.2,.65)],0,g)
    for s in (-1,1):
        rod(g,(x+s*1.63,-24,.72),(x+s*1.99,y-2.88,.85),.21,1)
        for h in (-6,-4,-1,2):
            prism('Rivet échelle',x+s*1.76,y+h-5,1.21,.2,.39,.2,2,g)
        prism('Console',x+s*1.58,y-3.15,-.54,1.23,1.97,2.44,6,g)
        boss(g,(x+s*1.58,y-2.36,.62),.56)
        rod(g,(x+s*1.58,y-2.75,.7),(x+s*1.58,y-2.16,-1.62),.12,1)
    service(g,x,y-4.1,1.67,2.46)
    for s in (-.26,.26):prism('Montant de visite',x+s,y-14,1.17,.055,10,.062,1,g)
    for k in range(24):prism('Stud barreau',x,y-13.75+.39*k,1.16,.52,.045,.099,6,g)
    for h,r,m in [(-2.87,1.54,3),(-2.61,1.43,1),(-2.35,1.29,6)]:band(g,(x,y+h,-.4),.27,r,m)
    pelvis=axis('Bassin','rest',(x,y-2.35,-.4),parent=g)
    band(pelvis,(x,y-2,-.4),1.25,1.19,3)
    # Shoulder trunnions are fixed to an inner spine. The rib shells breathe around it.
    spine=axis('Rachis porteur','rest',(x,y-1.89,-.4),parent=pelvis)
    rod(spine,(x,y-2,-.4),(x,y+3,-.4),.64,6)
    rib=axis('Plastron mobile','bow',(x,y-1.95,-.54),turn=(.13,0,0),parent=spine)
    stack('Carapace',x,-.81,[(y-2,1.01,1,.5),(y-.5,1.48,1.36,.61),(y+1.83,2.59,1.5,.87),(y+2.72,2.13,1.08,.72),(y+3,.83,.66,.42)],4 if agile else 0,rib)
    for s in (-1,1):
        for i in range(5):
            H=y+.08+.47*i;W=1.5+i*.15
            for side in (-1,1):
                edge(rib,(x,H-.33,-.83+1.68*s),(x+side*W,H,-.83+1.32*s),.16,.11,1 if i%2 else 6)
        boss(rib,(x,y+1.3,-.83+1.48*s),.62)
    # Finite stacks of carriage plates brace the neck, and an inspection spine behind.
    for i in range(4):
        h=y+1.93+.26*i
        prism('Arête de refroidissement',x,h,-2.16,.86,.145,.42,1 if i==0 else 6,rib)
    for s in (-1,1):
        for i in range(3 if agile else 5):
            H=y+1.58+.21*i
            prism('Épaulette',x+s*(1.9+.08*i),H,-.44,1,.13,2.01,6 if i%2 else 1,rib)
        tube('Gaz comprimé',[(x+s*1.1,y-1.11,-1.35),(x+s*1.14,y,-2.25),(x+s*1.34,y+1.55,-2.28),(x+s*1.34,y+2.2,-1.39)],.14,1,rib,7)
        if not agile:
            prism('Verrou',x+s*1.5,y-1.16,-1.14,.42,1.56,1.08,6,rib)
    head=axis('Nuque','bow',(x,y+2.65,-.42),turn=(.24,-.26*(1 if x>0 else -1),0),parent=rib)
    stack('Heaume',x,-.58,[(y+2.8,.47,.77,.24),(y+3.33,1.14,1.12,.47),(y+4.41,1.35,1.19,.47),(y+5.23,1,1,.41),(y+5.49,.42,.55,.24)],0 if agile else 6,head)
    for s in (-1,1):
        def G(a,b):return (x+s*a,y+b)
        cutout('Viseur',[G(.02,3.8),G(1.05,4.12),G(1.13,4.45),G(.04,4.12)],.66,.25,5 if agile else 2,head)
        cutout('Aile',[G(.68,4.38),G(1.22,5),G(1.76 if agile else 1.25,6.6 if agile else 5.41),G(.72,5.25)],-.16,.67,1,head)
        disc(head,x+s*1.2,y+3.8,-.25,.39,1)
        edge(head,(x+s*.74,y+3.53,-1.51),(x+s*.6,y+4.92,-1.46),.14,.11,1)
        for i in range(3):
            prism('Branchie',x+s*.74,y+3.38+i*.12,.504,.39,.066,.235,3,head)
        rod(head,(x+s*.45,y+3.08,-1.37),(x+s*.53,y+4.91,-1.65),.11,6)
    for k in range(5):
        prism('Respirateur' ,x+(k-2)*.184,y+3.23,.54,.123,.57,.44,1,head)
    for j in (0,1):
        s=(1 if j==0 else -1) * (1 if x<0 else -1)
        crossing=hero and j==0
        A=(x+s*2.43,y+2.67,0)
        B=(2,4.43,0) if crossing else (x+s*4.85,y+1.74,1.1)
        C=(4.8,3.35,-2.36) if crossing else (x+s*4.47,y+.54,2.85)
        D=(3.47,2.17,-10.07) if crossing else (x+s*2.41,y-.73,5.16)
        R=1.67 if crossing else 1.76
        H=D[1]-.485
        k=str(j)
        # Entire chain and membrane have identical vertical compliance during impact.
        cradle=axis('Suspension '+k,'dent'+k,A,move=(0,-.24,0),parent=spine)
        arm=axis('Épaule '+k,'wind'+k,A,turn=(0,0,s*.105),parent=cradle)
        elbow=axis('Coude '+k,'arm'+k,B,turn=(.31 if crossing else -.31,0,0),parent=arm)
        wrist=axis('Poignet '+k,'wrist'+k,C,turn=(.61 if crossing else -.61,0,0),parent=elbow)
        edge(spine,(x,y+2.3,-.26),A,.58,.5,6)
        for link,start,end,r in [(arm,A,B,.52),(elbow,B,C,.41),(wrist,C,D,.164)]:
            edge(link,start,end,r*.97,r,4 if link==elbow and agile else 6 if link!=wrist else 1)
            for sign in (-1,1):
                e=Vector((0,.91*r,sign*r*.88))
                rod(link,Vector(start)+e,Vector(end)+e,r*.21,1)
            boss(link,start,r*1.42+.2)
        if crossing:
            # Load spreader and inspection deck end short of the hammer swing.
            for index in range(6):
                a=A[0]+1.54+.9*index
                h=A[1]+(a-A[0])*.034
                prism('Plaque de rappel',a,h-.49,0,.68,.15,.86,0,arm)
                prism('Témoin de service',a,h-.578,0,.38,.041,.067,2,arm)
            service(elbow,C[0]+1.21,C[1]-.94,C[2],.79)
            rod(elbow,C,(C[0]+1.9,C[1]-.94,C[2]),.11)
            rod(elbow,C,(C[0]+.5,C[1]-.94,C[2]),.11)
        # Axial ferrules on the shaft.
        for u in (.29,.76,.82):
            tip=lambda t:Vector(C).lerp(Vector(D),t)
            rod(wrist,tip(u),tip(u+.045),.23,0)
            rod(wrist,tip(u),tip(u+.012),.248,2 if u==.82 else 6)
        for i in range(3):
            off=Vector((.12*i-.11,0,0))
            rod(wrist,Vector(C)+Vector((.25*i-.25,.29,-.19)),Vector(C).lerp(Vector(D),.19)+off,.09,7)
        # Analytic convex mallet. Split bands retain the tangent in both LOD.
        tx,ty,tz=D
        felt=[(.01,tz-.43),(.36,tz-.34),(.485,tz),(.36,tz+.34),(.01,tz+.43)]
        for band_index in range(4):lathe('Feutre '+k,tx,ty,felt[band_index:band_index+2],7 if not agile else 2,wrist,12)
        # Structural resonance chamber. Four cheeks anchor it below the road.
        stack('Pile de timbale',tx,tz,[(-25,.94,.88,.34),(H-5.62,1.,1,.3),(H-3.85,1.35,1.35,.46)],0,g)
        for sign in (-1,1):
            rod(g,(tx+sign*.7,H-5,tz),(tx+sign*1.55,H-.44,tz),.16,6)
            rod(g,(tx+sign*.8,H-4,tz),(tx+sign*1.65,H-.44,tz),.12,1)
        rod(g,(tx,-7,tz),(x,-12,-.55),.42,6)
        edge(g,(tx,-12,tz),(x,-16,-.55),.28,.26,1)
        for h,r,m in [(-3.64,1.22,1),(-3.1,1.28,6),(-1.9,1.48,4),(-.5,R+.11,1)]:
            band(g,(tx,H+h,tz),.28,r,m)
        band(g,(tx,H-2.12,tz),3.12,1.12,3)
        skin=axis('Membrane '+k,'dent'+k,(tx,H,tz),move=(0,-.24,0),parent=g)
        band(skin,(tx,H-.155,tz),.31,R,7,16)
        # Staves expose the compression gap and deep lacquer on the chamber.
        for i in range(8):
            ang=tau*i/8
            x0=tx+1.13*cos(ang); z0=tz+1.13*sin(ang)
            rod(g,(x0,H-2.95,z0),(x0,H-.6,z0),.054,2 if i%2 else 1,5)
        for i in range(12):
            ang=tau*i/12
            def corner(r,h):return (tx+r*cos(ang),H+h,tz+r*sin(ang))
            rod(g,corner(1.2,-3.3),corner(R,-.49),.088,1 if i%2 else 6)
            rod(skin,corner(R-.08,-.14),corner(R+.045,-.51),.07,6)
        piston=axis('Contrepoids '+k,'dent'+k,(tx,H-3,tz),move=(0,.46,0),parent=g)
        for sign in (-1,1):
            rod(piston,(tx+.67*sign,H-5.47,tz+1.),(tx+.67*sign,H-3.36,tz+1.),.14,1)
        prism('Lest',tx,H-5.24,tz+1,1.89,.57,.6,4,piston)
player('porter',-8.,1.5,True)
player('runner',7.6,2.5)
player('sentinel',-7.5,1)
