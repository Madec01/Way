"""A plate separates into habitable bellows. Retain the golden inlay on both faces."""
exec((root/'offline/orch89-art.py').read_text().split('def hall')[0])
def clip(n,c,o,frames,parent=None):
    j=pivot(n,c,o,[(at/24,v,r,U) for at,v,r in frames],parent)
    for f in j.animation_data.action.fcurves:
        for pt in f.keyframe_points:pt.interpolation='LINEAR'
    return j
def arc(g,name,a,b,r,R,z,d,m,n):
    loft(name,[[(cos(q)*rad,sin(q)*rad,z+h) for rad,h in [(r,-d/2),(R,-d/2),(R,d/2),(r,d/2)]] for q in [a+i*(b-a)/n for i in range(n+1)]],m,g)
def tower(g,w,h,d):
    stack('Cabine',0,0,[(-h,w-.12,d-.12,.27),(-h+.25,w,d,.27),(h-.25,w,d,.27),(h,w-.28,d-.28,.14)],0,g)
    for sign in (-1,1):
        for x in [-.76,.76]:
            prism('Contrefort',x*w,0,sign*d,.27,h*1.74,.22,1,g)
        prism('Soupirail',0,0,sign*d,1.12*w,h*1.77,.16,9 if sign>0 else 4,g)
        for k in range(-1,2):
            prism('Verre',.38*w*k,.03,sign*(d+.1),.093,h*1.55,.09,7 if k==0 else 6,g)
        prism('Côté',sign*w,0,0,.13,h*1.75,d*1.25,4,g)
        for j in [-1,1]:
            prism('Stud filet',sign*(w+.07),0,d*.28*j,.06,h*1.7,.1,1,g)
    for sign in [-1,1]:
        prism('Coursive',0,h*.79*sign,0,w*2.15,.18,d*2.13,1,g)
        prism('Joue',0,h*sign,0,1.35*w,.13,1.35*d,6,g)

asset('drum')
g=pivot('Cuve','rest',Z,[])
j=axis('Position du disque','skin',(0,-3.38,0),move=(0,-.8,0),parent=g)
for part,(h,r,m) in enumerate([(-4.15,5.3,0),(-3.89,5,1),(-3.55,4.52,6),(-3.43,4.3,4)]):
    rod(j,(0,h-.23,0),(0,h,0),r,m,22)
# Hardened striking surface is a separate, non-decimated solid.
prism('Patin',-3.1,-3.464,.43,1.56,.068,1.56,4,j)
for k in [0,1,2,3,5,6,7]:
    a=pi*.25*k
    rod(j,(1.02*cos(a),-3.432,1.02*sin(a)),(4.10*cos(a),-3.432,4.10*sin(a)),.028,1)
for i in range(10):
    q=i*pi/5
    x,z=4.6*sin(q),4.6*cos(q)
    arm=axis('Tendeur','shock'+str(abs(5-i)%3),(x,-3.8,z),move=(0,-.68,0),parent=g)
    rod(arm,(x,-3.3,z),(x,-5.7,z),.25,1)
    rod(arm,(x,-3.27,z),(x,-3.1,z),.32,7)
# Agile percussionist. Forked elbow, offset wrist and felt shoe.
stack('Embase',-6.1,-.97,[(-6.2,1.5,1.3,.26),(-4.3,1.32,1.27,.23),(-3.85,.56,.81,.19),(-1.85,.72,.95,.25)],0,g)
for z in [-1.77,-.32]:
    rod(g,(-6.34,-4.18,z),(-4.49,-4.16,z),.31,1)
    rod(g,(-5.3,-4.93,z),(-6.5,-2,z),.14,6)
for i in range(3):
    prism('Tendeur',-6.1,-3.04+.38*i,-.98,1.76,.12,2.09,1,g)
