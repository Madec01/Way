"""A 16 metre bay. Road x ±3, instrumental row x 3–10, rail and skyline beyond."""
from mathutils import Matrix
library={}
with bpy.data.libraries.load(str(root/'art/orchestra.blend')) as (source,dest):
    dest.objects=source.objects
for o in dest.objects:
    if o and o.type=='MESH':
        library.setdefault(o['part'],[]).append(o)

def joint(name,control,origin=Z,loc=Z,rot=Z,scale=U,parent=None):
    return pivot(name,control,origin,[(0,Z,Z,U),(1,loc,rot,scale)],parent)

def fixed(label):
    return pivot(label,'bass',Z,[])
def box(x,y,z,w,h,d,m,g,b=0):
    return mesh('Casing',[(x+a*w/2,y+c*h/2,z+e*d/2) for e in (-1,1) for a,c in [(-1,-1),(1,-1),(1,1),(-1,1)]],
         [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],m,g,b)
# V75 strip, lathe and tube sections.
old=(root/'offline/orchestra-blender.py').read_text()
exec(old[old.index('def strip'):old.index('def box')])
def blade(name,path,depth,m,g,b=.01):
    n=len(path)
    mesh(name,path+[(x,y,z-depth) for x,y,z in path],[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m,g,b)

def original(o,rig,center,scale=1,material=None):
    m={
        'Blue steel':0,'Brushed gold':1,'Ivory':7,'Graphite':3,'Red lacquer':4,'Arc':5,'Bronze':1
    }.get(o.data.materials[0].name.split('.')[0],0)
    mesh(o.name.split('.')[0],[v.co*scale+Vector(center) for v in o.data.vertices],[tuple(f.vertices) for f in o.data.polygons],m if material is None else material,rig)

def drivers(x,y,z,r,frame):
    # No slab across the moving cone. The outer suspension stays on the baffle.
    lathe('Recess',x,y,[(1.045*r,z+.04*r),(1.05*r,z-.47*r),(.001,z-.47*r)],3,frame,28)
    coil=joint('Voice coil','coil',(x,y,z),scale=(1,1,2.1),parent=frame)
    punch=joint('Suspension','punch',(x,y,z),loc=(0,0,-.106*r),parent=frame)
    tweeter=joint('Compression drivers','treble',(x,y+1.35*r,z),loc=(0,0,-.067*r),parent=frame)
    for k in [0,1]:
        for o in library[k]:
            if not o.name.startswith(('Driver','Bolt')):continue
            little=min(v.co.y for v in o.data.vertices)>1
            g=frame
            if k:g=tweeter if little else punch
            if little and not k and max(v.co.z for v in o.data.vertices)<.1:continue
            original(o,g,(x,y,z),r)
    lathe('Induction',x,y,[(.29*r,z-.21*r),(.26*r,z-.18*r)],1,coil,24)
    for sign in (-1,1):
        lathe('Treble housing',x+sign*.32*r,y+1.35*r,[(.31*r,z+.04*r),(.315*r,z-.21*r),(.001,z-.21*r)],3,frame,16)
def fins(x,y,z,w,h,n,g,m):
    for j in range(n):
        box(x,y+j*h/n,z,w,h/n*.32,.073,m if j%4 else 6,g)

# A subwoofer skyscraper with an independent telescoping crown.
asset('tower')
base=fixed('Resonance block')
breath=joint('Pneumatic storey','bass',(0,5,0),loc=(0,.26,0),parent=base)
box(0,3,-2.62,5.6,11,3.06,0,base,.22)
box(0,9.3,-2.24,4.92,5.8,2.2,3,breath,.2)
box(0,12.95,-2.31,3.47,1.95,1.67,6,breath,.15)
box(-.74,15,-2.1,.087,2.55,.087,2,breath)
drivers(0,1.04,0,2.03,base)
drivers(0,6.17,-.18,1.24,breath)
for s in [-1,1]:
    cheek=joint('Cooling shutter','deploy',(s*2.7,.1,-.4),rot=(0,s*.2,0),parent=base)
    box(2.42*s,3,-.67,.53,10.8,1.32,4,cheek,.09)
    box(2.43*s,3,.01,.101,10.4,.08,5,cheek)
    pipe([(s*2.12,-2.45,.04),(s*2.12,2.27,.04),(s*1.58,3.24,.04),(s*1.58,4.17,.04),(s*1.97,4.66,-.16),(s*1.97,10.5,-.32)],.109,1,base)
    fins(s*1.58,5.25,-.67,.46,3.12,12,breath,2)
    for j in range(4):
        box(s*2.81,3,-1.57-j*.59,.086,9.8,.26,6 if j%2 else 5,base)
fins(0,-2.09,.04,3.43,.88,6,base,6)
for i in range(4):fins((i-1.5)*.98,8.69,-1.104,.84,3.09,12,breath,5 if i%2 else 2)

# A pair of entire sliding bass buildings, rolling on tracks beyond the road.
asset('lock')
leaf=joint('Drop rail','gate',loc=(5.57,0,0))
for i,(x,y,r) in enumerate([(2.61,.64,2.18),(2.61,6.35,1.72)]):
    drivers(x,y,0,r,leaf)
box(2.66,4,-1.88,5.23,12.6,1.59,3,leaf,.15)
for x in [.235,5.041]:
    box(x,4,-.54,.31,12.6,1.18,6,leaf,.052)
    box(x,4,.09,.158,12.5,.09,8,leaf)
    box(x,10.81,-1.07,.42,1.42,.84,1,leaf,.09)
for y in [-1.96,4.47,9.59]:
    box(2.64,y,-.4,4.48,.29,1,1,leaf,.07)
    box(2.64,y,.125,4.45,.061,.05,2,leaf)
for i in range(8):
    box(.63+.57*i,10.6,-1.41,.4,1.4+sin(i)*.56,1,0,leaf,.07)

# Copper exchange. Piston rods slide within their sleeves. Keep the port clear.
asset('horn')
body=fixed('Valve house')
for g in range(2,7):
    rig=body
    if 3<=g<=5:rig=joint('Valve '+str(g-2),'key'+str(g-2),loc=(0,-.48,0),parent=body)
    if g==6:rig=joint('Slide','slide',loc=(1.03,0,0),parent=body)
    for o in library[g]:
        original(o,rig,(-1.3,2.94,1.75),1.46)
box(0,-.55,-1.62,6.1,3.92,4.25,0,body,.24)
box(.7,4.86,-4.47,4.69,9.5,1.63,3,body,.21)
box(.7,11.3,-4.58,3.28,3.63,1.42,4,body,.19)
fins(.7,6.65,-3.62,3.81,2.54,10,body,2)
fins(-.97,-1.84,.53,3.5,2.82,10,body,5)
for i in range(3):
    pipe([(-2.39+i*.34,-2.45,.74),(-2.39+i*.34,.93,.74),(-2.39+i*.34,1.38,.21),(-2.39+i*.34,1.38,-1.5)],.12,1,body)
    pipe([(2.2+i*.34,-2.45,.59),(2.2+i*.34,1.13,.59),(2.2+i*.34,2.1,-.44),(2.2+i*.34,7.61,-.44),(2.2+i*.34,8.27,-1.13),(2.2+i*.34,8.27,-3.68)],.133,1,body)
# Glass cabinet edge and gold frame round the working valves.
for x in [-.94,.76]:
    box(x,4.87,.13,.076,1.67,.08,6,body)
    box(x,4.87,.18,.024,1.57,.013,5,body)
box(-.09,5.72,.13,1.78,.094,.1,1,body)
box(-.09,4.93,.155,1.61,1.44,.021,9,body)

# Outer rail corridor and skyline. Lights are separate window reveals, not decals.
asset('skyline')
block=fixed('Superblock')
for j,(x,z,w,d,h) in enumerate([(1,5,4,4,18),(6,2,4,8,27),(2,-3,3.8,5,12),(11,-4,4,5,32)]):
    box(x,h*.5-10,z,w,h+12,d,0,block,.19)
    roof=h-4
    box(x,roof+.66,z,w*.76,1.34,d*.74,6,block,.09)
    box(x,roof+2.46,z,.11,3.15,.11,8,block)
    for k in range(13):
        y=roof-.61-k*1.25
        for sign in (-1,1):
            box(x+w*.234*sign,y,z+d*.5+.021,w*.42,.23,.04,5 if (k+j)%5 else 2,block)
        box(x-w*.5-.021,y,z,.04,.14,d*.77,2 if j%2 else 5,block)
    box(x-w*.5-.055,roof-4,z+d*.36,.08,7.85,.088,8,block)
box(-3,1.42,0,2.38,.36,7.98*2,0,block,.045)
box(-4.2,1.49,0,.052,.09,15.95,5,block)
for z in [-6,6]:
    box(-3,-6.84,z,.69,16.18,.92,6,block)
    box(-1.77,1.43,z,.46,.38,.42,4,block)
asset('express')
train=fixed('Maglev')
box(0,0,0,1.74,1.56,12,7,train,.31)
box(0,0,5.9,1.42,1.16,.65,0,train,.22)
for j in range(8):
    box(-.876,.09,(j-3.5)*1.37,.029,.64,1.08,5,train,.012)
box(-.884,-.38,0,.024,.12,11.63,8,train)
for s in [-1,1]:box(s*.52,-.23,6.24,.23,.098,.053,2,train)

# An induction turbine: a rotating vane stack and two separating half hoops.
asset('reactor')
station=fixed('Plant')
box(6.7,1.54,-1.7,5.25,7.65,4.24,0,station,.28)
box(6.7,3.2,-4.58,4.25,10.96,1.46,4,station,.13)
for y in [-1.62,5.1]:
    box(6.7,y,.46,5.34,.32,.4,6,station,.08)
    box(6.7,y,.68,5.14,.074,.04,2,station)
lathe('Turbine shroud',6.7,1.86,[(2.66,.35),(2.62,.76),(2.48,.88),(2.26,.78),(2.23,.37)],6,station,40)
lathe('Shroud light',6.7,1.86,[(2.44,.886),(2.35,.86)],8,station,40)
rotor=pivot('Impulse rotor','spin',(6.7,1.86,.52),[(i/8,Z,(0,0,tau*i/8),U) for i in range(9)],station)
lathe('Rotor',6.7,1.86,[(.72,.44),(.67,.92),(.5,1.11),(.003,1.11)],1,rotor)
lathe('Plasma',6.7,1.86,[(.45,1.13),(.37,1.31),(.001,1.38)],5,rotor)
def radial(x,y,r,a,z):
    return (x+r*cos(a),y+r*sin(a),z)
for i in range(14):
    a=tau*i/14
    blade('Helical fan',[radial(6.7,1.86,r,a+u,z) for r,u,z in [(.6,0,.71),(1.43,.04,.71),(2.18,.31,.71),(2.16,.57,.65),(1.46,.27,.68),(.62,.23,.71)]],.082,1 if i%2 else 6,rotor)
for i in range(3):
    pipe([(5.12+i*1.52,4.9,-1.72),(5.12+i*1.52,7.2,-1.72),(5.12+i*1.52,7.8,-2.36),(5.12+i*1.52,7.8,-4.01)],.37,1,station)
    for j in range(3):box(5.12+i*1.52,5.89+j*.41,-1.72,.91,.12,.92,5,station,.045)
for k in range(4):
    a=(k+.5)*pi/8
    fold=joint('Flux fin','leadPitch',Z,(cos(a)*.59,sin(a)*.59,0),parent=station)
    blade('Transformer segment',[radial(0,0,r,a+u,3.84) for r,u in [(4.42,-.175),(4.97,-.175),(5.34,0),(4.97,.175),(4.42,.175)]],.6,6,fold,.045)
    blade('Edge',[radial(0,0,r,a+u,3.87) for r,u in [(4.48,-.17),(4.63,-.17),(4.63,.17),(4.48,.17)]],.028,5,fold)
box(5.3,.44,3.32,1.62,5.48,1.34,0,station,.15)
box(5.34,.6,4.03,1.08,4.52,.11,4,station)
fins(5.34,-1.21,4.1,.85,3.9,12,station,2)
# Elevated roof gardens: a folded prism wrapped inside a counter-rotating helix.
asset('spire')
shaft=fixed('Transmission mast')
box(6,-2.71,0,4.98,3.92,5.3,0,shaft,.32)
box(6,-.54,0,4.73,.46,4.74,6,shaft,.11)
crystal=joint('Oscillator','synth',(6,-.28,0),scale=(1,1.41,1),parent=shaft)
for i in range(6):
    a=i*tau/6
    pt=lambda angle:(6+1.23*cos(angle),1.81,1.23*sin(angle))
    mesh('Prism',[(6,-.3,0),pt(a),pt(a+tau/6),(6,5.6,0)],[(0,1,2),(2,1,3)],5 if i%3==0 else 6,crystal)
for s in [-1,1]:
    helix=pivot('Vortex','spin',(6,0,0),[(i/8,Z,(0,s*tau*i/8,0),U) for i in range(9)],shaft)
    path=[(6+(1.65+.54*(s==1))*cos(i*.22),-.24+i*.185,(1.65+.54*(s==1))*sin(i*.22)) for i in range(38)]
    pipe(path,.12,1,helix)
    pipe([(x,y+.131,z) for x,y,z in path],.025,5 if s==1 else 8,helix)
