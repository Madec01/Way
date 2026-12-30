"""Avenue des résonances. Anchors are on the pavement, the street looks at +Z.
Masonry is drawn in horizontal sections. Cylinders, pipes and cones all have
their own transverse profiles. The tower depth includes its pneumatic travel.
"""

def joint(name, control, origin, move=Z, turn=Z, swell=U, parent=None):
    return pivot(name,control,origin,[(0,Z,Z,U),(1,move,turn,swell)],parent)

def loft(name,sections,mat,g,cap=True,b=0):
    n=len(sections[0])
    faces=[]
    for j in range(len(sections)-1):
        for i in range(n):
            a=n*j+i
            c=n*j+(i+1)%n
            faces.append((a,c,c+n,a+n))
    if cap:
        h=n*(len(sections)-1)
        faces.extend([tuple(reversed(range(n))),tuple(range(h,h+n))])
    return mesh(name,[v for s in sections for v in s],faces,mat,g,b)

def stack(name,x,z,levels,m,g):
    sections=[]
    for y,w,d,cut in levels:
        sections.append([(x+a,y,z+b) for a,b in (
            (w,d-cut),(w,-d+cut),(w-cut,-d),(-w+cut,-d),
            (-w,-d+cut),(-w,d-cut),(-w+cut,d),(w-cut,d))])
    loft(name,sections,m,g)

def prism(name,x,y,z,w,h,d,m,g):
    a=w/2;b=h/2
    loft(name,[[(x+dx,y+dy,u) for dx,dy in [(-a,-b),(a,-b),(a,b),(-a,b)]]
               for u in (z-d/2,z+d/2)],m,g)

def cutout(name,path,z,d,m,g,b=0):
    loft(name,[[(x,y,j) for x,y in path] for j in (z-d,z)],m,g,b=b)

def tube(name,path,r,m,g,n=6):
    pts=list(map(Vector,path))
    normal=Vector((0,0,1))
    sections=[]
    for i,pt in enumerate(pts):
        axis=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
        if abs(axis.dot(normal))>.97:normal=Vector((1,0,0))
        u=normal.cross(axis).normalized()
        normal=axis.cross(u)
        sections.append([pt+r*(u*cos(tau*j/n)+normal*sin(tau*j/n)) for j in range(n)])
    loft(name,sections,m,g)

def lathe(name,x,y,rows,m,g,n=32):
    loft(name,[[(x+r*cos(tau*j/n),y+r*sin(tau*j/n),z) for j in range(n)]
               for r,z in rows],m,g,False)

def plinth(g):
    stack('Radier • puits de service',0,-.55,[(-13,3.98,2.4,.74),(-1.3,3.64,2.24,.5),
        (-.52,4.27,2.44,.55),(-.12,4.27,2.44,.55),(.05,4.15,2.44,.55)],0,g)
    stack('Balcon • reflux',0,-.31,[(-.47,4.32,2.56,.54),(-.29,4.32,2.56,.54)],1,g)
    for s in (-1,1):
        # Coupling face of the urban main at (±4, .75, 0)
        tube('Col de distribution',[(s*4,.75,0),(s*3.25,.75,0),(s*3.25,.75,1.98),
             (s*2.85,.75,2.38),(s*1.25,.75,2.38),(.96*s,1.04,2.38),(.86*s,1.12,2.38),(.86*s,1.12,.71)],.128,1,g,8)
        tube('Bride du collecteur',[(s*3.86,.75,0),(s*4,.75,0)],.23,6,g,8)
        for k in range(3):
            prism('Poutre de fondation',s*(.55+k*1.17),-6.8,1.76,.21,12.4,.24,6,g)
            for i in range(4):
                prism('Hublot sous galerie',s*(.94+k*1.17),-1.6-i*1.2,1.845,.35,.17,.1,2 if (i+k)%3 else 3,g)

