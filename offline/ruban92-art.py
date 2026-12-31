"""The twisted parterre and a complete sector of the acoustic sphincter.
Scene units are theatre metres. Y up and Z facing the incoming spectator."""
exec((root/'offline/loges90-art.py').read_text().split('def work')[0])
def clip(name,ctrl,parent,origin,evalpose):
    j=pivot(name,ctrl,origin,[(i/24,*evalpose(i/24)) for i in range(25)],parent)
    j.animation_data.action.name=name+' • '+ctrl
    for f in j.animation_data.action.fcurves:
        for p in f.keyframe_points:p.interpolation='LINEAR'
    return j
def smooth(u):
    v=max(0,min(1,u))
    return v*v*(3-2*v)
def tab(j,x,y,z,width,height,deep,m,n):
    # octagonal profile with finished mitred caps
    a=width/2;b=height/2;ex=min(a*.53,b*.53,.14)
    ring=[(-a,-b+ex),(-a+ex,-b),(a-ex,-b),(a,-b+ex),(a,b-ex),(a-ex,b),(-a+ex,b),(-a,b-ex)]
    v=[(x+u,y+w,k) for k in (z-deep*.5,z+deep*.5) for u,w in ring]
    mesh(n,v,[tuple(reversed(range(8))),tuple(range(8,16))]+[(r,(r+1)%8,(r+1)%8+8,r+8) for r in range(8)],m,j)
# The wall rail follows the left wall to the ceiling, then on to the floor. Repeated cross-ties on the
# opposite edge are the stair carriages as seen from below.
asset('warp')
turn=clip('Alidade','twist',None,Z,lambda v:(Z,(0,0,-1.5*pi*v),U))
cross=joint('Poumon','pressure',turn,d=(-.65,0,0))
for s in (-1,1):
    y=2.57*s
    brick(cross,2,4.35,y,0,.76,.26,1.37)
    brick(cross,1,3.98,y,0,.12,.19,.99)
    # Twin polished traces tie successive carriages visually.
    wire(cross,1,[Vector((3.91,y-1.42*s*u,.72+.26*u)) for u in (0,.36,.78,1)],.057,'Bride')
    rib(cross,2,[(4.62,y,0),(5.4,s*1.94,.39),(6.37,0,.52)],.28,.19)
    path=[(4.12,s*(.42+.18*i),.6+.32*sin(i*pi/12)) for i in range(13)]
    rib(cross,2,path,.14,.08)
    for k in range(2):
        wire(cross,1 if k else 2,[Vector((4.8+.28*k,y-u*.49,z)) for u,z in [(-1,-1.7),(0,0),(1,1.7)]],.044,'Stud • brin')
brick(cross,9,4.31,0,0,.32,4.97,1.48)
tab(cross,4.06,0,.02,.22,4.92,1.17,4,'Soubassement')
for k in range(4):
    sign=1 if k%2 else -1
    key=joint('Lame','pipe'+str(k),cross,(4.1,sign*2.39,k*.31-.47),r=(0,0,-.106*sign))
    brick(key,1 if k%3 else 0,3.89,.38*sign,k*.31-.47,.18,4.07,.27)
    brick(key,2,3.79,-1.39*sign,k*.31-.47,.048,.12,.27)
rib(cross,2,[(4.15,2.4,.74),(4.15,.84,.83),(4.15,0,1.04),(4.15,-.84,.83),(4.15,-2.4,.74)],.22,.13)
for y in [-1.57,0,1.57]:
    tab(cross,4.15,y,(.93 if y else 1.07),.45,.42,.18,6,'Cabochon')
    tab(cross,4.15,y,(1.05 if y else 1.19),.25,.25,.07,5,'Stud • clou')
# A second scale of masonry visible through the gaps in the twisted ribbons
asset('under')
g=joint('Miroir','fold',r=(0,0,.16))
for s in [-1,1]:
    brick(g,4,0,s*3.1,0,9,.21,5.1)
    brick(g,2,0,s*3.25,2.38,9,.15,.25)
    brick(g,3,s*4,0,0,.28,6.1,5.19)
    for i in [-2,0,2]:
        brick(g,1,s*3.76,0,i,.21,6,.25)
        brick(g,2,s*3.47,0,i,.44,.28,.46)
