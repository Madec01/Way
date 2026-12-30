"""114 m of the Rivière Basse, split into four construction yards.
+Y is up. The tramways share fixed alignment with their carriages.
Mallet A et B • frame 43 = tangent, 49 = full indentation.
"""
from mathutils import Euler

def span(index):
    label=['viaductEntry','viaductHarp','viaductArch','viaductExit'][index]
    asset(label)
    steel,cu,lit,coal,red,ice,iron,enamel=range(8)
    base=pivot('Charpente • '+label,'fixed',Z,[])
    def key(t,r=Z,d=Z,s=U):return (t,d,r,s)
    def loft(name,g,m,rings,caps=True):
        n=len(rings[0])
        f=[(n*j+i,n*j+(i+1)%n,n*(j+1)+(i+1)%n,n*(j+1)+i)
           for j in range(len(rings)-1) for i in range(n)]
        if caps:f.extend([tuple(reversed(range(n))),tuple(range(n*(len(rings)-1),n*len(rings)))])
        mesh(name,sum(rings,[]),f,m,g)
    def panel(name,g,m,poly,z,d):
        loft(name,g,m,[[(x,y,h) for x,y in poly] for h in (z-d/2,z+d/2)])
    def plate(name,g,m,x,y,z,w,h,d,c=.1):
        a,b=w/2,h/2
        k=min(a*.48,b*.48,c)
        panel(name,g,m,[(x+dx,y+dy) for dx,dy in [
            (-a+k,-b),(a-k,-b),(a,-b+k),(a,b-k),(a-k,b),(-a+k,b),(-a,b-k),(-a,-b+k)]],z,d)
    def cable(name,g,m,pts,r,n=5):
        pts=list(map(Vector,pts))
        up=Vector((0,0,1))
        rings=[]
        for i,p in enumerate(pts):
            v=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
            if abs(v.dot(up))>.97:up=Vector((1,0,0))
            b=v.cross(up).normalized()
            up=b.cross(v)
            rings.append([p+r*(up*cos(tau*j/n)+b*sin(tau*j/n)) for j in range(n)])
        if name=='Gaines • bord de rive':
            for j in [0,-1]:
                rings[j]=[(p.x,p.y,pts[j].z) for p in rings[j]]
        loft(name,g,m,rings)
    def wheel(name,g,m,c,profile,n=24):
        x,y,z=c
        loft(name,g,m,[[(x+r*cos(tau*j/n),y+r*sin(tau*j/n),z+w) for j in range(n)]
             for r,w in profile],False)
    # The thinner inner span stays just above the cable galleries underneath.
    profile=[
        [(3.2,0),(3.8,0),(2.8,-.25),(1.8,-.5),(1.45,-.76)],
        [(1.45,-.76),(1.22,-.92),(1.05,-.97),(1.23,-.83),(1.35,-.65)],
        [(1.35,-.65),(1.5,-.4),(2.4,-.14),(1.4,-.43),(1.4,-.63)],
        [(1.4,-.63),(1.05,-.84),(1.2,-.8),(2.25,-.46),(3.2,0)]
    ][index]
    path=[(w,-2.4+y,14.25-j*7.125) for j,(w,y) in enumerate(profile)]
    loft('Tablier • table de compression',base,steel,[
        [(-w,h,z),(-w+.16,h-.25,z),(w-.16,h-.25,z),(w,h,z)] for w,h,z in path])
    for s in (-1,1):
        def lip(dx,dy):return [(s*(w+dx),h+dy,z) for w,h,z in path]
        for x,y,r,m in [(-.22,-.48,.24,coal),(-.07,-.29,.138,cu),(-.07,.008,.038,lit),(-.38,.006,.02,iron)]:
            cable('Gaines • bord de rive',base,m,lip(x,y),r,6)
        for w,h,z in path[1:-1]:
            plate('Attache • traverse',base,iron,s*(w-.2),h-.37,z,.71,.85,.25)
            plate('Réflecteur',base,lit,s*(w-.2),h+.06,z,.38,.04,.22)
    for w,h,z in path[1:-1]:
        cable('Joint de dilatation',base,iron,[(-w,h,z),(0,h,z-.67),(w,h,z)],.023,4)
        plate('Caisson de torsion',base,steel,0,h-.51,z,w*2,.54,.25)
    def pier(x,z,h,w,bottom=-22):
        for factor,dy,m,d in [(1,0,steel,1.56),(.67,-.23,iron,1.66),(.38,-.6,coal,1.77)]:
            b=w*factor
            panel('Pile • bec fuselé',base,m,[(x-b,bottom),(x+b,bottom),(x+b*.54,h+dy-1),
                  (x+b*.36,h+dy),(x-b*.36,h+dy),(x-b*.54,h+dy-1)],z,d)
        plate('Chapiteau',base,cu,x,h-.79,z,1.27*w,.19,1.8)
        for j in range(5):
            plate('Bolt • feu de pile',base,lit,x,h-1.6-.42*j,z+.904,w*.26,.085,.055)
        cable('Conduite verticale',base,cu,[(x,bottom,z+.85),(x,h-.82,z+.85)],.087)
        if abs(x)>3:
            cable('Console de pile',base,steel,[(x,-8,z),(x*.61,-5,z),(0,-3.39,z)],.47,6)
            cable('Tirant',base,cu,[(x,-7.12,z+.31),(.4*x,-3.7,z+.31),(0,-3.25,z+.31)],.092)
    def machine(side,z,channel,scale):
        # The inclined striking plane and the clevis share the same local datum.
        x=4.75*side
        o=(x,.51,z)
        joint=pivot('Console inclinée • '+channel,'fixed',o,[key(0,(-.52,0,0),s=(scale,)*3)],base)
        def local(a,b,c):return (x+a,.51+b,z+c)
        def axis(name,p,poses):
            return pivot(name+' • '+channel,channel,local(*p),poses,joint)
        for s in (-1,1):
            cable('Étrier',joint,iron,[local(s*1.35,-1,-.38),local(s*1.63,.18,-.38),
                local(s*1.42,1.31,-.38),local(s*.52,2.52,.40)],.17,6)
            cable('Aigrette',joint,cu,[local(s*1.64,.18,-.24),local(s*1.42,1.31,-.24),
                  local(s*.52,2.52,.55)],.055)
        cable('Sommier',joint,steel,[local(0,-1,-.51),local(0,-3.4,-2.1)],.39,8)
        wheel('Fût • cône libre',joint,red,o,[(.05,-1.27),(.96,-1.19),(1.31,-.65),(1.31,-.18)])
        wheel('Flasque • tension',joint,cu,o,[(1.19,-.49),(1.48,-.3),(1.48,-.08),(1.39,.02),(1.19,.02),(1.19,-.49)])
        wheel('Sertissage',joint,lit,o,[(1.28,.024),(1.31,.024)])
        for k in range(12):
            a=k*pi/6
            cable('Stud • écrou',joint,iron,[local(1.37*cos(a),1.37*sin(a),h) for h in (-.58,.08)],.054)
        # Ring sections overlap slightly as the centre yields. Outer bead stays fixed.
        keys=[0,7/24,16/24,21/24,1]
        angles=[-.47,-.91,-.57,0,.052]
        for j,(inner,outer,z1,z2) in enumerate([(.001,.46,-.130,-.130),(.46,.86,-.130,-.052),(.86,1.20,-.052,0)]):
            rib=axis('Peau %d'%j,(0,0,0),[key(k,s=(1,1,.0001 if k<.875 else (k-.875)*8+.0001)) for k in keys])
            for fc in rib.animation_data.action.fcurves:
                for pt in fc.keyframe_points:pt.interpolation='LINEAR'
            wheel('Vélin tendu',rib,enamel if j else cu,o,[(inner,z1),(outer,z2)])
        rocker=axis('Balancier',(0,2.5,.4),[key(k,(a,0,0)) for k,a in zip(keys,angles)])
        for fc in rocker.animation_data.action.fcurves:
            for pt in fc.keyframe_points:
                if pt.co.x>=42.99:pt.interpolation='LINEAR'
        cable('Axe trunnion',joint,cu,[local(-.66,2.5,.4),local(.66,2.5,.4)],.177,10)
        cable('Manche',rocker,coal,[local(0,0,.4),local(0,3.54,.4)],.124,8)
        for s in (-1,1):
            cable('Bielle • fourche',rocker,cu,[local(.15*s,.41,.4),local(.24*s,2.5,.4),
                  local(.15*s,3.5,.4)],.067)
        wheel('Maillet • patin',rocker,red,local(0,0,.4),
              [(.001,-.39999),(.085,-.39999),(.263,-.29),(.389,-.129),(.398,.112),(.29,.299),(.1,.38),(.001,.38)],16)
        wheel('Maillet • cercle',rocker,cu,local(0,0,.4),[(.395,-.07),(.41,-.04),(.41,.058),(.395,.08)],16)
        plate('Contrepoids',rocker,cu,*local(0,3.41,.4),.84,.49,.61)
        # Sliding drawbar driven by a crank pin. Follower shares the pin's y-coordinate.
        pin=[(3.41-.91*(1-cos(a)),.4+.91*sin(a)) for a in angles]
        shoe=axis('Coulisse',(0,3.41,.4),[key(k,d=(0,b-3.41,0)) for k,(b,c) in zip(keys,pin)])
        cable('Axe excentré',rocker,iron,[local(0,3.41,.4),local(.59,3.41,.4)],.068)
        for s in (-1,1):
            cable('Guide coulissant',shoe,cu,[local(.55,3.41+s*.095,v) for v in (-.54,.65)],.04)
        cable('Tige de levage',shoe,iron,[local(.55,3.41,-.54),local(.55,4.27,-.54)],.077)
        plate('Lest serti',shoe,red,*local(.55,4.15,-.54),.45,.42,.49)
        cable('Guide fixe',joint,steel,[local(.55,2.55,-.54),local(.55,3.12,-.54)],.144)
        cable('Console guide',joint,steel,[local(.55,2.55,-.54),local(.55,2.55,.4)],.14)
    def line(z,y,channel,direction,slope):
        # Rigid wagons and their shared bogie ride an inclined straight rail.
        a=math.atan(slope)
        guide=pivot('Quai • '+channel,'fixed',(0,y,z),[key(0,(0,0,a))],base)
        vehicle=pivot('Métro • '+channel,channel,(0,y,z),
                      [key(j/24,d=(direction*(-16+32*j/24),0,0)) for j in range(25)],guide)
        for h,m,r in [(0,iron,.15),(.10,cu,.069),(-.16,lit,.029)]:
            cable('Voie suspendue',guide,m,[(-19,y+h,z),(19,y+h,z)],r,6)
        for s in (-1,1):
            for wall in (-1,1):
                plate('Gare • jupe de quai',guide,steel,s*16,y+.23,z+wall*.68,5.64,1.43,.17)
            plate('Gare • verrière',guide,iron,s*16,y+.94,z,5.82,.21,1.52)
            plate('Gare • radier',guide,iron,s*16,y-.37,z,5.66,.25,1.49)
            for k in range(7):
                plate('Gare • guichet',guide,lit,s*(13.9+.68*k),y+.22,z+.79,.51,.19,.09)
            plate('Frise du quai',guide,cu,s*16,y+.74,z+.73,5.67,.18,.18)
            cable('Porteur du métro',guide,iron,[(s*16,y-.37,z),(s*16,y-15,z)],.6,8)
            cable('Cantilever',guide,steel,[(s*16,y-4,z),(s*10,y-.2,z)],.25)
        for j in (-1,0,1):
            x=j*1.41
            plate('Rame • cabine',vehicle,red,x,y+.409,z,1.395,.50,.56)
            plate('Toiture',vehicle,enamel,x,y+.61,z,1.25,.142,.5)
            plate('Pare-brise',vehicle,coal,x,y+.449,z+.285,1.31,.225,.02)
            for k in (-2,-1,0,1,2):
                plate('Baie voyageur',vehicle,lit,x+.241*k,y+.45,z+.308,.163,.144,.024)
    def harp(s,h,z,anchors):
        # Paired lengths rotate about their ferrules, compensating the moving knot
        # by a small axial extension. Both terminal points remain exactly fixed.
        for j,(w,y,v) in enumerate(anchors):
            a=Vector((s*3.93,h-.41*j,z))
            b=Vector((s*3.03,y-.11,v))
            # Outrigger below the paving avoids sending a stay across the sightline.
            cable('Poutrelle de rive',base,iron,[(s*(w-.34),y-.21,v),b],.149)
            cable('Tirant de console',base,cu,[(s*(w-.34),y-.63,v),b],.078)
            d=(a+b)*.5
            for k,p in enumerate((a,b)):
                vec=d-p
                spin=vec.to_track_quat('Z','Y')
                peg=pivot('Harpe • olive fixe', 'fixed', p, [key(0,spin.to_euler())],base)
                poses=[]
                for l in range(25):
                    t=l/24
                    amp=(t-.5)*.24*math.exp(-j*.14)
                    angle=(2*k-1)*math.atan2(amp,vec.length)
                    poses.append(key(t,(0,angle,0),s=(1,1,1/cos(angle))))
                # Paired tracking frames look in opposite directions.
                shaft=pivot('Harpe • brin', 'harpPhase', p, poses,peg)
                cable('Hauban • acier filé',shaft,lit if j%3==0 else cu,
                    [p,p+Vector((0,0,vec.length))],.041 if j%3 else .05)
                cable('Ferrule',peg,iron,[p,p+Vector((0,0,.32))],.116,7)
    if index==0:
        pier(-4.75,-1.7,-2.20,1.72)
        pier(4.75,-10,-2.2,1.76)
        machine(-1,-1.7,'malletA',1.08)
        machine(1,-10,'malletB',.91)
        for s in (-1,1):
            panel('Culée',base,steel,[(s*x,y) for x,y in [(2.81,-18),(5.92,-18),(4.13,-1.31),(3.1,-1.72)]],10,2.1)
            for x,h in [(3.54,.65),(4.12,-.15)]:
                plate('Parapet • entrée',base,cu,s*x,h-2.37,10,.39,1.51,1.92)
            cable('Poutre cintrée',base,iron,[(s*4,-9,10),(s*4,-5,7),(s*3.8,-3.75,4),(s*2.7,-3.3,1)],.39)
    elif index==1:
        for s in (-1,1):
            z=4*s
            pier(s*4.2,z,7.8,1.22)
            cable('Foudre',base,cu,[(s*4.2,7,z),(s*4.2,9,z)],.13,7)
            plate('Balise',base,lit,s*4.2,8.35,z,.43,.28,.4)
            harp(s,6.6,z,[(1.23,-3.28,-8.7*s),(1.2,-3.25,-5*s),(1.1,-3.35,-1*s), (1.3,-3.23,9.3*s),(1.4,-3.2,12.4*s)])
        line(-10.6,-6.2,'shuttlePhase',-1,.06)
    elif index==2:
        for s in (-1,1):
            pier(s*4.75,0,-2.22,1.62)
            # Deep open spandrels. The upper chord rises beyond the oval portal.
            for j in range(2):
                k=-1.05-.69*j
                path=[(s*x,y,k) for x,y in [(6,-7.2),(6.64,-2.8),(6.72,.8),(6.48,3.54),(5.75,4.87),(4.31,5.87),(2.6,6.42),(.84,6.71),(0,6.75)]]
                cable('Grande arche • membrure',base,steel if j else cu,path,.48 if j else .29,8)
                cable('Filet de lumière',base,lit,[(x,y,z+.28) for x,y,z in path],.054)
            for i,(x,y) in enumerate([(7.2,6.59),(6.51,7.46),(5.82,7.9),(5.13,7.05)]):
                plate('Épine • sommier',base,iron,s*x,(y-2.4)/2,-2.05,.63,y+2.4,1.5)
                for k in range(2):
                    plate('Éclat de flèche',base,cu if k else lit,s*(x+.11-.22*k),y-.83,-1.24,.099,1.42,.09)
            for j in range(4):
                plate('Sommiers • joints',base,cu,s*6.2,j*2.36-1.6,-2.06,2.94,.26,1.89)
            cable('Contrefort',base,iron,[(s*7.2,-2.4,-2.1),(s*5.2,-7,0)],.41)
            cable('Demi cintre',base,cu,[(s*5,-14,0),(s*4,-9,4),(s*3,-6,9),(s*1.35,-3.7,14)],.28)
        machine(-1,0,'malletA',1.16)
        # Complementary reed resonator. A fork drives the fluted pressure plate.
        for s in (-1,1):
            cable('Cadre de xylophone',base,cu,[(4.75+s*1.5,-2.8,0),(4.75+s*1.51,2,0),(4.75,4.17,0)],.17,7)
        for k in range(-3,4):
            x=4.75+k*.39
            h=3.62-.42*abs(k)
            reed=pivot('Lame • soufflet','malletB',(x,-1.63,.18),
               [key(0),key(.30,(.18,0,0)),key(.875),key(1,(-.078*(1-.18*abs(k)),0,0))],base)
            plate('Lame • acier',reed,iron,x,h/2-1.63,.18,.36,h,.32)
            plate('Lame • chanfrein',reed,cu,x,h/2-1.57,.35,.27,h-.2,.037)
            plate('Lame • soudure',reed,lit,x,h-1.9,.38,.16,.28,.03)
        cable('Axe de frappe',base,steel,[(3.19,-1.63,.18),(6.35,-1.63,.18)],.235,8)
        line(-8,-5.24,'trainPhase',1,-.027)
    else:
        for s in (-1,1):
            pier(4.1*s,-9,-2.4,1.74)
            for k,r in enumerate([4.34,4.7,5.06]):
                z=-13.92+.36*k
                outline=[(s*r*cos(a*pi/20),.26+r*sin(a*pi/20),z) for a in range(-5,11)]
                cable('Collecteur • ogive',base,[cu,iron,cu][k],[(1.11*s,-2.8,13.97),
                    (1.28*s,-2.82,3),(1.87*s,-2.72,-6),(2.56*s,-2.44,-10)]+outline,.127,8)
            cable('Descente • desserte',base,iron,[(s*2.81,-4.12,12),(s*3.4,-4.53,7),
                (s*5,-6,3),(s*7,-9,0),(s*14,-18,-8)],.211)
            plate('Console de desserte',base,iron,s*2,-4.2,11.87,2.34,.4,.59)
for section in range(4):span(section)