def galleries(g,w,z,h,bay):
    # The emergency gallery continues around each blind façade. The width
    # of each pilaster follows the setback of its building.
    for side in (-1,1):
        for j in range(3):
            x=(w+.03)*side
            mid=z-.42*j
            prism('Renfoncement de façade',x,h*.5+.17,mid,.13,h,.33,3,g)
            for i in range(7):
                lamp=(2*i+j+bay)%7 in (0,1)
                prism('Fenêtre en retour',x+.054*side,h*(i+1)/8+.17,mid,.095,.34,.206,2 if lamp else 6,g)
        corner=w+.22
        tube('Montée principale',[(side*3.48,.75,-.08),(side*3.48,.75,z-1.09),
            (side*corner,1.51,z-1.09),(side*corner,h-1.62,z-1.09),(side*(w-.61),h-.91,z-1.09)],.101,1,g)
        for k in range(2):
            y=(.42+k*.47)*h
            prism('Coursive',side*(w+.15),y,z-.42,.46,.12,1.49,0,g)
            prism('Filet de coursive',side*(w+.37),y+.02,z-.42,.044,.069,1.52,1,g)
    for k in range(-2,3):
        x=k*.91
        prism('Arrière-scène',x,h*.46,-2.974,.75,h*.85,.044,3,g)
        for j in range(4):
            prism('Lanterneau de service',x,h*.22+j*.89,-2.995,.51,.22,.009,2 if (k+j+bay)%4==0 else 6,g)

def speaker(frame,r,style):
    # The folded outer suspension deforms by scaling its depth from a
    # fixed rim. Its throat follows the piston at the same displacement.
    def radial(label,rows,m,rig,n=28):
        lathe(label,0,4,[(a*r,z) for a,z in rows],m,rig,n)
    radial('Caisson de décompression',[(.001,.75),(1.14,.75),(1.14,1.78),(1.03,1.9)],0,frame)
    radial('Usinage • jonc biseauté',[(1.14,1.78),(1.13,1.94),(1.07,2.02),(1.03,1.9)],1,frame)
    radial('Sillon ambré',[(1.028,1.9),(.985,1.9)],2,frame)
    flex=joint('Ressort de suspension','coil',(0,4,1.90),swell=(1,1,1.78),parent=frame)
    radial('Soufflet • caoutchouc',[(.985,1.9),(.932,1.93),(.887,1.85),(.858,1.88),(.826,1.65)],3,flex)
    cone=joint('Chambre de pression','coil',(0,4,1.65),(0,0,-.195),parent=frame)
    radial('Pavillon • membrane',[(.826,1.65),(.67,1.42),(.35,1.19),(.24,1.16)],style,cone)
    radial('Bague de bobine',[(.35,1.20),(.29,1.27),(.23,1.27)],1,cone)
    radial('Bobine • pilote',[(.23,1.27),(.17,1.43),(.001,1.51)],6,cone)
    radial('Champ de bobine',[(.39,1.23),(.36,1.21)],2,cone)
    for j in range(12):
        a=tau*j/12
        x,y=1.106*r*cos(a),4+1.106*r*sin(a)
        tube('Bolt • fixation',[(x,y,1.96),(x,y,2.047)],.05,3,frame,5)

def steeple(g,style):
    # Five claddings with recessed light wells and a receding roof.
    for j in range(5):
        h=[6.7,10.5,13.2,15.8,17.1,17.95][j]
        end=[10.5,13.2,15.8,17.1,17.95][j]
        w=[3.56,2.76,1.92,1.32,.68][j]
        d=[2.5,2.22,1.9,1.42,.88][j]
        stack('Attique • retrait '+str(j),0,-.39,[(h,w,d,.38),(end,w,d,.38)],style if j%2==0 else 0,g)
        stack('Larmier',0,-.39,[(end-.16,w,d,.38),(end,w+.08,d+.08,.38)],1,g)
        for k in range(-int(w),int(w)+1):
            prism('Trumeau',k*.84,(h+end)/2,d-.35,.15,end-h,.18,0,g)
            for i in range(int((end-h)*1.8)):
                prism('Loge',k*.84+.25,h+.3+i*.55,d-.38,.26,.23,.05,2 if (j*7+k*3+i)%5<2 else 3,g)
        for s in (-1,1):
            for i in range(3):
                prism('Meneau',w*s,(h+end)/2,-1+i*.7,.16,end-h,.23,1 if i==0 else 6,g)
    tube('Antenne',[(0,17.94,0),(0,21.6,0)],.08,1,g)
    tube('Feu aérien',[(0,21.45,0),(0,21.77,0)],.13,8,g)

