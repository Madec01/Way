"""Reversible proscenium. X points across the house, Y up, Z to the audience."""
exec((root/'offline/loges90-art.py').read_text().split('def bearing')[0])
def clip(n,c,o,j,fn):
    r=pivot(n,c,o,[(k/24,*fn(k/24),U) for k in range(25)],j)
    for f in r.animation_data.action.fcurves:
        for p in f.keyframe_points:p.interpolation='LINEAR'
    return r
def arch(j,m,r,R,z,depth,a=-pi/4,b=pi/4,n=12,name='Arc'):
    rows=[[pol(a+(b-a)*i/n,r0,h) for r0,h in [(r,z),(R,z),(R,z-depth),(r,z-depth)]] for i in range(n+1)]
    profile(name,j,m,rows,True)
    for row in (rows[0],rows[-1]):mesh('Coupe',row,[(0,1,2,3)],m,j)
def spokes(j,x,y,z,r):
    for k in range(6):
        a=k*tau/6
        wire(j,2,[Vector((x,y,z))+pol(a,u,0) for u in (.09,r)],.063,'Rayon')
    profile('Rouet',j,1,[[Vector((x,y,z))+pol(i*tau/18,R,d) for R,d in [(.84*r,.14),(r,.15),(r,-.15),(.84*r,-.14)]] for i in range(19)],True)
    brick(j,6,x,y,z,.27,.25,.49,.038,'Boîtier')
    brick(j,5,x,y,z+.25,.13,.13,.048,.03,'Stud blason')
def hanger(j,x,y,z):
    # Physically hinged weight and curved cable, always falling towards local down.
    h=joint('Balancier','sway',j,(x,y,z),start=(0,0,-.17),r=(0,0,.17))
    for k in range(7):
        a=pi*.5 if k%2 else 0
        center=Vector((x,y-k*.22,z))
        wire(h,2 if k%2 else 6,[center+Vector((.091*cos(i*pi/4)*cos(a),.16*sin(i*pi/4),.091*cos(i*pi/4)*sin(a))) for i in range(9)],.033,'Chaîne')
    profile('Lest',h,2,[[Vector((x+r*sin(i*pi/5),y-1.42-d,z+r*cos(i*pi/5))) for i in range(10)] for d,r in [(0,.04),(.13,.21),(.31,.28),(.44,.19),(.95,.018)]],True)
    brick(h,5,x,y-1.74,z+.25,.078,.152,.04,0,'Stud')
# Split trapdoors travel apart first, then rise into two vertical walls.
asset('bascule')
g=pivot('Sous-scène','rest',Z,[])
for s in (-1,1):
    for k in range(5):
        h=3.82
        z=(2-k)*1.17
        def fold(u):
            return ((s*1.52*sin(pi*u),-.85*sin(pi*u),0),(0,0,-s*pi*.5*u))
        p=clip('Charnière','fold'+str(k),(s*h,-h,z),g,fold)
        brick(p,0,s*h/2,-h,z,h,.28,1.144,.065,'Trappe')
        for side in (-1,1):
            brick(p,2,s*h/2,-h+.141,z+side*.476,h,.034,.061,0,'Moulure')
            for n in range(3):
                brick(p,6,s*(.42+n*1.4),-h-.24,z+side*.442,.14,.26,.18,.035,'Stud Cavalier')
        for n in range(4):
            brick(p,1 if n%2 else 4,s*(.56+.9*n),-h+.18,z,.83,.09,.766,.03,'Marche')
        brick(p,2,s*3.48,-h-.19,z,.91,.32,.5,.08,'Crapaudine')
        brick(p,1,s*.57,-h+.259,z,.13,.082,.33,0,'Prise')
    terrace=clip('Loge en chute','fall',(s*5,0,0),g,lambda u:((s*(2.5*sin(pi*u)+4*u),-10*u*u,0),(0,s*.61*u,s*.74*u)))
    brick(terrace,6,s*5.79,0,0,.4,6.1,5.82,.05,'Paroi')
    for y in [-1.4,1.55]:
        for k in (-1,1):
            brick(terrace,1,s*5.22,y,k*2.52,1.44,2.4,.51,.077,'Colonne')
        rib(terrace,2,[(s*4.68,y+.22+.84*sin(i*pi/12),2.43*cos(i*pi/12)) for i in range(13)],.36,.25,'Arceau')
        brick(terrace,3,s*5.31,y,0,.27,2.22,4.55)
        brick(terrace,1,s*4.91,y-1.27,0,1.53,.28,5.51,.075,'Balcon')
        for i in range(9):brick(terrace,2,s*4.31,y-.82,(i-4)*.52,.184,.896,.116,0,'Stud Rampe')
        brick(terrace,2,s*4.31,y-.42,0,.2,.11,4.73)
