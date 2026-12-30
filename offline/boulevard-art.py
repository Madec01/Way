"""Orphéon • +Y up, the canal follows -Z. Origin conventions in metropolis.js."""
from mathutils import Matrix

def block(name):
    asset(name)
    return pivot(name+' • bedrock','rest',Z,[])
def joint(name,channel,c,shift=Z,turn=Z,stretch=U,owner=None):
    return pivot(name,channel,c,[(0,Z,Z,U),(1,shift,turn,stretch)],owner)
def loft(name,loops,m,g,b=0,caps=True):
    n=len(loops[0])
    faces=[]
    if caps:faces=[tuple(reversed(range(n))),tuple(range((len(loops)-1)*n,len(loops)*n))]
    for j in range(len(loops)-1):
        for i in range(n):
            a=j*n+i;c=j*n+(i+1)%n
            faces.append((a,c,c+n,a+n))
    mesh(name,[v for loop in loops for v in loop],faces,m,g,b)
def slab(name,x,y,z,w,h,d,m,g,b=0,cut=.15):
    a=w/2;r=d/2;c=min(a*.6,r*.6,cut)
    loft(name,[[(x+i,Y,z+k) for i,k in ((-a+c,r),(a-c,r),(a,r-c),(a,-r+c),(a-c,-r),(-a+c,-r),(-a,-r+c),(-a,r-c))] for Y in [y-h/2,y+h/2]],m,g,b)
def strut(a,b,r,m,g,n=5,name='Tie'):
    a,b=Vector(a),Vector(b)
    v=(b-a).normalized();i=v.orthogonal().normalized();k=v.cross(i)
    loft(name,[[p+r*(i*cos(t*tau/n)+k*sin(t*tau/n)) for t in range(n)] for p in (a,b)],m,g)
def arc(c,r,w,d,m,g,lo=0,hi=tau,n=36,flat=False):
    x,y,z=c
    def point(a,q,h):
        return (x+cos(a)*q,y+h,z+sin(a)*q) if flat else (x+cos(a)*q,y+sin(a)*q,z+h)
    loft('Moulding',[[point(lo+(hi-lo)*i/n,r+l*w*.5,h*d*.5) for l,h in [(-1,-1),(1,-1),(1,1),(-1,1)]] for i in range(n+1)],m,g)
# Cut stone laid over articulated utility ducts. Each section joins the next at its end profile.
def quay(name,stations):
    g=block(name)
    def line(z,x,w,y):return [(x-w,y,z),(x+w,y,z),(x+w,y-.54,z),(x-w,y-.54,z)]
    if name=='gantry':
        for s in [-1,1]:
            loft('Tirant', [line(z,s*(w-.61),.65,y) for z,x,w,y in stations],0,g)
            for i in range(10):
                z=15.3-i*3.4
                strut((0,-2.62,z),(s*2.54,-2.62,z+.86),.18,6,g)
                strut((0,-2.45,z),(s*2.54,-2.45,z+.86),.029,1,g)
    else:loft('Quai • voussoirs',[line(*s) for s in stations],3,g)
    for sign in (-1,1):
        for f,width,lift,m in [(1,.22,.07,6),(.87,.09,.05,1),(.85,.025,.02,2),(.42,.055,.01,0)]:
            if name=='gantry' and f<.6:continue
            loft('Bus de cuivre',[line(z,x+sign*w*f,width,y+lift) for z,x,w,y in stations],m,g)
        for i,(z,x,w,y) in enumerate(stations[:-1]):
            strut((x+sign*w,y-.4,z),(x+sign*(w+1.6),-10,z),.38,0,g)
            strut((x+sign*w*.74,y-.48,z),(x+sign*(w+1),-10,z),.12,1,g)
            strut((x+sign*w,y+.1,z),(x,y+.01,z+.7),.028,6,g)
