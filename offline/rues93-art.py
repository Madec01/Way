"""Orphéon. Independent press, underside street, lock gates, register and seal."""
from math import atan, sqrt
from mathutils import Matrix
exec((root/'offline/orch89-art.py').read_text().split('def hall')[0])
def body(name):
    asset(name)
    return pivot('Bâti','rest',Z,[])
def clip(name,ctrl,parent,origin,frames):
    j=pivot(name,ctrl,origin,[(f,p,r,U) for f,p,r in frames],parent)
    for c in j.animation_data.action.fcurves:
        for pt in c.keyframe_points:pt.interpolation='LINEAR'
    return j
def arc(g,name,a,b,r,R,z,w,m,n=12):
    rows=[]
    for i in range(n+1):
        q=a+(b-a)*i/n
        rows.append([(x*cos(q),x*sin(q),z+y) for x,y in [(r,-w/2),(R,-w/2),(R,w/2),(r,w/2)]])
    loft(name,rows,m,g)
def cab(g,x,y,z,w,h,b):
    # Small setbacks and fluted mullions on the exposed reverse.
    prism('Charpente',x,y,z,w,h,b,3,g)
    for k in (-1,1):
        prism('Bandeau',x,y+k*h*.47,z,w+.14,.12,b+.18,1,g)
        prism('Verre fumé',x,y,z+k*b*.51,w*.81,h*.72,.06,9,g)
        for i in [-1,0,1]:
            prism('Nervure',x+i*w*.33,y,z+k*(b/2+.088),.076,h*.88,.12,6 if i else 1,g)
        prism('Soupirail',x,y-.24*h,z+k*(b/2+.16),w*.58,.064,.05,2,g)

g=body('cadran')
# Three unequal arcs. The two blue bands agree at the six mating surfaces.
hub=axis('Axe de lecture','edge',Z,(0,2.4,0),(0,1.56,0),parent=g)
for i,(a,b) in enumerate([(0,.5),(.5,7/6),(7/6,2)]):
    a*=pi;b*=pi;mid=(a+b)/2
    x,y=cos(mid),sin(mid)
    h=clip('Secteur '+str(i),'part'+str(i),hub,(3.7*x,3.7*y,0),[
        (0,Z,Z),(.1,(.4*x,.4*y,0),Z),
        (.35,(3.4*x,3.4*y,(-1)**i*1.6),(.48,.8,(-1)**i*.5)),
        (.56,[(7,-1,0),(-6,1,1),(-1,10,-1)][i],(1.33,(-1)**i*2.85,(-1)**i*1.1)),
        (.78,(2*x,2*y,-1),(0,(-1)**i*5.5,.32)),
        (.92,(.08*x,.08*y,0),(0,(-1)**i*tau,0)),
        (1,Z,(0,(-1)**i*tau,0))])
    for r,R,z,w,m in [(2.88,4.4,0,.8,1),(3.25,4.12,.41,.13,3),(3.49,3.76,.49,.11,9),(3.51,3.58,.565,.048,5),(2.91,3.07,.46,.18,7),(3.14,4.08,-.42,.09,4),(3.7,3.81,-.48,.1,6)]:
        arc(h,'Filet continu',a,b,r,R,z,w,m,16)
    arc(h,'Couronne',mid-.175,mid+.175,4.37,5.35,0,.82,1,4)
    arc(h,'Dent',mid-.12,mid+.12,4.54,5.19,.42,.09,6,3)
    for q in (a+.083,b-.083,mid):
        for z in (-.54,.56):disc(h,3.96*cos(q),3.96*sin(q),z,.115,7)
    for k in range(7):
        q=a+(k+.5)*(b-a)/7
        arc(h,'Évent',q-.027,q+.027,3.1,3.38,.49,.13,0,1)