def terrace():
    asset('terrace')
    g=pivot('Maison des basses','bass',Z,[])
    plinth(g)
    stack('Bunker',0,-1.08,[(0,3.78,1.92,.34),(6.72,3.78,1.92,.34)],0,g)
    steeple(g,6)
    galleries(g,3.78,-.79,6.42,0)
    speaker(g,2.12,6)
    # A ladder of copper dampers, linked to the sliding pressure ring.
    rail=joint('Traverse pneumatique','coil',(0,4,2.15),(0,0,-.20),parent=g)
    lathe('Arceau mobile',0,4,[(2.34,2.365),(2.4,2.42),(2.46,2.41),(2.46,2.31)],6,rail)
    breath=joint('Corniche à vérins','bass',(0,7,2.26),(0,.22,0),parent=g)
    for s in (-1,1):
        cutout('Contrefort',[(s*x,y) for x,y in [(2.56,0),(3.86,0),(3.86,8.52),(3.48,9.21),(2.56,8.22)]],1.74,1.3,0,g,.055)
        cutout('Soie de cuivre',[(s*x,y) for x,y in [(3.38,1.21),(3.58,1.21),(3.58,8.60),(3.38,8.21)]],1.82,.095,1,g)
        tube('Descente de cuivre',[(3*s,.76,2.27),(3.21*s,1.28,2.56),(3.21*s,5.88,2.56),(2.44*s,6.42,2.56),(2.44*s,7.36,2.56)],.13,1,g)
        tube('Chapiteau à ressort',[(2.44*s,6.88,2.56),(2.44*s,7.56,2.56)],.23,6,breath)
        for i in [-1,0,1]:
            x,y=s*2.78,4+i*1.4
            tube('Chambre de vérin',[(x,y,1.63),(x,y,2.01)],.24,4,g,8)
            tube('Tige de détente',[(x,y,1.98),(x,y,2.42)],.119,1,rail)
            tube('Bielle',[(x,y,2.41),(s*(1.93 if i else 2.37),y,2.41)],.13,6,rail)
    cutout('Parapet en accolade',[(-2.51,7.16),(0,6.62),(2.51,7.16),(2.51,7.56),(0,7.11),(-2.51,7.56)],2.85,.33,1,breath,.037)
terrace()

def shell():
    asset('shell')
    g=pivot('Halle de la conque','bass',Z,[])
    plinth(g)
    speaker(g,1.54,4)
    stack('Rotonde',0,-1.06,[(0,3.78,1.91,.56),(7,3.78,1.91,.56),(12,2.6,1.91,.56)],0,g)
    galleries(g,3.78,-.83,6.79,2)
    for j in range(15):
        u=(j-7)/7
        x=3.97*u
        z=.92+1.24*u*u
        y=12.56+2.86*u*u+1.28*u
        h=6.01 if abs(u)<.55 else .01
        cutout('Canal cannelé',[(x-.277,h),(x+.277,h),(x+.277,y),(x-.277,y-.18)],z,.95,6 if j%3 else 0,g)
        prism('Fût cintré',x-.15,(y+h)/2,z+.03,.081,y-h,.09,1,g)
        for i in range(8):
            prism('Cadre de verre',x+.046,6.52+.71*i,max(.9,z+.02),.23,.32,.08,2 if (j+i*i)%7<2 else 3,g)
    # Independent sliding leaves on the two depths of track.
    for y in (2.02,5.98):
        prism('Rail escamotable',0,y,2.34,7.85,.22,.38,1,g)
        prism('Crémaillère',0,y,2.55,7.72,.079,.09,6,g)
    for s in (-1,1):
        for j in range(2):
            x=s*(.475+.95*j)
            z=2.42-.23*j
            leaf=joint('Vantail à crémaillère','shutter',(x,4,z),(s*(2.07-j*.54),0,0),parent=g)
            prism('Vantail',x,4,z,.94,3.72,.15,0 if j else 6,leaf)
            for k in range(5):
                y=2.4+k*.67
                cutout('Louvre',[(x+s*u,y+v) for u,v in [(-.39,0),(.39,.26),(.39,.52),(-.39,.26)]],z+.12,.091,1 if k==2 else 3,leaf)
            prism('Témoin',x-s*.41,4,z+.09,.047,3.68,.04,2,leaf)
        prism('Mât de flanc',s*3.86,6.5,.04,.68,13,1.1,0,g)
        tube('Retour de vapeur',[(s*3.25,.77,2.01),(s*3.76,1.3,2.68),(s*3.76,6.21,2.68),(s*3.35,6.62,1.21)],.143,1,g)
shell()