quay('canal',[(24,0,4,-2.4),(17,-.55,3.8,-2.4),(10,-.85,4.35,-2.4),(0,.48,4.1,-2.4),(-9,.65,4.45,-2.4),(-17,0,3.9,-2.4),(-24,0,6,-2.4)])
quay('exitQuay',[(16,0,5,-2.4),(9,1,5.6,-2.4),(0,-.52,4.3,-2.4),(-10,0,3.4,-2.4),(-16,0,3.2,-2.4)])
quay('gantry',[(17,0,3.2,-2.4),(7,0,2.95,-2.4),(-1,0,3.2,-2.4),(-10,0,2.95,-2.4),(-17,0,3.2,-2.4)])
g=block('dais')
for z,length in [(15,4),(5,12),(-9,16)]:
    slab('Quai • pénombre',0,-2.71,z,4.86,.62,length,3,g,.034)
    for s in [-1,1]:
        slab('Passage • rive',s*2.4,-2.385,z,.126,.115,length,1,g)
        slab('Liseré',s*2.27,-2.38,z,.048,.045,length,2,g)
        for x in (1,1.55):slab('Joint',s*x,-2.39,z,.037,.048,length,6,g)
for x in (-2.28,2.28):
    strut((x,-8,13.16),(x,-2.67,13.16),.15,6,g)
    strut((x,-8,10.8),(x,-2.67,10.8),.15,6,g)
# Couplings bolted to the acoustic floor, flush against the abutments
for s,x in [(-1,2.63),(1,4.52)]:
    slab('Seuil • verre',s*(x+2.42)*.5,-2.62,-9,x-2.42,.42,3.82,1,g,.03)
    for k in range(4):strut((s*2.15,-3,-7.6-k),(s*x,-3,-7.6-k),.129,6,g)
g=block('rotunda')
for j,(r,w,m) in enumerate([(10.99,21.98,3),(22.55,1.1,0),(2,.5,1),(3,.08,2),(6,.3,6),(8,.12,1),(12,.22,1),(12.3,.09,2),(17,.3,0),(20,.06,2)]):
    arc((0,-2.76 if not j else -2.52,0),r,w,.72 if not j else .28,m,g,n=56,flat=True)
for j in range(4):
    arc((0,-2.35,0),.62+j*.33,.127,.1,2 if j==2 else 1,g,n=32,flat=True)
for k in range(24):
    a=k*tau/24
    def at(r,y):return (r*cos(a),y,r*sin(a))
    strut(at(2,-2.37),at(22,-2.37),.05,1,g)
    strut(at(8,-2.35),at(19,-2.35),.021,2,g)
    if abs(cos(a))<.32:continue
    for radius in (13,19):
        for j in range(3):
            arc((0,-2.35,0),radius+.3*j,.14,.08,6 if j!=1 else 1,g,a-.102,a+.102,4,True)
    for j in range(3):
        strut(at(22.27,1+j*.74),at(22.27,1.6+j*.74),.125,2,g)
    for y,r,m in [(1,22.4,6),(1.24,22.4,1),(7,22.4,0),(7.32,22.4,2)]:
        arc((0,y,0),r,.6,.35 if m!=2 else .06,m,g,a-.13,a+.13,3,True)
    strut(at(22,-7),at(22.5,7.4),.35,0,g)
    strut(at(21.86,-2.4),at(22,7),.08,1,g)
g=block('arcade')
for s in [-1,1]:
    for j,m in enumerate([0,1,2]):
        x=s*(5.75+j*.35)
        strut((x,-8,0),(x,8,0),.32 if not j else .11,m,g)
    r=joint('Rail télescopique','dock',(s*5.75,6,0),stretch=(3.91,1,1))
    for h in [5.65,6,6.35]:
        strut((s*5.75,h,0),(s*4.28,h,0),.14,1,r,8)
    for y in (4.7,7.6):
        strut((s*5.8,y,0),(s*3.2,6,0),.18,6,g)
    slab('Sabot',s*5.76,6,0,1.2,1.5,1.1,0,g,.06)
g=block('canopy')
for s in [-1,1]:
    strut((s*5,-7,0),(s*5,6.5,0),.38,0,g,8)
    for j in range(4):
        strut((s*5,1+j*.35,0),(s*(1.6+j*.4),5.6,0),.086,1,g)
    slab('Arrêt',s*5,5.4,0,1.4,2,2.9,6,g,.07)
for y,h,w,m in [(5.5,.76,2.75,0),(5.05,.14,3,1),(5.85,.06,2.95,2),(6.1,.5,2.52,3)]:
    slab('Viaduc',0,y,0,17,h,w,m,g)
for j in range(-10,11):
    strut((j*.73,5.11,1.4),(j*.73+.44,5.8,1.4),.05,6,g)
