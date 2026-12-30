"""Ibis of the eclipse. Rest coordinates in the sacred builder's X/Y image plane."""
def phoenix():
    asset('bird')
    one = (1,1,1)
    zero = (0,0,0)
    # The body dips on the turn and rises as the next vault comes into view.
    path = pivot('Ibis • soar', 'flight', zero, [
        (0,(-5,-.4,0),(.14,.46,-.44),one),
        (.22,(-3.1,.62,0),(-.17,.35,-.21),one),
        (.50,(0,.23,0),(.09,.07,.07),one),
        (.76,(2.75,-.13,0),(.14,.24,.31),one),
        (1,(5,.90,0),(-.27,.55,.44),one)])
    chest = pivot('Ibis • keel','wing',zero,[
        (0,(0,-.08,0),(.055,0,0),one),
        (.42,(0,.105,0),(-.07,0,0),one),
        (.75,zero,zero,one),
        (1,(0,-.08,0),(.055,0,0),one)],path)
    tail = pivot('Ibis • train','wing',(0,-.23,-.17),[
        (0,zero,(-.05,0,.065),one),
        (.5,zero,(.19,0,-.055),one),
        (1,zero,(-.05,0,.065),one)],chest)

    batches = {}
    def part(r,m,v,f):
        verts,faces = batches.setdefault((r,m),([],[]))
        offset=len(verts)
        verts.extend(tuple(a) for a in v)
        faces.extend(tuple(offset+i for i in loop) for loop in f)

    def skin(r,m,rows):
        n=len(rows[0])
        v=[p for row in rows for p in row]
        f=[tuple(range(n))[::-1],tuple(range(len(v)-n,len(v)))]
        for j in range(len(rows)-1):
            for i in range(n):
                a=j*n+i;b=j*n+(i+1)%n
                f.append((a,b,b+n,a+n))
        part(r,m,v,f)

    def jewel(r,m,c,w,h,d):
        x,y,z=c
        part(r,m,[(x,y+h,z),(x-w,y,z),(x,y-h,z),(x+w,y,z),(x,y,z+d),(x,y,z-d)],
             [(i,(i+1)%4,4) for i in range(4)]+[((i+1)%4,i,5) for i in range(4)])

    def rivet(r,x,y,z,w):
        def disk(m,layers):
            skin(r,m,[[(x+rad*w*cos(i*tau/16),y+rad*w*sin(i*tau/16),z+off*w)
                       for i in range(16)] for rad,off in layers])
        disk(1,[(1,-.8),(1,0),(.86,.13)])
        disk(3,[(.75,.12),(.75,.23)])
        disk(5,[(.51,.22),(.27,.44)])
        for i in range(4):
            a=i*pi/2
            jewel(r,2,(x+.86*w*cos(a),y+.86*w*sin(a),z+.12*w),.09*w,.09*w,.09*w)

    def quill(r,m,start,control,tip,w,vein=1,detail=False):
        # Cambered hammered sheet, chasing down its ridge and a gemstone set in the vane.
        a,b,c=map(Vector,(start,control,tip))
        def curve(t):
            return a*(1-t)**2+b*2*t*(1-t)+c*t*t
        def lateral(t):
            d=(b-a)*(1-t)+(c-b)*t
            return Vector((-d.y,d.x,0)).normalized()
        out=Vector((0,0,1))
        rows=[]
        for t,width in [(0,.25),(.22,.79),(.48,1),(.78,.53),(1,.008)]:
            p=curve(t)
            v=lateral(t)*w*width
            h=w*(.50-.28*t)
            rows.append([p-v,p+out*(h*.22),p+v,p+out*h])
        skin(r,m,rows)
        # Gold wire snakes along the feather ridge. Keep its relief visible in profile.
        rows=[]
        for t,width in [(0,.17),(.22,.10),(.48,.16),(.78,.09),(1,.005)]:
            v=lateral(t)*width*w
            p=curve(t)+out*w*(.51-.28*t)
            rows.append([p-v,p+v,p+out*w*.065])
        skin(r,vein,rows)
        if detail:
            p=curve(.49)+out*w*.48
            v=lateral(.49)*w*.53
            part(r,5,[curve(.36)+out*w*.46,p-v,curve(.71)+out*w*.40,p+v,p+out*w*.39],
                 [(i,(i+1)%4,4) for i in range(4)])

    for s in (-1,1):
        a=pivot('Ibis • humerus %d'%s,'wing',(s*.17,.01,.03),[
            (t,zero,(0,s*angle*.32,s*angle),one)
            for t,angle in [(0,.29),(.19,.12),(.44,-.43),(.69,-.19),(.90,.23),(1,.29)]],chest)
        wrist=pivot('Ibis • greater hand %d'%s,'wing',(s*1.04,.36,.02),[
            (t,zero,(0,-s*angle*.14,s*angle),one)
            for t,angle in [(0,.04),(.22,.20),(.47,.02),(.65,-.25),(.83,-.12),(1,.04)]],a)
        # The outer hand fans up into long sickles. The inner bronze coverts close
        # the hinge gap through the full delayed downstroke of the primary vanes.
        for i in range(10):
            t=i/9
            x=3-1.6*t**1.55
            y=1.28-2.7*t+.85*t*t
            quill(wrist,[4,0,6,0][i%4],(s*(1.09-.12*t),.41-.33*t,-.09),
                  (s*(2.08-.64*t),.31-.53*t,-.21+.12*t),
                  (s*x,y,-.55+.18*t),.156-.04*t,1 if i else 2,i%2==0)
        for i in range(7):
            t=i/6
            quill(a,[1,0,4][i%3],(s*(.87-.67*t),.33-.31*t,.065),
                  (s*(1.37-.88*t),.03-.25*t,.035),
                  (s*(1.52-1.19*t),-.52-.25*t,-.11),.154-.05*t,1)
        for i in range(5):
            t=i/4
            quill(wrist,4,(s*1.01,.36,.09),(s*1.61,.39-.3*t,.24),
                  (s*(2.26-.85*t),.63-.85*t,-.13),.128,2 if i==0 else 1)
        quill(a,0,(s*.06,.035,.16),(s*.56,.42,.18),(s*1.32,.42,.085),.216,1,True)
        quill(a,1,(s*.08,.20,.11),(s*.69,.48,.12),(s*1.21,.63,.03),.077,2)
        rivet(a,s*1.04,.36,.22,.179)
        rivet(chest,s*.264,.04,.304,.101)
        # Fan of narrow streamers behind the armoured ribs.
        for i in range(3):
            quill(tail,[0,4,6][i],(s*.06,-.10,-.18),(s*.11,-.97+.16*i,-.88),
                  (s*(.40+.33*i),-1.49+.21*i,-1.28),.129,1,True)
        for i in range(3):
            quill(chest,4,(s*.30,.02-.128*i,.21),(s*.225,-.16-.156*i,.30),
                  (s*.005,-.32-.155*i,.25),.094-.01*i,1)
        # Plume, golden scimitar brow and inset turquoise eyes.
        for i in range(3):
            quill(chest,[1,6,4][i],(s*.08,.41,.42),(s*(.25+.06*i),.62,.26),
                  (s*(.32+.16*i),1.04-.16*i,.06),.078,1)
        quill(chest,3,(s*.04,.29,.715),(s*.15,.36,.729),(s*.31,.53,.53),.086)
        quill(chest,5,(s*.05,.32,.771),(s*.13,.33,.79),(s*.223,.415,.703),.037,5)
        quill(chest,1,(s*.028,.374,.774),(s*.16,.47,.698),(s*.39,.56,.47),.062,2)
        quill(chest,1,(s*.21,.41,.53),(s*.25,.19,.59),(s*.11,.07,.55),.061)
    quill(tail,1,(0,-.15,-.17),(0,-1.23,-1.23),(0,-1.82,-1.63),.18,2,True)

    def body(m,profile):
        skin(chest,m,[[(rx*cos(i*tau/12),y,z+rz*sin(i*tau/12)) for i in range(12)]
                      for y,z,rx,rz in profile])
    body(0,[(-.65,-.22,.044,.09),(-.32,0,.221,.209),(.01,.12,.324,.24),
            (.20,.26,.23,.183),(.32,.44,.17,.149)])
    body(4,[(.085,.46,.075,.088),(.27,.494,.24,.223),(.44,.496,.217,.236),
            (.555,.48,.141,.161),(.61,.39,.025,.048)])
    body(1,[(.025,.99,.009,.012),(.185,.913,.053,.079),(.274,.799,.109,.108),
            (.33,.727,.049,.067)])
    jewel(chest,1,(0,.498,.726),.081,.14,.031)
    jewel(chest,8,(0,.499,.757),.043,.093,.025)
    jewel(chest,1,(0,-.189,.40),.127,.254,.067)
    jewel(chest,5,(0,-.184,.455),.079,.189,.061)
    for (rig,m),(v,f) in batches.items():
        mesh('Ibis • repoussé',v,f,m,rig)
phoenix()