def flower():
    asset('flower')
    g=pivot('Palais des astres','bass',Z,[])
    plinth(g)
    stack('Lanterne',0,-1.13,[(0,3.54,1.87,.82),(6.6,3.54,1.87,.82),(10,2.2,1.87,.82),
        (16,2.2,1.87,.82),(18.2,.51,.5,.21),(19.83,.34,.34,.18)],0,g)
    galleries(g,3.54,-.84,6.27,1)
    speaker(g,1.70,0)
    lathe('Jante émaillée',0,4,[(1.94,1.9),(1.93,2.23),(2.12,2.23),(2.26,1.78),(2.26,.68)],4,g)
    lathe('Filet or',0,4,[(2.04,2.24),(2.11,2.24),(2.14,2.19)],1,g)
    for k in range(10):
        # Each radial half-hinge is authored in its own local frame.
        # Opening rotates closed inward leaf around the tangential axis.
        t=tau*k/10
        hub=pivot('Clé de corolle '+str(k),'bass',(0,4,0),[(0,Z,(0,0,t),U)],g)
        hinge=pivot('Éclosion '+str(k),'bloom',(1.72,4,2.23),
            [(0,Z,Z,U),(.21,Z,(0,.27,0),U),(.82,Z,(0,1.705,0),U),(1,Z,(0,1.65,0),U)],hub)
        cutout('Écaille de diaphragme',[(.247,4),(.82,3.754),(1.48,3.59),(1.84,3.73),
            (1.84,4.27),(1.48,4.41),(.82,4.246)],2.265,.07,6 if k%2 else 1,hinge,.019)
        cutout('Émail repoussé',[(.49,4),(1.51,3.75),(1.66,4),(1.51,4.25)],2.303,.046,3,hinge)
        cutout('Réserve',[(.75,4),(1.46,3.94),(1.56,4),(1.46,4.06)],2.323,.023,2,hinge)
        tube('Axe tangent',[(1.72,3.76,2.23),(1.72,4.24,2.23)],.12,1,hub)
        prism('Pied de charnière',1.87,4,2.156,.22,.52,.133,0,hub)
    halo=joint('Couronne suspendue','bass',(0,4,2),(0,0,.24),parent=g)
    lathe('Couronne de pression',0,4,[(2.51,2.16),(2.54,2.26),(2.65,2.27),(2.76,2.14),(2.76,1.87)],0,halo)
    lathe('Arc incandescent',0,4,[(2.52,2.22),(2.55,2.27),(2.6,2.27)],2,halo)
    for s in (-1,1):
        for k in range(3):
            x=s*(2.87+.51*k)
            h=10.4-1.6*k
            cutout('Nervure',[(x+s*u,y) for u,y in [(-.24,0),(.24,0),(.24,h),(-.24,h+.95)]],1.2,.95,0,g)
            prism('Canal vertical',x,h*.5,1.23,.145,h,.16,1,g)
            for i in range(4):
                prism('Plaquette',x,6+.67*i-k,1.34,.32,.115,.06,2 if i==2 else 6,g)
        for k in range(3):
            x=s*(1.9-k*.59)
            h=14.1+1.41*k
            tube('Appel de cuivre',[(x*.47,6.35,1.36),(x,7.63,1.62),(x,h,1.62),(x*.51,h+.76,.26)],.22,1,g,8)
            tube('Ajour',[(x,8,1.841),(x,h-.2,1.841)],.048,2 if k==1 else 3,g)
            for j in range(8):
                prism('Ailette',x,8.52+j*.64,1.63,.59,.22,.45,0,g)
        for y in (2.66,5.34):
            tube('Bras de suspension',[(s*3.28,y,1.16),(s*2.83,y,1.53),(s*2.24,y,1.53)],.15,1,g)
            tube('Vérin de couronne',[(s*2.24,y,1.16),(s*2.24,y,2.32)],.18,6,halo)
    tube('Aiguille',[(0,13,.83),(0,20.06,.83)],.155,7,g)
    tube('Mât',[(0,18.92,.83),(0,18.92,-1.11)],.18,1,g)
flower()