g=block('belfry')
for s in [-1,1]:
    strut((s*6,-8,0),(s*6,8,0),.45,0,g)
    slab('Écluse',s*6,5.6,0,1.3,1.5,1.2,1,g,.05)
    for j in range(2):
        r=joint('Demi-portée','crown',(s*6,5.6,0),shift=(-s*2.7,0,0))
        start=pi*.5 if s<0 else -pi*.5
        for radius,m in [(3.2,6),(3.43,1),(3.08,2)]:
            arc((s*2.7,5.6,j*1.5),radius,.2 if m!=2 else .05,.32,m,r,start,start+pi,16)
        slab('Verrou',s*2.96,8.86,j*1.5,.51,.64,.64,1,r)
        strut((s*6,5.6,j*1.5),(s*3,5.6,j*1.5),.14,6,g)
        strut((s*5.88,5.6,0),(s*5.88,5.6,1.6),.19,6,g)
# Recessed fluted drum, radial access galleries and piston housings.
g=block('atrium')
for h,m,w in [(-10,1,.6),(-6,6,.35),(0,0,.45),(4,1,.25),(9,6,.5),(12,2,.12)]:
    for side in [0,pi]:
        arc((0,h,0),13,w,w,m,g,side-1.08,side+1.08,16,True)
for s in [-1,1]:
    for j in range(-3,4):
        a=j*.34;x=s*13*cos(a);z=13*sin(a)
        strut((x,-13,z),(x,14,z),.47,6,g,8)
        strut((x*.95,-13,z*.95),(x*.95,14,z*.95),.12,1,g)
        r=joint('Soufflet','bass',(x,0,z),shift=(0,1.32,0))
        for y in [-4,6]:
            strut((x,y-2,z),(x,y+1,z),1,0,r,10)
            for e in [0,1]:
                strut((x,y+e-.2,z),(x,y+e,z),1.04,1 if e else 2,r,10)
for y in [-6,-8,-11]:
    arc((0,y,0),6,.7,.8,0,g,flat=True)
    arc((0,y+.42,0),6,.12,.1,2,g,flat=True)
g=block('escapement')
for k,R in enumerate([5.7,7.45]):
    r=joint('Couronne différentielle','spin',(0,0,0),turn=(0,0,(-1)**k*tau))
    for radius,m in [(R,0),(R-.36,1),(R+.34,6)]:
        arc((0,0,-1.7*k),radius,.47 if not m else .16,.65,m,r,n=48)
    for i in range(26):
        a=i*tau/26
        strut((R*cos(a),R*sin(a),-1.7*k),((R+1.08)*cos(a+.05),(R+1.08)*sin(a+.05),-1.7*k),.19,1 if i%3 else 2,r)
for s in [-1,1]:
    strut((s*8.6,-13,-1),(s*8.6,12,-1),.6,0,g)
    strut((s*8.35,0,-1),(s*5.8,0,0),.48,1,g)
g=block('iris')
for s in [-1,1]:
    strut((s*10,-15,0),(s*10,19,0),.85,0,g,10)
    r=joint('Frein à crémaillère','unlock',(s*10,2,0),shift=(s*1.9,0,0))
    slab('Étrier',s*8.4,2,0,2,10,1.6,1,r,.1)
    for i in range(-6,7):
        x=i*1.32
        h=.18+.032*x*x
        p=joint('Volet vertical','openSky',(x,0,0),shift=(0,s*(10-.07*x*x),0),turn=(s*.26,0,0))
        slab('Lame',x,s*(h+4),0,1.24,8,.95,0,p,.07)
        slab('Arête de bronze',x-.49,s*(h+4),.493,.06,7.85,.04,1,p)
        slab('Pêne',x,s*(h+1.18),.56,.74,1.46,.17,6,p,.05)
        for k in range(3):slab('Évent',x,s*(h+.84+k*.24),.67,.51,.077,.055,3,p)
        slab('Chanfrein',x,s*h,.35,1.24,.34,.68,1,p)
        slab('Trait de feu',x,s*(h+.38),.53,.84,.075,.09,2,p)
        slab('Nervure',x,s*(h+4),.51,.16,6,.3,6,p)
    q=joint('Demi-anneau','openSky',(0,0,1),shift=(0,s*7,0),turn=(-s*pi*.48,0,0))
    arc((0,0,1),6,.48,.56,1,q,0,s*pi,24)