g=body('rue')
# One segment of the inverted tramway, repeated also on the four turbogenerator flanks.
g=axis('Secteur de centrale','quadrant',Z,turn=(0,0,tau),parent=g)
h=clip('Tourillon de quartier','roll',g,Z,[(0,Z,Z),(.14,Z,(0,0,-.045)),(.77,Z,(0,0,1.605)),(1,Z,(0,0,pi/2))])
for k in [-1,1]:
    prism('Rail',k*3.86,5.97,0,.42,.43,11.98,0,h)
    prism('Cuivre',k*3.86,5.72,0,.21,.08,12,1,h)
    tube('Conduite',[(k*4.25,6.53,z) for z in [-6,6]],.175,1,h,8)
    for i in range(3):
        z=i*4-4
        j=clip('Dalle réversible','page'+str(i),h,(k*3.78,6.24,z),
        [(0,Z,Z),(.1,(0,-.2,0),Z),(.56,(0,.57,0),(.18,0,-k*1.54)),(.85,(0,.51,0),(0,0,-k*2.75)),(1,(0,.5,0),(0,0,-k*2.62))])
        prism('Dalle',k*1.94,6.3,z,3.72,.38,3.86,9,j)
        prism('Voile',k*1.94,6.055,z,3.52,.11,3.46,3,j)
        for a in [-1,1]:
            prism('Glissière',k*1.94,5.97,z+a*1.72,3.56,.075,.09,1,j)
            rod(j,(k*.35,6.68,z+a*1.37),(k*3.5,6.68,z-a*1.37),.057,6)
        cab(j,k*1.96,7.77,z,2.74,2.44,2.51)
        prism('Balcon',k*1.94,8.48,z,3.31,.14,3.39,1,j)
        prism('Balustrade',k*1.94,8.79,z+1.6,3.31,.45,.09,6,j)
        prism('Pointe',k*1.94,9.43,z,1.7,.93,1.8,0,j)
g=body('machine')
for side in [-1,1]:
    y=side*5.22
    j=axis('Bielle','jack' if side<0 else 'echo',(0,y,0),(0,-side*1.29,0),parent=g)
    for k in [-1,1]:
        x=k*1.85
        for w,m,r in [(0,1,.25),(.28,6,.17)]:
            rod(j,(x+w,y,0),(x+w,y+side*2.47,0),r,m)
        disc(g,x,y,0,.48,1)
        disc(j,x,y,.3,.22,7)
    prism('Plateau',0,y,0,4,.34,1.58,0,j)
    for i in range(5):prism('Pression',0,y+side*(.33+i*.29),0,2.24,.148,1.04,1 if i%2 else 4,j)
g=body('bride')
for k in [-1,1]:
    prism('Tablier',k*2.95,-2.62,0,.42,.44,3.99,0,g)
    prism('Joue',k*2.7,-2.43,0,.096,.14,3.98,1,g)
    rod(g,(k*3.14,-2.34,-2),(k*3.14,-2.34,2),.07,6)
    for i in range(4):
        prism('Cran',k*2.96,-2.29,i-1.6,.41,.24,.31,1 if i==0 else 6,g)
    rod(g,(k*2.81,-2.71,0),(k*4.24,-3.93,0),.09,1)
g=body('rame')
for i in [-1,0,1]:
    cab(g,0,0,i*3.64,1.46,1.21,3.35)
    for k in [-1,1]:
        for w in range(-2,3):prism('Baie',k*.745,0,i*3.64+w*.55,.08,.51,.36,2,g)
        rod(g,(k*.46,.76,i*3.64-1),(k*.46,1.42,i*3.64),.07,1)
g=body('pavillon')
for i in range(12):
    a=i*tau/12
    j=axis('Côte de pavillon','bell',(cos(a)*1.6,sin(a)*1.6,0),turn=(-sin(a)*.67,cos(a)*.67,0),parent=g)
    arc(j,'Terrasse',a-.224,a+.224,1.48,2.05,1.54,3.3,1,4)
    arc(j,'Ouïe',a-.17,a+.17,1.75,2.15,3.12,.28,4,4)
    arc(j,'Lèvre',a-.252,a+.252,1.39,2.23,3.41,.2,7,5)
    rod(j,(cos(a)*2.1,sin(a)*2.1,0),(cos(a)*2.1,sin(a)*2.1,3.32),.077,6)
g=body('conduit')
for k in [-1,1]:
    tube('Retour',[(k*4.18,-2.2+8.13*i/32,8*sin(pi*i/32)) for i in range(33)],.22,1,g,9)
    for i in range(8):
        rod(g,(k*4.18,-2.2+8.13*i/8,8*sin(pi*i/8)),(k*5.91,-2.2+8.13*i/8,8*sin(pi*i/8)),.13,6)
g=body('rotor')
for i in range(12):
    a=i*tau/12
    j=clip('Pales de pression','release'+str(i%3),g,(7*cos(a),7*sin(a),0),[
        (0,Z,Z),(.15,(-.29*cos(a),-.29*sin(a),0),Z),
        (.61,(1.8*cos(a),1.8*sin(a),.44),(sin(a)*1.12,-cos(a)*1.12,.21)),
        (.89,(4.32*cos(a),4.32*sin(a),-.5),(sin(a)*2.66,-cos(a)*2.66,.08)),
        (1,(4.2*cos(a),4.2*sin(a),-.5),(sin(a)*2.55,-cos(a)*2.55,0))])
    arc(j,'Rosace',a-.246,a+.246,4.61,8.16,0,1.13,0,4)
    arc(j,'Émail',a-.209,a+.209,5.16,7.81,-.58,.13,4,4)
    arc(j,'Compas',a-.238,a+.238,4.53,5.11,.26,.84,1,4)
    arc(j,'Talonnette',a-.21,a+.21,7.02,7.48,.62,.18,6,4)
    disc(j,7*cos(a),7*sin(a),.72,.38,1)
    rod(j,(4.9*cos(a),4.9*sin(a),.62),(7*cos(a),7*sin(a),.62),.095,7)

