"""Solar Court. The great astrolabe and the Dawn Regent, built in sacred's Blender context."""

def solar_court():
    from math import tau, cos, sin, pi
    # Inlaid reliefs have their own depth. Specular crests remain visible in profile.
    def metal(name, path, m, d=.058):
        n = len(path)
        v = path + [(x,y,z-d) for x,y,z in path]
        f = [tuple(range(n)),tuple(reversed(range(n,2*n)))]
        f.extend((i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n))
        emit(name,v,f,m)

    def cut(name, path, peak, m, d=.05):
        n=len(path)
        v=path+[(x,y,z-d) for x,y,z in path]+[peak]
        f=[(i,(i+1)%n,2*n) for i in range(n)]
        f.extend((i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n))
        f.append(tuple(reversed(range(n,2*n))))
        emit(name,v,f,m)

    def jewel(x,y,z,w,h,m):
        cut('Cabochon',[(x,y+h,z),(x-w,y,z),(x,y-h,z),(x+w,y,z)],(x,y,z+w*.79),m,.031)

    def courses(name, v, n, m):
        f=[]
        for i in range(len(v)-n):
            j=i+1 if (i+1)%n else i+1-n
            f.append((i,j,j+n,i+n))
        emit(name,v,f,m)

    def dial(r,w,z,m,n=40,x=0,y=0):
        v=[(x+a*cos(tau*i/n),y+a*sin(tau*i/n),z+b)
           for a,b in [(r-w,-w),(r+w,-w),(r+w,0),(r,w),(r-w,0),(r-w,-w)] for i in range(n)]
        courses('Reeded annulus',v,n,m)

    def orb(name, profile,m,n=24):
        v=[(rx*sin(tau*i/n),y,z+rz*cos(tau*i/n)) for y,rx,rz,z in profile for i in range(n)]
        courses(name,v,n,m)

    def rotor(a):
        return lambda r,u,z:(r*cos(a)-u*sin(a),r*sin(a)+u*cos(a),z)

    def blade(a,profile,m,d=.05):
        p=rotor(a)
        metal('Filigree',[p(*b) for b in profile],m,d)

    O=(0,0,0)
    U=(1,1,1)
    def pose(p,t=O,r=O,s=U):
        return p,t,r,s
    def emit(name,vertices,faces,material):
        return mesh(name,vertices,faces,material,rig)
    def spin(name,channel,z,direction,parent=None):
        keys=[pose(i/12,r=(0,0,direction*tau*i/12)) for i in range(13)]
        return pivot(name,channel,(0,0,z),keys,parent)

    asset('wheel')
    # Three tiers and a ratchet. The three coloured hour marks stay six teeth apart.
    drum=pivot('Heliostat','bloom',O,[pose(0,s=(.68,.68,1)),pose(.6,s=(1.03,1.03,1)),pose(1)])
    rig=spin('Great wheel','spin',-.12,-1,drum)
    dial(1.95,.127,-.12,0,56)
    dial(1.86,.022,-.043,1,56)
    dial(2.06,.023,-.067,1,56)
    dial(2.31,.034,-.24,4,56)
    dial(2.35,.012,-.24,5,56)
    for i in range(48):
        a=tau*i/48
        p=rotor(a)
        blade(a,[(2.025,-.103,-.063),(2.195,-.078,-.063),(2.195,.078,-.063),(2.025,.103,-.063)],1 if i%4==0 else 4,.15)
        x,y,z=p(1.96,0,.012)
        jewel(x,y,z,.056,.056,2 if i%4==0 else 1)
        if i%4: continue
        blade(a,[(2.13,-.08,-.102),(2.43,-.155,-.15),(2.92,0,-.32),(2.43,.155,-.15),(2.13,.08,-.102)],1,.079)
        cut('Compass point',[p(2.31,0,-.12),p(2.43,-.108,-.127),p(2.81,0,-.26),p(2.43,.108,-.127)],p(2.51,0,.015),6,.01)
        blade(a,[(2.41,-.034,.03),(2.67,0,-.091),(2.41,.034,.03)],2,.015)

    iris=spin('Sunflower','gear',.12,1)
    rig=iris
    dial(.963,.12,.08,4,48)
    dial(.845,.034,.173,2,48)
    dial(1.07,.043,.144,1,48)
    for i in range(12):
        # The local tangential hinge is baked by Blender using Euler rotation
        # in each petal's radial frame (counter-rotation below).
        a=tau*i/12+pi/12
        p=rotor(a)
        joint=p(.992,0,.146)
        hinge=pivot('Iris hinge %02d'%i,'bloom',joint,[pose(0,r=(0,0,a)),pose(1,r=(0,0,a))],iris)
        petal=pivot('Lotus %02d'%i,'bloom',joint,
                    [pose(0,r=(0,-1.23,0)),pose(.46,r=(0,-.68,0)),pose(.86,r=(0,.061,0)),pose(1)],hinge)
        rig=pivot('Petal return %02d'%i,'bloom',joint,[pose(0,r=(0,0,-a)),pose(1,r=(0,0,-a))],petal)
        cut('Petal keel',[p(1,0,.151),p(1.38,-.313,.098),p(1.72,-.259,.023),p(2.38,0,.118),p(1.72,.259,.023),p(1.38,.313,.098)],p(1.55,0,.355),4,.097)
        for side in (-1,1):
            blade(a,[(1.033,0,.187),(1.39,side*.327,.116),(1.74,side*.263,.065),(2.393,0,.143),
                     (1.7,side*.204,.112),(1.41,side*.267,.16)],1,.042)
        cut('Solar prism',[p(1.168,0,.305),p(1.52,-.168,.308),p(2.098,0,.25),p(1.52,.168,.308)],p(1.66,0,.54),6,.038)
        cut('Prism caustic',[p(1.32,0,.42),p(1.612,-.081,.472),p(2.006,0,.335),p(1.612,.081,.472)],p(1.62,0,.59),5 if i%3==0 else 2,.026)
        rig=iris
        x,y,z=joint
        dial(.088,.032,z+.11,1,10,x,y)
        jewel(x,y,z+.118,.064,.064,5)

    # Central rose withdraws into the rim to leave a hollow portal.
    rig=spin('Escapement','spin',.19,-1)
    dial(.725,.043,.23,1,36)
    for i in range(8):
        a=tau*i/8
        p=rotor(a)
        hub=rig
        rig=pivot('Calyx %02d'%i,'bloom',p(.73,0,.19),[pose(0),pose(.53,s=(.92,.94,1)),pose(1,s=(.08,.08,.56))],hub)
        cut('Crystal shutter',[p(.025,.01,.27),p(.44,-.167,.193),p(.727,0,.205),p(.44,.167,.193)],p(.38,0,.472),1,.087)
        cut('Inner eye',[p(.1,0,.342),p(.39,-.08,.419),p(.602,0,.336),p(.39,.08,.419)],p(.38,0,.54),2,.021)
        rig=hub

    asset('titan')
    # A blindfold of hammered gold lifts, revealing three sources of light.
    regent=pivot('Regent • ascension','wake',(0,-.8,-.25),
                 [pose(0,(0,-.32,-.13),(.36,0,0)),pose(.64,(0,.04,0),(-.052,0,0)),pose(1)])
    brow=pivot('Solar skull','kick',(0,-.84,-.13),[pose(0),pose(1,r=(.077,0,0))],regent)
    rig=brow
    orb('Carved obsidian',[(1.037,.001,.01,-.2),(.946,.526,.414,-.16),(.61,.796,.644,-.042),(.304,.856,.743,-.025),
                          (.052,.8,.718,-.047),(-.178,.761,.727,-.051),(-.338,.695,.67,.011),
                          (-.538,.453,.54,.127),(-.571,.343,.494,.17)],0,28)
    orb('Gullet',[(-.479,.38,.38,.21),(-.81,.299,.297,.213),(-.918,.223,.181,.22)],3,16)
    orb('Singing ember',[(-.502,.164,.058,.562),(-.712,.171,.06,.54),(-.836,.094,.078,.494)],8,12)
    orb('Nasal ridge',[(.303,.092,.064,.709),(.018,.074,.127,.728),(-.18,.117,.164,.747),
                        (-.283,.182,.145,.767),(-.349,.131,.086,.738),(-.352,.005,.01,.689)],1,10)
    chin=pivot('Chant • bronze mandible','sing',(0,-.34,.073),
               [pose(0),pose(.25,(0,-.007,0),(.066,0,0)),pose(1,(0,-.031,0),(.343,0,0))],brow)
    rig=chin
    orb('Jaw casting',[(-.562,.517,.534,.136),(-.688,.484,.571,.091),(-.907,.349,.396,.177),(-1.014,.146,.241,.205),(-1.03,0,0,.225)],0)
    for i in range(6):
        w=.191-i*.016; y=-.768-i*.103
        metal('Braided beard',[(-w,y,.674-i*.063),(0,y-.123,.711-i*.063),(w,y,.674-i*.063),
                               (w,y-.094,.663-i*.063),(0,y-.213,.671-i*.063),(-w,y-.094,.663-i*.063)],1 if i%2==0 else 4,.24)
    jewel(0,-1.431,.373,.109,.209,2)
    for side in (-1,1):
        def plate(name,path,m,d=.048):
            metal(name,[(side*x,y,z) for x,y,z in path],m,d)
        rig=brow
        # Cheek plates recess at the orbit, then taper towards the jaw.
        plate('Kohl socket',[(.056,.123,.761),(.46,.204,.676),(.732,.141,.434),(.335,-.104,.731),(.104,-.041,.748)],3)
        plate('Cheek',[ (.129,-.066,.727),(.34,-.143,.718),(.665,.024,.512),(.68,-.182,.491),(.438,-.455,.631),(.233,-.342,.705)],4)
        plate('Gilded bridge',[(.116,-.036,.763),(.322,-.106,.738),(.724,.093,.465),(.659,-.001,.553),(.319,-.149,.735)],1)
        plate('Tear',[(.276,-.107,.766),(.364,-.123,.737),(.414,-.412,.685)],2)
        plate('Lip',[(0,-.479,.784),(.116,-.452,.775),(.338,-.536,.657),(0,-.551,.766)],1)
        plate('Muzzle',[(.166,-.292,.729),(.355,-.469,.683),(.348,-.505,.654),(.115,-.34,.767)],6)
        plate('Nostril',[(.07,-.316,.859),(.131,-.276,.855),(.201,-.324,.778),(.103,-.336,.845)],3)
        plate('Electrum brow',[(.01,.127,.864),(.124,.261,.847),(.583,.368,.638),(.779,.379,.437),(.6,.188,.623),(.14,.081,.814)],1,.108)
        plate('Brow engraving',[(.11,.181,.853),(.192,.237,.839),(.581,.303,.653),(.333,.216,.773)],3)
        for k in range(3):
            x=.483+.079*k
            plate('Cheek fluting',[(x,-.122+.045*k,.675-.065*k),(x+.044,-.111+.045*k,.659-.065*k),
                (.467,-.587+.024*k,.532),(.38,-.625+.02*k,.57)],1 if k!=1 else 3)
        iris=pivot('Daybreak %s'%side,'wake',(side*.34,.044,.714),
                   [pose(0,s=(1,.018,1)),pose(.31,s=(1,.025,1)),pose(.82,s=(1,1.08,1)),pose(1)],brow)
        rig=iris
        # Convex luminous eyes, tapered at both corners.
        plate('Sclera',[(.11,.027,.79),(.269,.094,.78),(.562,.131,.677),(.426,.02,.748),(.29,-.036,.762)],2,.023)
        jewel(.303*side,.036,.79,.047,.067,7)
        rig=chin
        plate('Lower lip',[(0,-.575,.76),(.342,-.55,.65),(.16,-.645,.716),(0,-.664,.729)],4,.075)
        plate('Chin chasing',[(.205,-.701,.659),(.525,-.57,.458),(.398,-.783,.535),(.151,-1.044,.48)],1)
        rig=brow
        # Ears framed by layers of filigree and gold pendants.
        plate('Temple',[(.587,.346,.632),(.91,.573,.271),(.902,-.153,.272),(.597,-.55,.412),(.653,-.13,.537)],0,.37)
        for i in range(3):
            x=.774+i*.093
            plate('Lock',[(x,.241,.384-i*.053),(x+.103,.25,.345-i*.053),
                (x+.218,-1.274+i*.218,.129-i*.04),(x+.04,-1.077+i*.223,.221-i*.04)],4 if i==1 else 1,.119)
        dial(.167,.051,.435,1,16,side*.857,.025)
        jewel(side*.857,.025,.478,.094,.164,5)
        dial(.256,.031,.331,1,20,side*1.124,-.551)
        jewel(side*1.124,-.553,.399,.094,.261,2)
        # Gold pinions fan from behind the ears. Each outer feather lags.
        spar=pivot('Horizon %s'%side,'wake',(side*.731,.029,-.22),
                  [pose(0,r=(0,side*1.03,-side*.86)),pose(.8,r=(0,-side*.028,side*.034)),pose(1)],regent)
        for i in range(7):
            a=.68-.188*i
            def feather(x,y,z):
                return (side*(.731+x*cos(a)-y*sin(a)),.03+x*sin(a)+y*cos(a),z)
            r=2.14-.145*i+.13*sin(i*pi/3)
            rig=pivot('Pinion %s %d'%(side,i),'brass',(side*.731,.029,-.22),[pose(0,r=(0,0,-side*.3*a)),pose(1,r=(0,0,side*.24*a))],spar)
            z=-.19+i*.029
            cut('Wing plate',[feather(x,y,z+q) for x,y,q in [(.09,.01,0),(.69,-.177,0),(r-.21,-.087,-.085),
                (r,.181,-.21),(1.4,.15,-.063),(.64,.103,0)]],feather(1,0,z+.151),1,.117)
            metal('Wing chasing',[feather(x,y,z+.124) for x,y in [(.48,0),(1.01,-.101),(r-.12,.089),(1.09,.046)]],0,.067)
            metal('Incision',[feather(x,y,z+.171) for x,y in [(.58,0),(1.06,-.074),(r-.32,.047),(1.06,-.026)]],2 if i%3==0 else 4,.027)
    rig=brow
    for i in range(3):
        y=.392+i*.116
        orb('Mitre',[(y,.84,.733,-.021),(y+.05,.863,.774,-.021),(y+.106,.83,.737,-.034)],1 if i==0 else 4)
    for i in range(-4,5):
        a=i*.221
        p=rotor(pi/2-a)
        r=2.251-.285*abs(i)
        rig=pivot('Ray %d'%i,'wake',p(.73,0,.43),[pose(0,(0,-.243,-.137),(0,.224*i,-.107*i),(.6,.6,.6)),pose(1)],brow)
        z=.612-.025*i*i
        cut('Diadem',[p(.581,0,z),p(.93,-.175,z-.069),p(r,0,z-.573),p(.93,.175,z-.069)],p(.967,0,z+.119),1,.127)
        cut('Enamel',[p(.737,0,z+.075),p(.986,-.105,z+.049),p(r-.12,0,z-.395),p(.986,.105,z+.049)],p(1,0,z+.162),6,.044)
        jewel(*p(.938,0,z+.178),.048,.143,2)
    rig=brow
    dial(.205,.042,.792,1,24,0,.556)
    dial(.152,.028,.806,3,20,0,.556)
    rig=pivot('Sun seed','wake',(0,.556,.807),[pose(0,s=(.1,.1,.1)),pose(1)],brow)
    jewel(0,.556,.853,.121,.189,2)

solar_court()
