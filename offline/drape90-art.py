# Right panel. Y up. Camera at positive Z. Contact studs move on guide rails.
exec((root/'offline/iris83-forms.py').read_text())
asset('curtain')
# Pressed pinch line at waist and heavier pleats lower down.
silk=joint('Velours • coulisse','open',org=(5,0,0),s=(.25,1,1))
def curtain(u,v):
    y=4*v
    pinch=.24+.76*(1-math.exp(-7*v*v))
    x=.6+4.4*u+.14*sin(v*4)*(1-u)*pinch
    sag=.25*sin(pi*u)*(1-.9*u)
    y-=sag
    wave=(u*6.4+.22*v*math.exp(-5*u)+.038*sin(7*u+v))*tau
    z=.24*pinch*cos(wave)+.12*sin(2*wave)*pinch+.18*math.exp(-16*u-8*v*v)
    z+=.11*sin(23*v+.82*wave)*math.exp(-3.2*u-7*v*v)
    return Vector((x,y,z))
for i in range(6):
    profile('Velours',silk,3,[[curtain((i+a/10)/6,j/10) for a in range(11)] for j in range(-10,11)])
for u,w,m in [(0,.072,2),(.026,.015,5),(.048,.011,2)]:
    wire(silk,m,[curtain(u,i/14)+Vector((0,0,.026)) for i in range(-14,15)],w,'Galon')
for v in [-.93,.96,-.966]:
    wire(silk,2,[curtain(i/66,v)+Vector((0,0,.054)) for i in range(67)],.018,'Galon')
for j in range(6):
    a=j/6
    wire(silk,2,[curtain(a+i/48,.942-.17*sin(i*pi/8))+Vector((0,0,.32)) for i in range(9)],.041,'Festons')
    for s in [-1,1]:
        wire(silk,5,[curtain(a+i/48,.878-.174*sin(i*pi/8))+Vector((.008*s,0,.32)) for i in range(9)],.011)
    for i in range(7):
        p=curtain(a+i/42,-.97)
        wire(silk,2,[p,p+Vector((.012,-.19-.11*sin(i*pi/7),.032))],.027,'Stud • frange')
def stud(ctrl,x,z,d):
    k=joint('Prise','open',org=(x,0,z),d=(d,0,0))
    def band(m,rings):
        profile('Piton',k,m,[[pol(i*tau/16,r,h)+Vector((x,0,z)) for i in range(16)] for r,h in rings],True)
    band(2,[(.12,-.32),(.17,-.135),(.16,-.05),(.11,-.028),(.085,-.013)])
    band(5,[(.089,-.014),(.055,-.004),(0,0)])
stud('curtain',.6,.39,3.3)

# Lacquer backing, carved archivolts with a scalloped throat and ridged keystone.
asset('frame')
rail=joint('Archivolte • ouverture','open',org=(1.52,0,0),d=(2.6,0,0))
def arch(a,r,z):
    return pol(a,r+(.09*cos(12*a)+.11*cos(4*a))*(1-max(0,min(1,(r-2.6)/1.8))),z)
def bevel(j,m,rings,n=36):
    profile('Cintre',j,m,[[arch((i/n-.5)*pi*.5,r,h) for i in range(n+1)] for r,h in rings])
bevel(rail,0,[(1.76,-.28),(1.76,.11),(4.62,.11),(4.62,-.28),(1.76,-.28)])
bevel(rail,2,[(1.77,-.27),(1.74,.22),(1.81,.33),(1.91,.32),(1.94,.27)])
bevel(rail,1,[(1.91,.17),(1.97,.28),(2.09,.29),(2.14,.24),(2.25,.25),(2.28,.17)])
bevel(rail,3,[(2.29,.15),(2.45,.18),(3.35,.17),(3.39,.19)])
bevel(rail,2,[(3.37,.11),(3.42,.25),(3.52,.23),(3.58,.11)])
for i in range(-4,5):
    a=i*pi/18
    h=4.57-.4*abs(sin(a*6))
    rows=[]
    for r,z,b in [(2.32,.19,.005),(2.72,.23,.041),(3.12,.29,.065),(3.61,.39,.079),(h-.18,.27,.078),(h,.13,.015)]:
        rows.append([arch(a+b*k,r,z+(.084 if k==0 else .0)) for k in [-1,0,1]])
    profile('Claveau',rail,1,rows)
    wire(rail,2,[p[1] for p in rows],.04,'Nervure')
    for f in [-1,1]:
        pts=[arch(a+f*(.081-.053*sin(q*pi)),2.35+q*.96,.21+.08*q) for q in [i/9 for i in range(10)]]
        wire(rail,5,pts,.014)