# One counterweighted stair per wall. The shaft, the stairs and the velvet
# folds move on separate trunnions. Their gravity is local to each module.
asset('portant')
g=pivot('Infrastructure','rest',Z,[])
p=clip('Rideau à contrepoids','turn',(5,0,0),g,lambda u:((2.47*sin(pi*u),0,0),(0,pi*u,0)))
for s in (-1,1):
    brick(g,1,5.06,s*3.64,0,1.84,.39,5.95,.067,'Poutre')
    brick(g,2,4.1,s*3.64,0,.17,.13,5.95)
    hanger(g,4.16,3.54,s*2.52)
    brick(p,6,5,0,s*2.68,.37,6.49,.42,.089,'Rail')
    wire(p,2,[Vector((4.83,3.18*s,2.41)),Vector((4.78,-3.18*s,-2.41))],.07,'Croix')
    b=joint('Poulie','spool',p,(4.86,s*1.5,s*1.34),r=(0,0,s*2.68))
    spokes(b,4.86,s*1.5,s*1.34,1.25)
    for k in (-1,1):
        wire(g,2,[Vector((5+1.23*k,3.6,s*1.42)),Vector((5+k*1.23,1.46*s,s*1.42))],.05,'Corde')
cloth=joint('Drapé','lift',p,(4.84,3.13,0),s=(1,.21,1))
profile('Damas',cloth,3,[[(4.72+.12*cos(q*pi),3.12-t*(5.6-.41*cos(.22*q)),(q-18)*.13) for q in range(37)] for t in (0,.4,1)])
wire(cloth,2,[Vector((4.58,-2.38+.41*cos(.22*q),(q-18)*.13)) for q in range(37)],.054,'Ourlet')
stairs=joint('Volée','stair',g,(3.66,0,0),r=(pi/2,0,0))
for i in range(12):
    v=i-5.5
    k=joint('Touche','note'+str(i),stairs,(3.94,.37*v,.43*v),r=(0,0,-.27))
    brick(k,7 if i%3 else 3,3.63,v*.37,v*.43,.7,.21,.56,.035,'Degré')
    brick(k,2,3.28,v*.37+.063,v*.43,.08,.08,.54)
wire(stairs,2,[Vector((3.27,-1.37,-2.45)),Vector((3.27,2.7,2.45))],.063,'Rampe')
for i in range(6):
    v=i*2-5.5
    brick(stairs,2,3.27,v*.37+.378,v*.43,.094,.72,.078,0,'Stud Poteau')
