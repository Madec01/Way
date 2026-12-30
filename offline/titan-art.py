"""Solar Court • two concentric machines behind the V76 mask (same local frame).
Pose channels are decoded in sanctuary.js. The root, pinions, and distal
segments have different mechanical stops in the same 49-frame wing action.
"""
def sun_temple():
    from math import tau, cos, sin
    def key(t,move=Z,rz=0,rx=0,ry=0):
        return t,move,(rx,ry,rz),U
    def plate(name,path,z,depth,mat,bevel=.014):
        n=len(path)
        v=[(side*x,y,z+dz) for dz in [0,-depth] for x,y in path]
        faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
        for i in range(n):
            j=(i+1)%n
            faces.append((j,i,i+n,j+n))
        mesh(name,v,faces,mat,joint,bevel)
    def rod(a,b,w,z,depth,m,name='Rib'):
        x,y=a
        u,v=b
        r=w*.5/((x-u)**2+(y-v)**2)**.5
        h,k=r*(y-v),r*(u-x)
        plate(name,[(x+h,y+k),(x-h,y-k),(u-h,v-k),(u+h,v+k)],z,depth,m,min(w*.15,.021))
    def ring(x,y,r,w,z,d,m,n=12,name='Bearings'):
        v=[(side*(x+a*cos(tau*i/n)),y+a*sin(tau*i/n),z+b)
           for a,b in [(r-w,-d),(r,-d),(r,0),(r-w,0)] for i in range(n)]
        faces=[(j*n+i,j*n+(i+1)%n,((j+1)%4)*n+(i+1)%n,((j+1)%4)*n+i) for j in range(4) for i in range(n)]
        mesh(name,v,faces,m,joint,min(.012,w*.14))
    def cab(x,y,z,w,h,m):
        pts=[(side*x,y+h,z),(side*(x-w),y,z),(side*x,y-h,z),(side*(x+w),y,z),(side*x,y,z+.48*w)]
        mesh('Champlevé',pts,[(i,(i+1)%4,4) for i in range(4)]+[(3,2,1,0)],m,joint)
    def hub(x,y,r,z):
        ring(x,y,r,r*.27,z,.31,1)
        ring(x,y,r*.76,r*.65,z+.031,.12,3,10)
        cab(x,y,z+.05,r*.32,r*.52,2)
    asset('throne')
    temple=pivot('Causeway • vanishing steps','wake',Z,[])
    side=1
    joint=temple
    # Bell-shaped spine tapering to the throat, flared foundations below.
    plate('Black altar',[(-.5,-.5),(.5,-.5),(1.54,-1.24),(.89,-3.16),(1.06,-4.04),
        (2.24,-4.79),(2.24,-6),(-2.24,-6),(-2.24,-4.79),(-1.06,-4.04),(-.89,-3.16),(-1.54,-1.24)],-.27,.66,0,.063)
    joint=pivot('Pneuma • heart','bass',(0,-2.14,-.27),[key(0),key(1,(0,.032,.021))],temple)
    ring(0,-2.14,.453,.097,.097,.49,1,18)
    ring(0,-2.14,.331,.24,.086,.36,3,16)
    cab(0,-2.14,.126,.19,.318,2)
    cab(0,-2.14,.208,.082,.166,7)
    for side in (-1,1):
        joint=temple
        # The fluted piers make the chest continue down into the facade.
        for j in range(4):
            x=.08+.206*j
            rod((x,-2.69-.07*j),(x,-4.66-.18*j),.15,-.053*j,.36,4 if j else 1)
            rod((x,-2.76-.07*j),(x,-4.49-.18*j),.044,.01-.053*j,.046,2 if j==0 else 6)
        for j in range(3):
            y=-1.14-.42*j
            plate('Lamellar pectoral',[(.385,y-.29),(1.18,y+.13),(1.73-.09*j,y+.06),
                      (1.39-.08*j,y-.309),(.50,y-.61)],.08-j*.061,.445,6 if j==0 else 0,.041)
            rod((.49,y-.574),(1.44-.085*j,y-.289),.067,.105-.061*j,.091,1)
            cab(.84,y-.316,.102-.06*j,.138,.093,4)
        plate('Custodian of the solar barque',[(3.92,-6.12),(3.92,-2.55),(4.39,-1.6),(4.75,-2.55),
             (4.75,-4.82),(6.44,-5.27),(6.44,-6.12)],-.57,.66,0,.047)
        for j in range(2):
            x=4.07+j*.51
            rod((x,-2.54),(x,-5.21),.09,-.509,.11,1)
        for j in range(3):
            x=4.96+.53*j
            rod((x,-4.91-.17*j),(x,-.69+.38*j),.354,-.325,.398,6,'Gallery post')
            cab(x,-.61+.38*j,-.31,.188,.351,1)
        # Wing carriage shares a rail with the epaulette. Each remex has
        # a separately timed hinge and its own depth, even when furled.
        carriage=pivot('Dorsal slide','shoulders',(side*1.72,-1.56,-.52),
                       [key(0,(-side*.49,-.41,0)),key(.87,(side*.036,.018,0)),key(1)],temple)
        joint=carriage
        plate('Epaulette',[(1.136,-1.34),(1.80,-.98),(2.303,-1.195),(2.47,-1.69),
                           (2.137,-1.94),(1.66,-1.86)],.245,.88,4,.044)
        rod((1.22,-1.30),(1.806,-.99),.106,.266,.185,1)
        rod((1.806,-.99),(2.31,-1.199),.106,.266,.185,1)
        hub(1.913,-1.49,.345,.49)
        joint=pivot('Solar tendon','arms',(side*1.91,-1.49,.081),
                    [key(0,rz=-side*.84),key(.31,rz=-side*.32),key(.68,rz=side*.071),key(1)],carriage)
        plate('Humerus',[(1.91,-1.318),(2.507,-1.577),(3.11,-2.04),(2.965,-2.358),
                      (2.392,-2.119),(1.93,-1.788)],.221,.393,0,.047)
        rod((2.084,-1.456),(2.992,-2.089),.154,.255,.142,1)
        rod((2.232,-1.883),(2.858,-2.266),.061,.255,.097,2)
        hub(3,-2.2,.254,.372)
        joint=pivot('Forearm • outer clevis','arms',(side*3,-2.2,.113),
                    [key(0,rz=-side*.53),key(.38,rz=-side*.568),key(.9,rz=side*.022),key(1)],joint)
        plate('Tapered vambrace',[(3,-2.011),(3.387,-1.821),(4.098,-1.84),(4.103,-2.107),
                                   (3.495,-2.38),(3.065,-2.311)],.24,.386,6,.03)
        rod((3.23,-2.025),(4.06,-1.913),.075,.26,.092,1)
        cab(3.506,-2.09,.28,.165,.099,2)
        hub(4.202,-1.982,.236,.34)
        joint=pivot('Portico • hydraulic receiver','arms',(4.20*side,-2,-.44),
                    [key(0,(0,-.8,0)),key(.69,(0,-.75,0)),key(.97,(0,.019,0)),key(1)],temple)
        plate('Capstan',[(3.98,-3.19),(3.98,-2.189),(4.2,-1.78),(4.474,-2.127),
                         (4.474,-3.19)],-.235,.364,4)
        ring(4.20,-1.98,.327,.055,-.096,.18,1)
        rod((4.2,-2.366),(4.2,-3.126),.079,-.204,.14,2)
        wing=pivot('Shoulder fan','wings',(side*1.84,-1.36,-.75),
                   [key(0,rz=-side*.92),key(.51,rz=.048*side),key(.73),key(1)],carriage)
        joint=wing
        rod((1.84,-1.36),(3.98,-1.14),.265,-.692,.284,4)
        for j in range(7):
            x=2.058+j*.298
            y=-1.327+j*.031
            h=3.999-.49*j
            w=.43+.19*j
            z=-1.437+.093*j
            t=.035+.071*j
            joint=pivot('Primary %d'%j,'wings',(side*x,y,z),
                        [key(0,rz=-side*.27),key(t,rz=-side*.27),key(t+.49,rz=-side*.026),key(1)],wing)
            # Folded, each tip trails along the gallery. Open, together they
            # form a stepped feathered arch from scapula to the outer pier.
            def quill(u,v):
                return (x+w*u+h*v,y+h*u-w*v)
            plate('Barque • stepped feather',[quill(*a) for a in [(0,-.045),(.31,-.068),(.774,-.039),
                  (1,0),(.68,.073),(.45,.087),(.048,.051)]],z,.069,4 if j%2 else 1)
            plate('Onyx intaglio',[quill(*a) for a in [(.084,0),(.472,-.037),(.943,0),(.518,.052)]],z+.022,.028,0,.005)
            rod(quill(.106,0),quill(.738,0),.044,z+.033,.019,2 if j%2==0 else 6)
            cab(*quill(.804,0),z+.025,.053,.141,7)
            ring(x,y,.111,.055,-.652,.85,1,8)
    asset('orbits')
    joint=pivot('Eyes beyond the veil','iris',Z,[key(0),key(1,(0,0,-1.4))])
    for side in (-1,1):
        cab(.34,.044,0,.065,.037,2)

    side=1
    for j in range(3):
        z=-2.025-j*.86
        d=1 if j!=1 else -1
        radius=1.902+.482*j
        rail=pivot('Planetary cradle %d'%j,'iris',(0,0,z),
            [key(0,(0,0,-1.9+j*.751),rx=.953,ry=.268*d),key(.76,(0,0,-.12),rx=.087),key(1)],None)
        cant=pivot('Vesper • axial tilt','coda',(0,0,z),[key(0),key(1,rx=d*.193,ry=d*.181)],rail)
        joint=pivot('Orrery %d'%j,'spin',(0,0,z),[key(i/12,rz=d*tau*i/12) for i in range(13)],cant)
        ring(0,0,radius,.081,z,.093,1 if j!=1 else 4,48)
        ring(0,0,radius-.097,.019,z-.046,.043,2 if j==0 else 6,48)
        for i in range(12):
            a=tau*(i/12+j/36)
            def radial(r,v):
                return (r*cos(a)-v*sin(a),r*sin(a)+v*cos(a))
            plate('Stud • floriated key',[radial(radius+u,v) for u,v in
                 [(-.081,-.099),(.109,-.13),(.244,0),(.109,.13),(-.081,.099)]],z+.041,.132,4)
            cab(*radial(radius+.075,0),z+.053,.067,.067,2 if i%3==0 else 1)

sun_temple()
