"""Marqueterie, soupape de scène et main de la soliste."""
exec((root/'offline/loges90-art.py').read_text().split('def work')[0])
asset('lace')
g=joint('Balancier','tilt',org=(3.53,0,0),r=(.36,0,-.17))
for side in [-1,1]:
    for w in [0,.28]:
        wire(g,2 if w else 6,[Vector((3.57-w-.43*sin(i*pi/14),side*i*.29,.12*cos(i*pi/7))) for i in range(15)],.035 if w else .084,'Ogive')
    for i in range(4):
        brick(g,4,3.54,side*(.66+i*.8),0,.46,.54,.25,.04)
        brick(g,2,3.3,side*(.66+i*.8),0,.025,.44,.28)
for i in range(-2,3):
    key=joint('Échappement '+str(i),'key'+str(i+2),g,(3.65,.29*i,0),r=(0,-.72,0))
    brick(key,1 if i%2 else 0,3.26,i*.29,0,1.22-.12*abs(i),.247,.38,.029)
    brick(key,2,3.01+.06*abs(i),i*.29,.208,.18,.246,.04)
asset('lid')
g=joint('Paupière','breath',org=(0,4.23,0),s=(1,2.1,1))
for i in range(-9,10):
    x=i*.397
    y=3.36-.73*(x/3.8)**2
    j=joint('Lame','fan',g,(x,4.21,0),r=(.49,0,x*.035))
    brick(j,4,x,(4.26+y)/2,0,.395,4.26-y,.62,.03)
    brick(j,2,x,y,0,.395,.071,.71)
    brick(j,0,x,y+.14,.346,.257,.16,.045)
for z in [-.4,.4]:
    wire(g,2,[Vector((i*.2,3.32-.73*(i/19)**2,z)) for i in range(-19,20)],.045,'Liseré')
asset('hatch')
g=joint('Trapillon','open',org=(3.83,-3.87,0),r=(0,0,1.49))
brick(g,0,1.93,-3.93,0,3.82,.14,7.88,.028)
for i in range(6):
    brick(g,6,1.93,-4.14,1.4*i-3.5,3.82,.27,.11)
    brick(g,2,1.93,-3.844,1.4*i-3.5,3.78,.036,.054)
for x in [.12,.29,3.75]:
    brick(g,2,x,-3.84,0,.05,.05,7.9)
asset('forest')
g=joint('Cadre','rest')
for side in [-1,1]:
    brick(g,4,4.71,side*5,0,3.42,.37,.45,.06)
    brick(g,2,4.71,side*4.77,0,3.53,.1,.52)
for i in range(10):
    x=3.05+.36*i
    j=joint('Corde','key'+str(i),g,org=(x,0,0),d=(.13,0,0),r=(.062,0,0))
    wire(j,5 if i%3==0 else 2,[Vector((x,4.79*k,0)) for k in [-1,1]],.019+.013*(i%3),'Bronze')
    for side in [-1,1]:
        brick(j,6,x,side*(3.74+.61*sin(i*.62)),0,.16,.68,.18,.026)
        brick(j,2,x,side*(3.74+.61*sin(i*.62)),0,.23,.19,.25,.027)
# Bind the signet to the actual knuckle, with its original wrist and rail.
def signet(a):
    for x in [.445,.53,.615]:
        wire(a,2,[Vector((x,.91+.19*cos(.55+i*.28),.19*sin(.55+i*.28))) for i in range(19)],.051,'Chevalière fendue')
    for x in [.45,.6]:
        brick(a,8,x,.912,.225,.084,.144,.082,.021)
source=(root/'offline/hands90-art.py').read_text().split('for name in lowModels:')[0]
exec(source.replace("        b=joint('Phalange", "        if i==0:signet(a)\n        b=joint('Phalange"))
organ('clavier')
organ('pince')