for r,m in [(3.12,1),(3.36,2)]:
    wire(g,m,[pol(i*pi/16,r,2.38) for i in range(17)],.12,'Balcon')
# Eight keys and eight hairpins on one moving quadrant. Each key peels from
# the box and turns with its own weight. The split lip becomes the iris skirt.
asset('tribune')
pulse=joint('Sphincter','pressure',s=(.759,.759,1))
for i in range(8):
    n=i-3.5
    a=n*pi/16
    def openPose(v):
        u=smooth((v-i*.035)/.73)
        recoil=.078*sin(pi*max(0,(v-.79)/.21))
        r=4.34+2.55*u+1.23*sin(u*pi)+recoil
        angle=a*u
        return ((r*cos(angle),r*sin(angle)+(1-u)*.74*n,-1.98+1.98*u+.22*sin(pi*u)),(0,-pi*.5*u-.48*recoil,angle),U)
    carrier=clip('Cintre '+str(i),'unfold',pulse,Z,openPose)
    action=joint('Pincement '+str(i),'key'+str(i),carrier,r=(0,.21,0))
    rebound=clip('Rappel '+str(i),'roll'+str(i),action,Z,lambda v:(Z,(0,0,v*tau),U))
    length=3.45+.25*cos(i*2.2)
    dark=i in (1,3,6)
    tab(rebound,0,0,.5*length,.23,.55,length,9 if dark else 1,'Ébène' if dark else 'Ivoire')
    tab(rebound,0,0,.3,.3,.68,.44,2,'Barillet')
    tab(rebound,0,0,length-.21,.26,.56,.11,2,'Escarboucle')
    brick(rebound,0,.133,0,.5*length,.041,.5,length-.6)
    for k in range(5):
        row=[]
        for j in range(9):
            u=j/8
            theta=u*pi*1.72+k*2+i
            y=(k-2)*.091+.029*sin(theta*2)
            x=.21+.066*cos(theta)+.073*sin(u*pi)
            z=.38+u*(length-.58)
            row.append([(x-.09,y-.057,z),(x,y,z),(x-.09,y+.057,z)])
        profile('Rétine' if k%2 else 'Stud • vaisseau',rebound,8 if k%3 else 6,row)
        if k==1:wire(rebound,5,[Vector(p[1]) for p in row],.016,'Stud • nerf')
    for s in [-1,1]:
        wire(rebound,2,[Vector((-.124,.175*s*sin(pi*j/6),.61+(length-1.11)*j/6)) for j in range(7)],.029,'Stud • lyre')
# The upper and lower jambs fan out into sectioned, varnished ciliary muscles.
asset('ciliary')
rootJ=joint('Respiration','pressure',s=(.784,.784,1))
for k in range(8):
    angle=(k-3.5)*pi/16
    def curve(v):
        u=smooth(v)
        r=(1-u)*4.88+u*7.54
        return ((r*cos(angle*u),r*sin(angle*u)+(1-u)*.798*(k-3.5),-.18*sin(pi*u)),(0,0,angle*u),(1,1+.848*u,1))
    j=clip('Segment de poulie '+str(k),'unfold',rootJ,Z,curve)
    tab(j,0,0,0,.78,.797,.76,9,'Muscle circulaire')
    tab(j,-.17,0,.384,.18,.797,.122,2,'Biseau')
    tab(j,.21,0,.38,.07,.791,.07,1,'Filet')
    for s in (-1,1):
        wire(j,8,[Vector((.21-.35*sin(pi*i/6),.38*s*i/6,.56)) for i in range(7)],.032,'Stud • arcade')
        wire(j,2,[Vector((-.25+.28*cos(pi*i/6),.23*s,.64+.16*sin(pi*i/6))) for i in range(7)],.026,'Stud • filigrane')