bust=axis('Contrebalancement','wind',(-6.5,-1.9,-1),turn=(0,0,.24),parent=g)
stack('Cuirasse',-6.5,-.96,[(-2.21,.69,.52,.36),(-.74,1.41,.84,.35),(.19,1.62,.76,.35),(.41,.8,.58,.24)],6,bust)
for k in range(4):
    # Graduated exhaust pipes form the silhouette of the industrial automaton.
    x=-7.55+k*.57
    rod(bust,(x,-.74,-1.7),(x,4.93-k*.76,-1.7),.24,1)
    rod(bust,(x,4.64-k*.76,-1.7),(x,5.08-k*.76,-1.7),.33,6)
    rod(bust,(x,4.81-k*.76,-1.7),(x,4.9-k*.76,-1.7),.34,2)
    prism('Côtes',-6.5,-1.32+.34*k,-.05,1.47+.28*k,.15,.23,1,bust)
head=axis('Regard','wind',(-6.5,.4,-1),turn=(.22,-.28,-.43),parent=bust)
stack('Casque',-6.5,-1,[(.41,.4,.48,.22),(.97,.84,.81,.22),(1.68,1,.75,.32),(1.93,.84,.59,.22),(2.28,.28,.36,.19)],0,head)
for side in [-1,1]:
    x=-6.5+.96*side
    rod(head,(x,1.43,-1),(x+.37*side,2.8,-1.56),.19,1)
    disc(head,x,1.39,-.73,.46,1)
    rod(head,(-6.5,1.21,-.16),(x,1.44,-.16),.078,2)
    disc(bust,-6.5+side*1.33,-.3,-.25,.48,4)
arm=clip('Frappe','mallet',(-6.5,-1.9,0),[(0,Z,(0,0,.31)),(12,Z,(0,0,1.23)),(18,Z,(0,0,1.52)),(20,Z,(0,0,1.49)),(24,Z,Z)],j)
disc(arm,-6.5,-1.9,.45,.84,1)
disc(arm,-6.5,-1.9,.78,.48,6)
for i in [-1,1]:
    rod(arm,(-6.5,-1.9+.38*i,.43),(-3.24,-2.5+.18*i,.43),.125,1)
rod(arm,(-6.5,-1.9,.43),(-3.24,-2.5,.43),.22,0)
disc(arm,-4.65,-2.2,.51,.44,6)
stack('Maillet',-3.1,.43,[(-3.43,.63,.63,.21),(-3.16,.83,.83,.23),(-1.89,.83,.83,.26),(-1.48,.61,.61,.31)],1,arm)
prism('Feutre',-3.1,-3.395,.43,1.06,.07,1.06,7,arm)
for k in range(4):
    prism('Renfort',-3.72+k*.41,-2.36,1.287,.139,1.44,.15,0,arm)
for y,m in [(-3.14,2),(-2.73,6),(-2.51,6),(-1.95,0)]:
    prism('Fer',-3.1,y,.43,1.7,.14,1.7,m,arm)
# Inner load transfers across bearing rings before the facade breaks free.
asset('plate')
rail=pivot('Retour de chaîne','rest',Z,[])
for i in range(3):
    x=6.9+2.34*i
    p=clip('Lames de parvis','shock'+str(i),(x,-2.83,0),[
        (0,Z,Z),(6,(.09,.77,0),(0,0,-.37)),(16,(1.13,-2.52,0),(0,0,-1.77)),(21,(.99,-2.31,0),(0,0,-1.52)),(24,(1,-2.34,0),(0,0,-pi/2))])
    prism('Coffrage',x,-2.83,0,2.28,.76,8,0,p)
    for a in range(-1,2):
        prism('Revers',x+.6*a,-3.28,0,.13,.25,7.93,6,p)
        prism('Filet',x+.6*a,-2.44,0,.089,.056,7.93,1,p)
    prism('Chant',x,-2.79,4.02,2.23,.21,.08,4,p)
