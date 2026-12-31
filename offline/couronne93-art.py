"""Trois quartiers usinés, neuf viaducs radiaux et une couture d'acier."""
exec((root/'offline/orch89-art.py').read_text().split('def hall')[0])
def mount(label,c,o,frames,parent=None):
    j=pivot(label,c,o,[(a,d,rot,U) for a,d,rot in frames],parent)
    for f in j.animation_data.action.fcurves:
        for pt in f.keyframe_points:pt.interpolation='LINEAR'
    return j
def slab(j,m,a,b,ri,ro,z,th,n,name='Linteau'):
    rows=[]
    for i in range(n+1):
        q=a+(b-a)*i/n
        rows.append([(r*cos(q),r*sin(q),h) for r,h in ((ri,z),(ri,z-th),(ro,z-th),(ro,z))])
    loft(name,rows,m,j)
def rodent(j,x,y,z,r):
    lathe('Tambour',x,y,[(.17*r,z-.85*r),(.73*r,z-.76*r),(.84*r,z-.51*r),(r,z+.21*r),(.82*r,z+.28*r),(.72*r,z-.22*r),(.11*r,z-.52*r)],1,j,10)
    lathe('Pavillon',x,y,[(.8*r,z+.22*r),(r,z+.26*r),(r,z+.45*r),(.86*r,z+.42*r)],7,j,10)
    disc(j,x,y,z-.32*r,.31*r,2)