# Four different balcony modules ride each drum. A group can counter-turn
# without losing either its offset or the alignment of the carved proscenium.
asset('tambour')
g=joint('Grand axe +90','quarter',r=(0,0,pi/2))
g=joint('Grand axe -180','half',g,r=(0,0,-pi))
g=joint('Grand axe +45','eighth',g,r=(0,0,pi/4))
for i in range(4):
    a=i*pi/2
    sector=joint('Siège '+str(i),'rest',g,start=(0,0,a),r=(0,0,a))
    def separate(u):
        # The back rolls into view only after the wedge has cleared its neighbours.
        return ((2.64*u,0,(-1)**i*.61*u),(0,0,0))
    j=clip('Bain '+str(i),'spread'+str(i),Z,sector,separate)
    k=joint('Dossier','tilt'+str(i),j,(5,0,0),r=(0,(-1)**i*1.16,0))
    for r,R,z,d,m in [(3.72,4.08,1.97,3.91,0),(3.68,3.93,2.07,.26,1),(3.51,3.7,2.09,.21,2),(4.08,4.79,1.76,.36,4),(4.33,4.49,-1.85,.26,2),(4.77,4.96,-1.49,.49,1)]:
        arch(k,m,r,R,z,d)
    for q in range(11):
        th=(q-5)*pi/22
        arch(k,7 if q%3 else 2,4.19,4.81,1.86,.22,th-.059,th+.059,2,'Nacre')
        if q%2:wire(k,6,[pol(th,4.03,1.68),pol(th,5,-1.61)],.068,'Hauban')
    # Wall canopies are pleated velvet balconies, floor and roof are a
    # zipper of articulated ivory key slabs.
    if i%2==0:
        cloth=joint('Frise','lift',k,(5,2.74,0),s=(1,.68,1))
        profile('Fronce',cloth,3,[[(5.52+.116*cos(q*pi),2.7-5.5*b,(q-14)*.113) for q in range(29)] for b in (0,.5,1)])
        for sign in (-1,1):
            brick(k,1,4.85,0,sign*1.11,.82,5.36,.3,.054,'Montant')
            brick(k,2,4.39,0,sign*1.11,.108,5.36,.18,.03)
        rib(k,1,[(4.04,1.58+.59*sin(ii*pi/10),1.16*cos(ii*pi/10)) for ii in range(11)],.39,.19)
        brick(k,2,4.44,-1.31,0,1.56,.36,2.93,.032)
        hanger(k,4.29,1.32,-.17)
    else:
        for q in range(6):
            lane=joint('Claveau','zip'+str(q),k,(3.56,0,(q-2.5)*.57),d=(.88,(-1)**q*2.72,.1),r=(0,.06,(-1)**q*.22))
            brick(lane,1 if q%3 else 6,3.55,0,(q-2.5)*.57,.27,4.71,.56,.046,'Dalle')
            brick(lane,2,3.41,0,(q-2.5)*.57,.12,3.33,.142,0,'Stud Trait')
            for f in (-1,1):brick(lane,4,3.39,f*1.69,(q-2.5)*.57,.092,.23,.22)
    # Gold ribs, counter-braces and back cleats. The outer tile strip
    # projects farther than the key bed, so that each wedge retains a
    # silhouette even when pointing almost end-on during the reverse turn.
    arch(k,4,4.87,5.69,1.71,.32,n=10,name='Fleuron')
    arch(k,2,5.61,5.75,1.78,.41,n=10)
    for r in range(7):
        a=(r-3)*pi/14
        A,B=pol(a-.086,5.01,1.73),pol(a+.086,5.01,1.73)
        C,D=pol(a,5.63,1.735),pol(a,5.17,1.925)
        mesh('Feuille', [A,B,C,D],[(0,1,3),(1,2,3),(2,0,3)],1 if r%2 else 2,k)
        wire(k,1,[pol(a,5.42,1.52),pol(a,4.91,-1.69)],.124,'Console')
    for s in (-1,1):
        a=s*.719
        for b in (-1,1):
            wire(k,2,[pol(a,5.21,1.5*b),pol(a,6.03,.15*b),pol(a,5.23,-1.43*b)],.071,'Attache')
            wire(k,1,[pol(a,5.94,.28*b),pol(s*.87,5.92,.17*b)],.103,'Tirant')
            wire(k,6,[pol(a,4.63,-1.72),pol(s*.82,6.17,-2.03)],.111,'Stud ancre')
    # Keystone and bilateral grasp pad at a known point in local coordinates.
    brick(k,2,3.69,0,2.13,.37,.31,.16,.03,'Prise')
# Moving relay. The arch is a longitudinal return of the original set, now
# turned on its side. A self-contained rotary bearing frames the entrance.
asset('arc')
g=joint('Renversement','roll',r=(0,0,-pi/2))
for k in range(4):
    a=k*pi*.5
    for m,r,R,z,h in [(0,3.64,5.29,0,.86),(2,3.54,3.68,.15,.37),(1,4.27,5.11,.23,.25),(2,5.13,5.43,.2,.34)]:
        arch(g,m,r,R,z,h,a-pi/4,a+pi/4)
    for i in range(9):
        q=a+(i-4)*pi/18
        arch(g,1 if i%3 else 3,3.72,4.19,.13,.25,q-.076,q+.076,2,'Voussoir')
        wire(g,2,[pol(q,4.61,.3),pol(q,4.88,.59),pol(q,5.16,.19)],.079,'Dent')
        if i%2==0:wire(g,6,[pol(q,4.23,-.76),pol(q,5.86,-1.29)],.098,'Stud Arbalétrier')
for i in (-1,1):
    brick(g,2,3.61*i,0,.24,.25,.22,.21,.023,'Prise')