# Vertical stacks rise along a spiral to stand as a new loggia on the opposite bank.
for i in range(3):
    y=4.52*i+.29
    # Frames 0-3 tension, 4-10 departure, 11-18 flight, 19-24 latch and recoil.
    dx=[1,4,0][i]
    g=clip('Terrasse '+str(i),'flight'+str(i),Z,[
        (0,(9.09,y,0),Z),(3,(8.57,y,0),Z),
        (6,(11.5+dx,y+1.24*i,-.98*i),(.15,.43,.09)),
        (10,(15+dx,y+3.1*i,-3.5*i),(.32,1.6,.6)),
        (14,(13+dx,4+i*4.85,-7-i*4),(.13,3.8,.33)),
        (18,(9.5+dx,6+i*1.43,-14-i*5),(.1,5.27,1.22)),
        (22,(8.85,4.94,-19-i*4.73),(0,tau+.09,pi/2+.065)),
        (24,(9,5,-19-i*4.73),(0,tau,pi/2))])
    p=axis('Balcon','bell'+str(i),Z,move=(-.51,0,0),parent=g)
    tower(p,1.83,2.1,2.1)
    latch=axis('Attache','catch'+str(i),(-1.77,.48,2.31),turn=(0,0,-1.17),parent=g)
    prism('Clé',-1.6,.81,2.51,.38,1.06,.31,7,latch)
    disc(latch,-1.6,.42,2.53,.31,1)
    jack=axis('Course de piston','bell'+str(i),Z,move=(.58,0,0),parent=g)
    rod(jack,(.85,1.35,2.32),(2.32,1.35,2.32),.18,6)
    rod(jack,(2.21,1.35,2.32),(2.45,1.35,2.32),.29,1)
    rod(g,(-.63,1.35,2.32),(1.44,1.35,2.32),.32,0)
    for k in range(3):
        rod(g,(k*.32,1.35,2.32),(k*.32+.08,1.35,2.32),.39,1)
    valve=axis('Clapet','valve'+str(i),(1.31,-.42,2.57),turn=(0,0,-1.41),parent=g)
    prism('Soupape',1.31,-.09,2.57,.14,.95,.18,7,valve)
    disc(valve,1.31,-.42,2.57,.21,4)
# A single three-tooth sun, exactly complementary when locked.
asset('crown')
for i,(a,b) in enumerate([(0,90),(90,210),(210,360)]):
    a=math.radians(a);b=math.radians(b);mid=(a+b)*.5
    g=clip('Secteur '+str(i),'crown'+str(i),Z,[
        (0,Z,Z),(3,Z,Z),
        (8,(4.9*cos(mid-.58),4.9*sin(mid-.58),i*.86),(0,0,-.58)),
        (13,(5.9*cos(mid-1.88),5.9*sin(mid-1.88),-4.9-i*2.46),(0,0,-1.88)),
        (18,(4.3*cos(mid-3.72),4.3*sin(mid-3.72),-13-i*1.77),(0,0,-3.72)),
        (21,(1.1*cos(mid-5.58),1.1*sin(mid-5.58),-23-i*.51),(0,0,-5.58)),
        (23,(.09*cos(mid),.09*sin(mid),-26.1),(0,0,-tau)),(24,(0,0,-26),(0,0,-tau))])
    n=round((b-a)*6)
    for j,(r,R,z,d,m) in enumerate([(5.32,7.25,0,1.6,1),(5.71,6.51,.842,.2,9),(5.84,5.97,.958,.075,6),(5.29,5.46,.86,.19,7),(5.41,7.08,-.83,.19,4)]):
        arc(g,'Gorge',a,b,r,R,z,d,m,n)
    for k in range(n):
        pos=a+(b-a)*(k+.5)/n
        arc(g,'Stud came',pos-.027,pos+.027,6.66,7.09,.88,.26,0,1)
        if k%2==0:arc(g,'Ergot',pos-.047,pos+.047,6.11,7.18,-.95,.28,6,1)
    arc(g,'Dent',mid-.14,mid+.14,7.15,8.6,0,1.57,1,3)
    arc(g,'Marquage',mid-.09,mid+.09,7.37,8.37,.81,.19,9,3)