asset('quarter')
for i,(angle,width,tilt) in enumerate([(0,90,90),(105,120,-100),(240,150,180)]):
    q=angle*pi/180
    phi=width*pi/360
    # Radial cradle has its own bearing. Rotating a quarter about its
    # longitudinal axis exposes streets on the reverse without turning the HUD.
    support=mount('Azimut • '+str(angle),'rest',Z,[(0,Z,(0,0,q))])
    w=tilt*pi/180
    g=mount('Reprise • '+str(i),'catch'+str(i),Z,[
        (0,(14,0,-6),(.88*w,0,0)),
        (.14,(15.8,0,-6),(w,0,0)),
        (.25,(15.8,0,-6),(w,0,0)),
        (.49,(13,0,-4),(.45*w,0,0)),
        (.73,(6.4,0,-.8),(.039*w,0,0)),
        (.87,(.28,0,.23),(-.012*w,0,0)),
        (.946,(.42,0,-.07),(.002*w,0,0)),
        (1,Z,Z)],support)
    n=width//15
    for m,ri,ro,z,t in [(3,14,19.5,1.05,2.1),(1,14.18,19.31,1.32,.27),(0,15,18.3,1.48,.19),
                         (6,15.95,17.2,1.65,.17),(5,16.42,16.63,1.73,.08),(4,14.3,19.2,-1.05,.23),(1,12.95,13.43,-.23,.46)]:
        slab(g,m,-phi,phi,ri,ro,z,t,n*2)
    for k in range(n):
        a=(k+.5)*2*phi/n-phi
        def v(r,h):return (r*cos(a),r*sin(a),h)
        slab(g,6,a-.026,a+.026,13.33,14.16,.65,1.35,1)
        slab(g,1,a-.071,a+.071,14.02,14.62,1.73,.47,1)
        # Inverted docks on the back of the rim, visible at the half turn.
        slab(g,0,a-.103,a+.103,15.4,18.8,-1.26,.56+.42*(k%3),2)
        slab(g,7,a-.015,a+.015,15.3,18.92,-1.82-.42*(k%3),.15,1,'Stud • Traverse')
        if k%2==0:
            rodent(g,*v(18.14,1.97),.99)
        else:
            slab(g,2,a-.073,a+.073,17.55,17.95,1.62,.16,2)
        if k in [0,n//2,n-1]:
            # Cantilevered streets. Negative space between the piers frames
            # the mask and jacket of the mechanical conductor.
            slab(g,6,a-.062,a+.062,7.8,14.23,.41,.82,1)
            slab(g,3,a-.031,a+.031,7.8,14.23,.57,.17,1)
            for s in (-1,1):
                slab(g,1,a+s*.063-.013,a+s*.063+.013,7.7,14,.62,.47,1)
            disc(g,*v(8.22,.63),.65,1)
            disc(g,*v(8.22,.87),.38,4)
            for r in [9.42,10.72,12.02]:
                slab(g,7,a-.022,a+.022,r,r+.49,.7,.13,1,'Stud • Dormant')
    # One castle tooth per different sector, with two retractable flanks.
    cutout('Dent',[(19.35,-3.95),(21.12,-3.72),(24,-2.62),(24,2.62),(21.12,3.72),(19.35,3.95)],1.12,2.24,1,g,.1)
    prism('Entaille',21.64,0,1.18,4.55,2.7,.24,3,g)
    prism('Émail',21.64,0,1.36,4.55,1.17,.19,6,g)
    for s in (-1,1):
        j=axis('Balcon','chest',(20.1,s*2.7,0),move=(0,.94*s,0),parent=g)
        prism('Frette',21.03,s*2.55,1.47,2.4,.74,.66,0,j)
        prism('Joint',21.03,s*2.55,1.87,2.25,.25,.19,2,j)
        rod(j,(19.4,s*2.55,1.48),(19,s*2.55,1.48),.17,6)
    for r in [20,21,22,23]:prism('Évent',r,0,1.51,.22,1.17,.18,2,g)
# Articulated city accordion. Paired leaves always share one trunnion.
asset('bellows')
base=pivot('Rail','rest',Z,[])
prism('Montant',0,-2.3,0,.9,34,1.12,0,base)
for s in (-1,1):
    if s>0:rod(base,(0,-18,.83),(0,13,.83),.09,1)
    rod(base,(s*.75,-18,.53),(s*.75,13,.53),.14,6)
for i in range(5):
    q=i-2
    p=axis('Soulèvement','pulse',(0,0,0),move=(0,-q*2.67,0),parent=base)
    for s in (-1,1):
        y=q*4.18
        l=axis('Éventail','pulse',(0,y,0),turn=(0,0,s*.369),parent=p)
        cutout('Coursive',[(0,y-.61),(5.4,y-.61),(6.1,y-.2),(6.1,y+.22),(5.4,y+.61),(0,y+.61)],1.62,3.24,0,l) if s==1 else cutout('Coursive',[(0,y-.59),(-3.9,y-.59),(-4.3,y),(-3.9,y+.59),(0,y+.59)],1.62,3.24,0,l)
        prism('Corniche',s*1.94,y,1.64,3.87,.68,.12,1,l)
        prism('Vitre',s*1.94,y,1.72,3.77,.36,.1,9,l)
        for k in range(5):
            prism('Stud • Fenêtre',s*(.68+k*.67),y,1.82,.36,.18,.11,2,l)
    disc(p,0,q*4.18,1.74,.51,1)
    rod(p,(0,q*4.18,.06),(0,q*4.18,1.8),.18,6)
# Art deco clamshell. Pivot runs down the rail. At the second departure
# the steep front facet becomes the soffit of a stepped bronze canopy.
asset('louvre')
g=pivot('Chemin','rest',Z,[])
for z in (-1.1,1.1):
    disc(g,0,0,z,.35,1)
rod(g,(0,0,-1.42),(0,0,1.42),.173,6)
j=mount('Soulèvement du couvercle','peel',Z,[
    (0,Z,(0,0,-1.37)),(.09,Z,(0,0,-1.51)),(.59,Z,(0,0,-3.32)),(.83,Z,(0,0,-3.054)),(1,Z,(0,0,-pi))],g)
for k in range(3):
    y=-.2+k*.19
    prism('Balcon',3.13,y,0,6.1-.24*k,.19,2.47-k*.27,[1,3,6][k],j)
prism('Nervure',3.12,.33,0,5.67,.17,.82,4,j)
for s in [-1,1]:
    prism('Filet',3.12,.321,s*.63,5.72,.15,.25,2,j)
    rod(j,(.36,.42,s*.92),(5.33,.42,s*.92),.072,1)
for x in [1.32,2.55,3.78,5.01]:
    prism('Stud • Traverse',x,-.32,0,.6,.16,2.08,0,j)
# The bridge itself is an asymmetric conductor, its limbs are hollow trusses.
asset('cantor')
g=pivot('Quai','rest',Z,[])
stack('Fût',0,0,[(-18,1.52,1.4,.46),(-4,1.31,1.24,.36),(.86,1.74,1.61,.52),(3.48,2.93,1.73,.63),(3.89,2.36,1.61,.55),(4.33,1.36,1,.48)],6,g)
for k in range(10):
    y=2.98-.77*k
    x=2.8-.147*k
    cutout('Casaque',[(-x,y),(-.39,y-.82),(.39,y-.82),(x,y),(x,y+.32),(.39,y-.45),(-.39,y-.45),(-x,y+.32)],1.96,1.05,1 if k%3 else 0,g)
    prism('Clé',0,y-.61,2.04,.26,.23,.17,2,g)
for s in [-1,1]:
    rod(g,(s*1.35,-14,0),(s*2.17,2.89,0),.31,1)
    rod(g,(s*1.74,-11,.53),(s*2.61,2.89,.53),.11,4)
disc(g,0,2.82,1.96,.79,6)
disc(g,0,2.82,2.41,.52,1)
disc(g,0,2.82,2.57,.32,5)
# Separate cranial socket and pupils lead the downbeat.
h=axis('Regard','look',(0,4,.34),turn=(-.034,.84,.036),parent=g)
h=axis('Inclinaison','nod',(0,4,.34),turn=(-.28,0,.03),parent=h)
stack('Heaume',0,.26,[(4,.47,.74,.34),(4.83,1.23,1.37,.62),(6.45,1.57,1.38,.54),(7.22,1.22,.93,.35),(7.69,.67,.67,.25)],3,h)
for s in [-1,1]:
    for k in range(3):
        x=s*(.88+.34*k)
        y=7.8+.65*k
        cutout('Aigrette',[(x,5.87),(x*1.12,y-.93),(x*1.65,y),(1.24*x,5.67)],1.23-k*.35,.49,1 if k!=1 else 6,h)
    cutout('Joue',[(s*.28,4.22),(s*1.09,4.89),(s*1.58,6.17),(s*.47,5.38)],1.81,.94,1,h)
    cutout('Sourcil',[(0,5.93),(s*1.47,6.31),(s*1.26,6.71),(0,6.36)],1.95,.36,7,h)
    cutout('Œil',[(s*.24,5.67),(s*1.28,6.03),(s*1.21,6.22),(s*.24,5.92)],1.92,.34,2,h)
    iris=axis('Pupille','look',(0,0,0),move=(.52,0,0),parent=h)
    disc(iris,s*.73,5.89,1.94,.137,5)
    disc(h,s*1.56,5.84,.77,.48,6)
    disc(h,s*1.56,5.84,1.07,.23,7)
for i in range(-2,3):
    prism('Grille',.14*i,4.89,1.77,.091,1.08-.13*abs(i),.28,1,h)
cutout('Arête',[(-.21,6.51),(0,5.06),(.21,6.51),(0,7.77)],2.03,.86,1,h)
for side in [-1,1]:
    right=side>0
    k='E' if right else 'W'
    A=side*2.84,3.54,.61
    B=(4.61,3.53,9.504) if right else (-5.58,2.71,6.8)
    C=(10.61,3.56,9.504) if right else (-1.6,2.36,12.07)
    prox=axis('Épaule','elbow'+k,A,turn=(-.19,0,0))
    dist=axis('Coude','wrist'+k,B,turn=(-.32,0,0),parent=prox)
    hand=axis('Main','palm'+k,C,turn=(-.42,0,-.17*side),parent=dist)
    for u,v,owner in [(A,B,prox),(B,C,dist)]:
        def point(d,x,y):
            return tuple((1-d)*a+d*b+c for a,b,c in zip(u,v,(x,y,0)))
        disc(owner,*u,.99,1)
        disc(owner,*point(0,0,0)[:2],u[2]+.55,.69,6)
        rod(owner,u,v,.31,0)
        for s in [-1,1]:
            rod(owner,point(0,s*.48,.44),point(1,s*.48,.44),.17,1)
            rod(owner,point(0,s*.48,-.44),point(1,s*.48,-.44),.12,6)
            rod(owner,point(0,s*.5,.92),point(1,s*.5,.92),.045,2)
            for i in range(7):
                dy=.44*(-1)**i
                rod(owner,point(i/7,.48*s,dy),point((i+1)/7,.48*s,-dy),.091,1)
        for t in [.14,.18,.82,.86]:rod(owner,point(t,0,0),point(t+.027,0,0),.76,6 if t in [.14,.82] else 7,10)
    x,y,z=C
    disc(hand,x,y,z,.99,1)
    disc(hand,x,y,z+.59,.69,6)
    disc(hand,x,y,z+.9,.37,2)
    for i in range(5):
        d=i-2
        a=(x+.31*d,y,z+.63)
        b=(x+.4*d,y-.36,z+1.53-.11*abs(d))
        c=(x+.39*d,y-.95+.06*d,z+2-.14*abs(d))
        rod(hand,a,b,.149,7)
        rod(hand,b,c,.13,1)
        disc(hand,*b,.18,0)
        disc(hand,*c,.11,2)
    rod(hand,(x,y,z+.85),(x+side*2.2,y+.46,z+4.4),.088,2)
    # Tensile support running from shoulder to hall side.
    rod(g,A,(side*9.8,4.32,-1),.29,1)
    for j in range(5):
        x=side*(4+j)
        rod(g,(x,3.7+.13*j,.34-.22*j),(x,4.72+.35*j,-1),.075,7)
    rod(g,(side*4,4.72,-1),(side*8,6.12,-1),.17,6)

for name in ['portBass','portReed']:
    asset(name)
    g=pivot('Cage','rest',Z,[])
    for x in [-2,2]:
        rod(g,(x,-13,0),(x,4,0),.25,6)
        rod(g,(x,-13,.34),(x,4,.34),.092,1)
        for j in range(6):
            disc(g,x,3-j*1.6,.24,.31,1)
    for y in [3.19,-3.19]:rod(g,(-2,y,0),(2,y,0),.27,1)
    if name=='portBass':
        j=axis('Compression','press',Z,move=(0,0,-1.23))
        for i in range(5):
            r=1.94-.25*i
            slab(j,1 if i%2 else 6,0,tau,r-.19,r,1.56-.17*i,.39,24)
        disc(j,0,0,.48,.8,4)
        disc(j,0,0,.76,.53,7)
        # A kettle bolts to the top of the piston housing. The shaft and
        # felt descend around the trunnion, then travel with the yielding skin.
        stack('Bol',-.26,.46,[(3.2,.31,.34,.15),(3.45,.84,.83,.29),(3.99,1.19,.97,.49),(4.13,1.23,.99,.47)],1,g)
        stack('Couronne',-.26,.46,[(3.96,1.28,1,.48),(4.075,1.28,1,.48)],6,g)
        rod(g,(-2,3.54,.46),(-2,4.52,.46),.14,6)
        for k in range(-2,3):
            rod(g,(-.26+.54*k,4.03,1.41-.059*k*k),(-.26+.32*k,3.49,1.29-.044*k*k),.048,6)
        seat=axis('Pied','dent',Z,move=(0,-.071,0))
        stack('Peau',-.26,.46,[(4.102,1.18,.95,.46),(4.18,1.18,.95,.46)],7,seat)
        lever=axis('Mailloche','lift',(-2,4.5,.46),turn=(0,0,.91),parent=seat)
        rod(lever,(-2.41,4.5,.46),(-.26,4.5,.46),.091,1)
        disc(lever,-2,4.5,.46,.31,0)
        disc(lever,-2,4.5,.58,.21,2)
        lathe('Feutre',-.26,4.5,[(.22,.19),(.32,.28),(.32,.64),(.22,.73)],4,lever,12)
        for x in [-1.6,1.6]:
            rod(g,(x,-3,-1.48),(x,3,-1.48),.17,1)
            rod(j,(x,0,1.45),(x,0,-1.42),.19,0)
    else:
        for i in range(7):
            y=(i-3)*.8
            j=axis('Ardoise','open',(0,y,0),turn=(1.61,0,0))
            prism('Volet',0,y,0,4,.746,.19,6,j)
            prism('Clavier',0,y,.16,3.53,.39,.16,1,j)
            prism('Ligne',0,y,-.13,3.83,.56,.05,7,j)