for sign in [1,-1]:
    p=[(1.52,0,.43),(1.83,.21,.4),(2.18,.27,.35),(2.63,.19,.298),(3.05,.04,.32)]
    wire(rail,2,[Vector((x,sign*y,z)) for x,y,z in p],.085,'Boucle')
stud('frame',1.52,.52,2.6)

# The same radial and angular carrier as ocular(P) in cosmos.js. The radial
# coordinate here is in stroma units, not projected gallery units.
def striation(a,r):
    thread=sin(72*a+sin(23*a+3*r)*1.62+sin(r*9+a*7))
    return .5+.19*thread+.18*sin(39*a-r*4)+.11*sin(a*105+r*7)
for quadrant in range(4):
    asset('stroma'+str(quadrant))
    radial=joint('Sphincter • radial','squeeze',s=(.515625,.515625,1))
    steps=6
    half=pi/(4*steps)
    for group in range(steps):
        theta=pi*.5*quadrant-pi*.25+(group+.5)*half*2
        base=joint('Renvoi • secteur','rest',radial,start=(0,0,theta),r=(0,0,theta))
        key=joint('Clavier • retournement','unfold',base,(6.34,0,0),start=(0,-1.47,0))
        roll=pivot('Feuillet • rappel','wave',(6.34,0,0),[
             (0,Z,Z,U),(.21,Z,(0,.38,0),U),(.55,Z,(0,-.17,0),U),(.82,Z,(0,.045,0),U),(1,Z,Z,U)],key)
        # Backside of a pair of white keys. Keep the bevel as two strips so that
        # the edge and brass lever remain distinguishable in clay.
        for sign in [-1,1]:
            angles=[sign*.005,sign*half*.49,sign*half*.96]
            profile('Porcelaine',roll,1,[[pol(a,r,z) for a in angles]
                    for r,z in [(3.38,-.082),(3.38,-.24),(3.51,-.27),(6.44,-.27),(6.44,-.035)]])
        profile('Laiton',roll,2,[[pol(a,r,z) for a in [-half,0,half]]
                    for r,z in [(6.13,-.29),(6.14,.11),(6.32,.19),(6.44,.15)]])
        # Every fourth rib has a secondary balancing wire. Higher frequencies
        # encode relative relief as well as pigment to keep rhythm in grey.
        for m in range(10):
            a=half*(-1+(m+.5)*.2)
            centre=theta+a
            samples=[.88,1.08,1.23,1.51,1.76,1.915]
            rows=[]
            for r in samples:
                amp=striation(centre,r)
                angle=a+.008*sin(6*r+12*centre)+.006*sin(r*9+7*centre)
                radius=3.2+3.1*(r-.88)
                z=.055+.38*amp+.13*sin((r-.88)*pi)+.08*cos(4*centre-r*6)
                w=half*(.094+.013*amp)
                rows.append([pol(angle+u*w,radius,z-(.11+.045*amp)*abs(u)) for u in (-1,0,1)])
            dye=8 if striation(centre,1.51)>.32 else 9
            def ribs(name,mat,rows):
                profile(name,roll,mat,rows)
            ribs('Collerette',2 if m%3 else 5,rows[:2])
            ribs('Stroma',dye,rows[1:])
            if m%3==1:
                wire(roll,2 if m==1 else 8,[row[1] for row in rows],.019,'Stud • nervure')