g=block('blocks')
for i,(x,y,z,w) in enumerate([(-7,1,2,4.6),(-1,5,-3,6),(5,0,1,4.8),(9,9,-7,3)]):
    slab('Terrasse',x,y-11,z,w,22,w,0,g)
    for j in range(3):
        slab('Attique',x,y+j*.79,z,w-j*.7,.86,w-j*.7,6 if j==0 else 0,g)
        slab('Fenêtre',x,y+j*.79+.32,z,w-j*.7+.05,.092,w-j*.7+.05,2,g)
    if i%2:strut((x,y+2,z),(x,y+6,z),.15,1,g)
    for k in range(5):
        for j in range(3):
            slab('Bureaux',x+(j-1)*.84,y-1.2-k*1.56,z+w/2+.03,.46,.27,.06,2 if (i+k+j)%4==0 else 9,g)
    for j in range(3):
        slab('Loggia',x,y-j*2-2,z,w+.14,.26,w+.14,6 if j else 1,g)
# The transverse express and its station are one rig. Embedded train windows
# are deliberately small enough to give a scale to the larger structures.
g=block('expressway')
for s in (-1,1):
    strut((s*23,-21,0),(s*23,1,0),.61,0,g,8)
    strut((s*23,-4,0),(s*16,-.1,0),.21,6,g)
    slab('Abri',s*23,.91,0,8,2,2.1,0,g,.12)
    slab('Marquise',s*23,1.98,0,8.35,.17,2.5,1,g)
    for k in range(6):slab('Panneau',s*(20+k),.81,1.07,.64,.41,.05,2,g)
for y,m in [(-.6,6),(-.21,1),(-.04,2)]:
    strut((-26,y,0),(26,y,0),.23 if m!=2 else .055,m,g,6)
for i in range(-10,11):
    strut((i*1.72,-.61,.12),(i*1.72+.8,-.13,.12),.065,6,g)
r=pivot('Étoile • automotrice','tram',Z,[(i/24,(-23+46*i/24,0,0),Z,U) for i in range(25)])
for i in [-1,0,1]:
    slab('Express',2.3*i,.47,0,2.25,.78,.85,4,r,.08,.28)
    slab('Toit émaillé',2.3*i,.86,0,2.17,.085,.83,7,r)
    for j in range(-2,3):slab('Hublot',2.3*i+j*.35,.52,.436,.26,.27,.03,2,r)
# Copper vault and open cutaway of the compression well.
g=block('generator')
for s in [-1,1]:
    for j in range(3):
        strut((s*(9+j*.44),-14,-12),(s*(9+j*.44),13,12),.14,1 if j else 6,g)
    for x in [9,10,11]:
        strut((s*x,12,-12),(s*x,12,12),.29,1,g)
    for z in [-9,9]:
        strut((s*9,11,z),(s*3,8,z),.17,6,g)
        strut((s*9,-11,z),(s*4,-8,z),.39,6,g)
for j in range(7):
    z=(j-3)*3
    arc((0,5,z),9,.53,.42,1 if j in [0,6] else 0,g,0,pi,18)
    strut((-9,9,z),(9,9,z),.09,2 if j in [0,6] else 1,g)
r=joint('Roue à aubes','spin',(0,-7,0),turn=(0,tau,0))
for i in range(16):
    a=tau*i/16
    strut((1.2*cos(a),-7,1.2*sin(a)),(6*cos(a+.28),-7,6*sin(a+.28)),.32,1,r)
arc((0,-7,0),1.42,.24,1,2,r,flat=True)
arc((0,-7,0),5.97,.45,.78,6,r,flat=True)
g=block('crownRoof')
for a in (-1,1):
    strut((a*2.7,-23,0),(a*2.7,1,0),.47,6,g)
    for j in range(3):
        strut((a*(2.5-j*.73),.1,0),(a*(2.5-j*.73),3+j*1.36,0),.14,1,g)
        strut((a*(2.5-j*.73),3+j*1.36,0),(a*(2.5-j*.73),3.18+j*1.36,0),.19,2,g)
for y,w,m,h in [(-10,7,0,19),(-.38,7.63,1,.33),(-.14,7.66,2,.07),(.17,7.5,6,.51),(.61,5,0,.62),(.97,5,1,.16)]:
    slab('Couronnement',0,y,0,w,h,w,m,g,.034,.8)
for i in range(5):slab('Lanterneau',0,1.1,i*.81-1.6,3,.33,.56,9,g,.1)