# Each register body with its own guide, flywheel and upper tower.
asset('rotundaKeys')
base=pivot('Sommier','rest',Z,[])
# Rear wall at the foot of the clavier. The towers travel on the rails above it.
for x,m,h in [(10,6,-8.6),(14,1,-9.6),(16,0,-9.6)]:
    prism('Longeron',x,h,0,.62,.48,34.02,m,base)
for i in range(9):
    z=(4-i)*3.78
    x=12.8
    support=clip('Glissière '+str(i),'unfold'+str(i),Z,[
        (0,(x+3.1,.4,z),(0,0,1.1)),(8,(x+.48,-.79,z),(0,0,.27)),(10,(x,-.69,z),Z),
        (15,(x,-.69,z),Z),(20,(x+.7,5.31,z),(0,0,-.8)),
        (23,(10.15,6,z),(0,0,-1.62)),(24,(10.2,5.85,z),(0,0,-pi/2))],base)
    stack('Pile',12.8,z,[(-30,1.77,1.79,.27),(-14.11,1.37,1.61,.27),(-9.45,1.06,1.61,.22),(-8.1,1.85,1.78,.32)],0,base)
    for k in range(2):
        prism('Frette',11.27,-15,z-.76+1.52*k,.23,13.4,.15,6,base)
        prism('Rivet',11.11,-9.4,z-.76+1.52*k,.19,.16,.17,2,base)
    rod(base,(10,-8.61,z),(11.31,-12.1,z),.14,1)
    # Right-handed local frame, mirrored on the left bank in the engine.
    k=axis('Ivoire '+str(i),'key'+str(i),(0,0,0),turn=(0,0,.3),parent=support)
    prism('Touche',-2.67,0,0,5.75,.48,2.91,7,k)
    prism('Butoir',-5.1,-.28,0,.69,.41,2.94,1,k)
    prism('Ébène',-.97,.51,1.34,2.91,.54,.88,3,k)
    disc(k,0,0,1.53,.82,1)
    j=axis('Contrepoids '+str(i),'key'+str(i),Z,move=(0,2.5+.78*i,0),parent=support)
    p=axis('Course','recoil',Z,move=(.58,0,0),parent=j)
    tower(p,1.43,3.42,1.48)
    prism('Crémaillère',1.22,-5,0,.45,8,.63,1,p)
    prism('Palier',0,-5.21,0,3.44,3.63,3.39,3,support)
    prism('Épaulement',0,-3.26,0,3.61,.35,3.59,6,support)
    prism('Guide',1.81,1.4,0,.26,10.1,.41,1,support)
    prism('Stud témoin',1.81,6.54,0,.43,.4,.59,2,support)
# Left tower becomes a transverse concourse over the exit.
asset('passerelle')
g=clip('Croisement','cross',Z,[
 (0,(-12,1,0),Z),(3,(-10.8,1,0),Z),
 (8,(-12,8,-2),(.07,-.12,-.14)),(13,(-11,14,-4),(.05,-.25,-.61)),
 (16,(-6.2,12,-7),(.08,-.28,-1.15)),(21,(.11,6.21,-10),(0,.03,-1.62)),
 (24,(0,6.34,-10),(0,0,-pi/2))])
for side in [-1,1]:
    prism('Chéneau',side*1.56,0,0,.42,22,3.8,0,g)
    prism('Tension',side*1.59,0,1.93,.19,22,.12,1,g)
    prism('Dorsale',side*1.36,0,1.83,.07,21.8,.07,2,g)
    for k in range(6):
        y=k*3.6-9
        rod(g,(-1.35,y-1.8,1.66*side),(1.35,y+1.8,1.66*side),.16,6)
        rod(g,(1.35,y-1.8,1.66*side),(-1.35,y+1.8,1.66*side),.11,1)
        disc(g,0,y,1.72*side,.31,4)
        prism('Feu',0,y,1.91*side,.16,.16,.1,2,g)
        prism('Poutrelle',0,y-1.79,0,3.04,.28,3.55,0,g)
for y in [-9,9]:
    prism('Butée',0,y,0,4.1,.94,4.1,1,g)
    prism('Raccord',0,y,0,4.23,.46,4.26,6,g)
