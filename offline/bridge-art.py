"""Half-bay of the Aeolian viaduct. +Y up, +Z near camera. Pitch 16 metres."""
def aeolian():
    asset('bridge')
    centre=Vector((5.65,2,0))
    O=(0,0,0)
    one=(1,1,1)
    def key(t,r=O,d=O,s=one):
        return (t,d,r,s)
    pier=pivot('Pont • chevet','bass',O,[])
    drum=pivot('Taiko • berceau','bass',centre,[key(0,(0,-.53,0))],pier)
    def rig(name,channel,c,keys,parent=drum):
        return pivot(name,channel,centre+Vector(c),keys,parent)
    # All parts below are authored relative to the drum axis until the harp.
    grouped={}
    def emit(owner,material,verts,faces):
        v,f=grouped.setdefault((owner,material),([],[]))
        n=len(v)
        v.extend(centre+Vector(p) for p in verts)
        f.extend(tuple(n+i for i in face) for face in faces)
    def extrusion(owner,m,rings,n,cap=True):
        f=[]
        for j in range(len(rings)-1):
            for i in range(n):
                a=j*n+i;b=j*n+(i+1)%n
                f.append((a,b,b+n,a+n))
        if cap:
            f.extend([tuple(reversed(range(n))),tuple(range((len(rings)-1)*n,len(rings)*n))])
        emit(owner,m,[v for ring in rings for v in ring],f)
    def pipe(owner,m,path,r,n=5):
        pts=list(map(Vector,path))
        axis=Vector((0,0,1))
        rings=[]
        for i,p in enumerate(pts):
            tangent=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
            if abs(axis.dot(tangent))>.97:axis=Vector((1,0,0))
            cross=tangent.cross(axis).normalized()
            axis=cross.cross(tangent)
            rings.append([p+r*(axis*cos(tau*j/n)+cross*sin(tau*j/n)) for j in range(n)])
        extrusion(owner,m,rings,n)
    def rail(owner,m,a,b,r,n=5):
        pipe(owner,m,[a,b],r,n)
    def profile(owner,m,outline,n=28):
        extrusion(owner,m,[[(r*cos(tau*i/n),r*sin(tau*i/n),z) for i in range(n)] for r,z in outline],n,False)
    def slab(owner,m,xy,z,d):
        extrusion(owner,m,[[(x,y,h) for x,y in xy] for h in [z-d,z]],len(xy))
    def box(owner,m,x,y,z,w,h,d):
        slab(owner,m,[(x-w,y-h),(x+w,y-h),(x+w,y+h),(x-w,y+h)],z+d,2*d)
    # Split A-frame. The shell hangs from opposing trunnions in the opening.
    for sign in (-1,1):
        outline=[(1.71,-4.3),(2.28,-4.3),(2.28,-2.14),(2.04,-.73),
                 (2.04,1.77),(1.21,3.54),(.72,3.54),(1.59,1.59),(1.59,-1.34)]
        slab(drum,0,[(sign*x,y) for x,y in outline],-.42,.98)
        slab(drum,6,[(sign*x,y) for x,y in [(1.74,-4.3),(2.24,-4.3),(2.24,-2.4),(1.74,-1.49)]],-.38,.05)
        for x,m in [(1.67,1),(1.92,5)]:
            pipe(drum,m,[(sign*(x+.22),-4.1,-.38),(sign*(x+.22),-2.25,-.38),
                         (sign*x,-.88,-.38),(sign*x,1.52,-.38),(sign*(x-.87),3.38,-.38)],.034)
        rail(drum,1,(sign*1.3,0,-.63),(sign*1.71,0,-.63),.23,8)
        for j in range(4):
            box(drum,2,sign*1.9,-3.86+j*.2,-.33,.092,.028,.016)
    box(drum,0,0,-2.67,-1.11,1.7,.73,.38)
    for k in range(6):
        box(drum,6,0,-3.28+k*.24,-.63,1.57,.074,.1)
        box(drum,5 if k%3 else 2,0,-3.28+k*.24,-.525,1.12,.012,.008)
    box(drum,0,0,3.52,-.96,1.36,.22,.71)
    box(drum,1,0,3.5,-.206,1.19,.064,.045)
    # Lacquered resonator with two cast hoops and 14 tensioning rods.
    profile(drum,4,[(1.31,-1.51),(1.43,-1.08),(1.43,-.61),(1.29,-.07)])
    for z in (-1.43,-.085):
        profile(drum,1,[(1.27,z-.1),(1.49,z-.1),(1.53,z-.04),(1.53,z+.07),
                        (1.45,z+.137),(1.27,z+.137),(1.27,z-.1)])
    profile(drum,3,[(1.32,-1.492),(.001,-1.492)])
    profile(drum,5,[(1.42,.054),(1.344,.054)])
    for j in range(14):
        a=tau*j/14
        x,y=1.48*cos(a),1.48*sin(a)
        rail(drum,6,(x,y,-1.34),(x,y,-.15),.041)
        rail(drum,0,(x*.96,y*.96,.04),(x*.96,y*.96,.096),.072,6)
    # Local surface has a fixed outer seam at z=.025. The middle reaches
    # z=−.055 at maximum compression. Both faces meet the pad tangent there.
    skin=rig('Taiko • peau','skin',(0,0,.025),[key(0,s=(1,1,.08)),key(1)])
    profile(skin,7,[(1.284,.025),(.99,.025),(.48,-.031),(.316,-.055)])
    profile(skin,4,[(.316,-.055),(.002,-.055)],20)
    profile(skin,1,[(.46,-.03),(.41,-.038)],20)
    # The beater is a balanced lever. Its pin is outboard of the skin.
    pin=(-1.45,1.55,.243)
    rail(drum,6,(-1.45,1.55,-.58),pin,.13,8)
    rail(drum,1,(-1.68,1.55,.243),(-1.24,1.55,.243),.16,10)
    hammer=rig('Taiko • balancier','hammer',pin,[
        key(0,(-.76,0,0)),key(.26,(-.88,0,0)),key(.62,(-.67,0,0)),key(1)])
    rail(hammer,1,(-1.97,2.1,.243),(0,0,.243),.085,8)
    rail(hammer,3,(-2,2.13,.243),(-1.78,1.9,.243),.188,8)
    rail(hammer,8,(-2.01,2.14,.243),(-1.98,2.11,.243),.191,8)
    profile(hammer,3,[(.001,-.055),(.222,-.055),(.31,.041),(.31,.386),(.22,.476),(.001,.476)],16)
    profile(hammer,1,[(.315,.166),(.315,.331)],16)
    profile(hammer,2,[(.32,.201),(.32,.23)],16)
    # Deck. The next bay continues at +/-8 m, with a 10 cm expansion joint.
    for x,w,y in [(-1.56,.35,-4.33),(.02,1.24,-4.41),(1.87,.52,-4.34)]:
        box(pier,0,x,y,0,w,.23,7.95)
        box(pier,5,x,y+.237,0,w*.31,.012,7.95)
    for z in [-6,-3,3,6]:
        box(pier,6,.45,-4.78,z,2.42,.156,.23)
    # Pylon ascends through the suspended nut. Its leading edge directs
    # the light up into the overhead tuning rail. The main stay lifts
    # towards the peak and continues down to the next half-span.
    slab(pier,0,[(-.84,3.74),(.89,3.74),(.68,7.13),(.23,10.03),(-.49,8.35)],-.44,1.04)
    slab(pier,1,[(-.63,4.14),(.45,4.14),(.28,6.65),(-.4,8.25)],-.396,.054)
    slab(pier,3,[(-.44,4.26),(.27,4.26),(.12,6.42),(-.33,7.76)],-.332,.071)
    rail(pier,5,(-.17,4.46,-.29),(-.2,6.8,-.29),.045)
    for j in range(3):
        box(pier,2,-.06,5.63+.29*j,-.23,.22-.04*j,.041,.018)
    # Triangular string fans line the length of the deck. The outriggers
    # are entirely outside the counterweight's swept radius.
    rail(pier,6,(.43,7.9,0),(1.98,7.9,0),.18)
    for sign in [-1,1]:
        def station(z):
            return (1.94,1.85+6.05*((7.92-z)/7.92)**2,sign*z)
        pipe(pier,1,[station(.8*j) for j in range(10)]+[station(7.92)],.133,7)
        for i in range(6):
            end=station(2.94+.94*i)
            rail(pier,0,(end[0],-4.1,end[2]),end,.057,4)
            rail(pier,5,(end[0]-.053,-4.06,end[2]),(end[0]-.053,end[1],end[2]),.019,4)
        for i in range(5):
            z=sign*(3.23+i*1.11)
            low=(-1.4,-4.08,z)
            # Upper strings run above the working parts in plan.
            high=(.26,6.74-i*.27,-1.58 if sign<0 else -.28)
            if sign>0 and i<2:continue
            mid=(.28,3.89,z*.78)
            pipe(pier,1,[high,mid],.049)
            pipe(pier,5,[mid,low],.024)
            box(pier,1,-1.41,-3.99,z,.095,.134,.137)
    # Cantilever harp opens across the skyline. Ribs pivot upwards into the
    # furled position; the shorter high strings lead the rest of the fan.
    for j in range(3):
        z=-1.05+(j-1)*.84
        post=(-.74,6.76+j*.26,z)
        rail(pier,6,post,(.2,post[1],z),.15,8)
        arm=rig('Harp • frame %d'%j,'deploy',post,[
            key(0,(0,0,-.84)), key(.3+.23*j,(0,0,-.56)),key(1,(0,0,-.025))],pier)
        xy=[(-.74,4.6),(-1.08,4.6),(-2.78,5.48),(-5.41,5.96),(-5.41,6.29),(-2.7,5.85),(-.74,5.32)]
        slab(arm,0,[(x,y+j*.26) for x,y in xy],z+.15,.3)
        pipe(arm,5 if j==1 else 1,[(x,y+j*.26,z+.16) for x,y in xy[:4]],.047)
        rail(arm,1,(-.74,6.76+j*.26,z),(-5.29,6.21+j*.26,z),.11)
        rail(arm,0,(-.84,5.09+j*.26,z),(-.84,6.79+j*.26,z),.146)
        for i in range(6):
            x=-1.12-i*.68
            y0=4.88+.52*min(1.73,i*.68)+.17*max(0,i*.68-1.73)+j*.26
            y1=6.7-i*.081+j*.26
            ax=rig('Harp • string %d %d'%(j,i),'strings' if j!=2 else 'pitch',(x,y0,z),
                   [key(0),key(.46,(0,.18,0)),key(1,(0,-.24,0))],arm)
            # Axial pivot keeps both fixtures tied to the frame.
            pipe(ax,2 if j==1 else 6,[(x,y0,z),(x-.064,(y0+y1)/2,z),(x,y1,z)],.029)
    for (rigid,material),(v,f) in grouped.items():
        mesh('Aeolian • 16m',v,f,material,rigid)
aeolian()