# Towers on a common 10-metre foundation. Recessed bass pistons move independently.
g=body('facade')
cab(g,0,-1,-2.4,6.1,29,4.2)
for k in [-1,1]:
    prism('Contrefort',k*3.1,-1,.16,.47,28,2.1,0,g)
    for i in range(-4,5):
        h=i*3
        prism('Serre',k*3.08,h,.4,.7,.43,2.2,1,g)
        prism('Fluide',k*3.08,h+1.4,1.23,.12,2.14,.11,2 if i%3 else 5,g)
        rod(g,(k*2.7,h-1.6,.68),(k*2.7,h+1.6,.68),.139,1)
for i in [-1,0,1]:
    y=i*6.62
    j=clip('Suspension','punch'+str(i+1),g,(0,y,0),[(0,Z,Z),(.25,(0,0,-.17),Z),(.56,(0,0,.24),Z),(1,(0,0,.75),Z)])
    for a in range(8):
        q=a*tau/8
        arc(g,'Joint',q+.02,q+.76,2.44,2.71,1,.62,1,6)
        arc(g,'Repère',q+.14,q+.53,2.51,2.63,1.33,.16,7,5)
    for r,R,z,w,m in [(1.9,2.4,.74,.5,0),(1.72,1.95,.76,.35,6),(.98,1.74,.47,.35,3),(.77,1,.87,.54,4),(.05,.78,.85,.67,1)]:
        arc(j,'Cône',0,tau,r,R,z,w,m,32)
    disc(j,0,y,1.23,.5,6)
    for ob in list(j.children):
        if ob.name.startswith('Cône'):ob.data.transform(Matrix.Translation((0,y,0)))
    for ob in list(g.children):
        if ob.name.startswith(('Joint','Repère')) and 'offset' not in ob:
            ob.data.transform(Matrix.Translation((0,y,0)))
            ob['offset']=True
cab(g,0,14,-2,4,3.8,3.6)
for k in [-1,1]:rod(g,(k,15,-2),(k,18+k,-2),.12,1)
g=body('belvedere')
for x,y,w,h in [(-3,0,5,39),(1,3,3,42),(4,-4,4,28)]:
    cab(g,x,y,0,w,h,7)
    for i in range(-4,5):
        prism('Étage',x,y+i*h/10,0,w+.36,.43,7.44,0,g)
        prism('Verrière',x,y+.56+i*h/10,3.71,w*.75,.18,.11,2 if i%3 else 5,g)
    rod(g,(x,y+h/2,0),(x,y+h/2+6,0),.17,1)
# Two bowed half strings meet at the jaw. All clip samples use a shared apex.
g=body('pince')
pull=[(0,0),(.18,.19),(.44,1),(.48,-.41),(.56,.28),(.65,-.16),(.78,.089),(.91,-.045),(1,0)]
for j in range(3):
    y=2.57+j*.41
    for side in (-1,1):
        half=5.9
        cable=pivot('Corde '+str(j),'pluck'+str(j),(half*side,y,0),[
          (f,Z,(0,0,-side*atan(v*.81/half)),(sqrt(1+(v*.81/half)**2),1,1)) for f,v in pull],g)
        rod(cable,(side*half,y,0),(0,y,0),.048,2 if j==0 else 1)
        disc(g,side*half,y,0,.24,7)
h=clip('Pince','jaw',g,(0,4.2,0),[(0,Z,Z),(.2,(0,-.8,0),Z),(.56,(0,.07,0),Z),(.74,(0,.48,0),(0,0,.64)),(1,Z,Z)])
prism('Étrier',0,4.54,0,1.1,1.64,.8,0,h)
for k in [-1,1]:
    rod(h,(k*.46,4.15,0),(k*.2,3.54,0),.11,1)
    disc(h,k*.42,4.26,.4,.21,4)
    rod(g,(k*6.7,-2,0),(k*5.77,3.91,0),.29,1)
    rod(g,(k*5.77,3.91,0),(k*.43,5.51,0),.22,6)
    prism('Came',k*3.1,4.87,0,1.22,.84,.82,4,g)
    disc(g,k*3.1,4.87,.51,.5,1)