def bugle():
    asset('bugle')
    g=pivot('Palais des cuivres','brass',Z,[])
    plinth(g)
    stack('Cage de distribution',0,-1.77,[(0,3.42,1.2,.47),(8,3.42,1.2,.47),
         (10,2.41,1.2,.47),(12.48,2.41,1.2,.47)],0,g)
    for s in (-1,1):
        cutout('Jambage de la cage',[(s*3.21,0),(s*4.12,0),(s*4.12,7.48),(s*3.21,9.3)],1.74,2.68,6,g,.07)
        prism('Joint laqué',s*3.74,4.34,1.79,.23,7.95,.11,4,g)
        for k in range(9):
            prism('Miroir',s*3.51,2.27+.59*k,1.8,.12,.32,.16,2 if k%3==0 else 0,g)
        tube('Manchon de descente',[(s*3.25,.78,2.03),(s*3.22,5.71,2.03),(s*2.44,6.49,2.03),(s*2.44,7.1,2.03)],.174,1,g,8)
    galleries(g,3.42,-.766,7.36,3)
    # Large bell on a copper expansion joint, with a guide brace rather
    # than a swinging trumpet. The tuning bow slides within two grooves.
    tube('Greffe du pavillon',[(-1.07,4,-.78),(-1.07,4,.72)],.327,1,g,12)
    bell=joint('Pavillon • translation','brass',(-1.07,4,.24),(0,0,.32),parent=g)
    lathe('Pavillon extérieur',-1.07,4,[(.366,.15),(.39,.92),(.5,1.35),(.76,1.71),(1.25,2.12),(1.69,2.24),(1.86,2.29),(1.84,2.44),(1.69,2.46)],1,bell)
    lathe('Nacre intérieure',-1.07,4,[(1.69,2.46),(1.58,2.32),(1.2,2.19),(.72,1.8),(.46,1.44),(.318,1.05)],0,bell)
    lathe('Anneau en laiton',-1.07,4,[(1.68,2.462),(1.76,2.462)],7,bell)
    lathe('Gorge • air',-1.07,4,[(.32,1.051),(.23,1.038)],2,bell,18)
    lathe('Cavité',-1.07,4,[(.23,1.038),(.001,1.03)],3,bell,18)
    tube('Raccord de soupapes',[(-.78,4,.01),(.59,4,.01),(.94,4.35,.15),(.94,4.73,.15),(2.92,4.73,.15)],.16,1,g)
    tube('Traverse de soupape',[(.67,3.43,-.61),(.67,3.43,1.26),(2.84,3.43,1.26),(2.84,3.43,-.61)],.16,6,g)
    for i,x in enumerate((1.12,1.81,2.50)):
        valve=joint('Soupape '+str(i+1),'key'+str(i+1),(x,5.56,1.2),(0,-.54,0),parent=g)
        tube('Piston',[(x,4.34,1.2),(x,5.59,1.2)],.133,6,valve)
        tube('Chapeau d’ivoire',[(x,5.48,1.2),(x,5.68,1.2)],.29,7,valve,10)
        tube('Embout',[(x,5.68,1.2),(x,5.72,1.2)],.17,2,valve)
        tube('Fût de soupape',[(x,4.73,.17),(x,4.73,.91),(x,4.43,1.2),(x,2.66,1.2)],.22,1,g,8)
        for y in (3.17,4.34):
            tube('Collet',[(x,y,1.2),(x,y+.09,1.2)],.29,4,g)
        tube('Retour de détente',[(x,2.86,1.2),(x,2.53,.81),(x,2.53,-.6)],.126,1,g)
    slide=joint('Coulisse sur guides','slide',(0,1,1),(0,-.425,0),parent=g)
    for x in (1.12,2.5):
        tube('Glissière',[(x,2.8,1.2),(x,2.13,1.2)],.17,6,g)
    tube('Arc mobile',[(1.12,2.62,1.2),(1.12,1.81,1.2),(1.4,1.5,1.2),(2.22,1.5,1.2),(2.5,1.81,1.2),(2.5,2.62,1.2)],.105,1,slide,8)
    for side in (-1,1):
        tube('Retour de distribution',[(side*.86,1.12,.74),(side*.86,1.12,-.76)],.128,1,g)
    # Crown of upward-folding organ flues. Individual facets retain their
    # mouths at the top even when the skyline is seen from below.
    prism('Entablement',0,6.85,.29,6.52,.62,3.16,0,g)
    for k in range(7):
        x=(k-3)*.875
        h=20.1-abs(k-2)*2.07
        z=.86-.119*k
        stack('Cheminée',x,z,[(7,.41,.78,.13),(h-1,.27,.54,.11),(h,.4,.7,.13)],1 if k%2==0 else 6,g)
        cutout('Biseau de bouche',[(x-.24,h-.21),(x-.19,h-1.42),(x+.19,h-1.42),(x+.24,h-.21)],z+.693,.19,3,g)
        prism('Lumière de bouche',x,h-.37,z+.712,.39,.083,.05,2,g)
        prism('Tige de couronne',x,h-.12,z,.11,1.96,.11,7,g)
        for i in range(int((h-8)*.8)):
            prism('Lumière de flûte',x,7.6+1.17*i,z+.764,.16,.37,.09,2 if (i+k)%3 else 3,g)
bugle()
