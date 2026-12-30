# Globe, limbus, capillaries and moving eyelids. +Z points to the viewer.
from random import Random
exec((root/'offline/iris83-forms.py').read_text())
asset('globe')
rand=Random(35397)
R=3.55
globe=eye()
# Sclera and tapered limbal ring
lathe(globe,1,[(R*sin(a),R*cos(a)) for a in [pi-(pi-.59)*i/28 for i in range(29)]],64)
lathe(globe,3,[(2.03,2.919),(1.98,2.99),(1.89,3.073),(1.78,3.13)],80)

# Capillaries divide as they approach the limbus, taper and disappear before it.
def vein(theta,phi,span,bend,w,N,branch):
    points=[]
    for i in range(N+1):
        f=i/N
        a=theta-f*span
        q=phi+f*bend+.016*sin(14*f)+rand.uniform(-.011,.011)
        points.append(pol(q,(R+.006)*sin(a),(R+.006)*cos(a)))
        if branch and i in (3,6):
            vein(a,q,min(.39,a-.63),rand.choice([-1,1])*rand.uniform(.096,.23),w*.55,6,False)
    wire(globe,6,points,w,'Bolt • capillaire' if not branch else 'Veinule')
for i in range(22):
    vein(rand.uniform(1.33,1.58),tau*i/22,rand.uniform(.38,.66),rand.uniform(-.25,.25),.014,11,True)

def dome(r):
    return 3.687-.165*r*r
lathe(globe,3,[(r,dome(r)) for r in [1.93,1.78,1.6,1.42,1.26,1.06,.87,.66,.48,.21,.01]],72)
# Folded radial stroma. Shadows cut across fibres at the collarette.
N=154
radii=[1.915,1.81,1.65,1.43,1.22,1.07,.97,.88,.715,.52,.24]
for i in range(N):
    a=tau*i/N
    fold=rand.uniform(-.045,.045)
    rings=[]
    for j,r in enumerate(radii):
        centre=a+.019*sin(6*r+12*a)+fold*sin(r*3)
        w=(.022 if 0<j<10 else .009)*rand.uniform(.69,1.28)
        depth=rand.uniform(.017,.039)+(.044 if j in (5,6) else 0)
        p=r+(.058*sin(a*22)+.04*sin(a*5) if j in (5,6,7) else 0)
        rings.append([pol(centre+u*w,p,dome(p)+(.005 if u else depth)) for u in (-1,0,1)])
    col=rand.choice([2,2,2,2,3,4,4,5])
    profile('Stroma' if i%2 else 'Stud • Fibrille',globe,col,rings)
    if i%3==0:
        profile('Collerette',globe,5,[[(v+Vector((0,0,.017))) for v in row] for row in rings[5:8]])
# The black aperture closes over the deep layer of short radial fibres.
pupil=joint('Sphincter','squeeze',globe,s=(.3735,.3735,1))
lathe(pupil,0,[(.83,3.565),(.83,3.736),(.79,3.751),(.62,3.753),(.02,3.754),(0,3.754)],72)
lathe(pupil,3,[(.942,3.54),(.865,3.723),(.827,3.742)],72)
# Reflected skylight, attached to the cornea rather than to the pupil.
def glint(x,y,z,w,h,ang,m):
    X=Vector((cos(ang),sin(ang),0))
    Y=Vector((-sin(ang),cos(ang),0))
    profile('Reflet',globe,m,[[Vector((x,y,z))+f*(w*cos(tau*i/18)*X+h*sin(tau*i/18)*Y)
        for i in range(18)] for f in (1,.02)],True)
glint(-.57,.65,3.77,.237,.107,.52,9)
glint(-.834,.444,3.705,.055,.063,.12,9)
glint(.626,-.405,3.77,.096,.037,.81,4)
for a,w,r in [(1.74,.4,1.45),(3.8,.24,1.59)]:
    rows=[]
    for i in range(14):
        t=i/13
        rows.append([pol(a+t*w,r+u*.06*sin(pi*t),dome(r+u*.06*sin(pi*t))+.09) for u in (-1,0,1)])
    profile('Lueur cornéenne',globe,9,rows)

# Full lid shells rotate on a common lateral axis. The rim has a convex wet bevel.
# Curled thickness at the edge hides the rear face even when viewed in profile.
for sign,channel in [(1,'upper'),(-1,'lower')]:
    lid=joint('Paupière '+channel,channel,r=(-.79 if sign>0 else .633,0,0))
    def skin(u,a,r):
        phi=sign*a+.051*sin(u)-.042*cos(2*u)
        return Vector((r*sin(u),r*cos(u)*sin(phi),r*cos(u)*cos(phi)))
    meridians=[sign*(i/48-.5)*pi for i in range(49)]
    def lidband(name,m,curve):
        profile(name,lid,m,[[skin(u,a,r) for u in meridians] for a,r in curve])
    lidband('Rebord',8,[(.032,3.835),(-.012,3.848),(-.019,3.907),(-.012,3.979),(.008,4.004),(.033,4.008),(.057,3.985)])
    lidband('Lumière humide',9,[(-.004,4.001),(.003,4.006)])
    lidband('Tarse',7,[(.05,3.97),(.085,4.012),(.136,4.027),(.183,3.976),(.205,3.935),(.231,3.947),(.297,4.02),
            (.425,4.029),(.56,4.014),(.7,3.977),(.89,3.95),(1.08,3.93),(1.29,3.89),(1.46,3.866),(1.62,3.85)])
    lidband('Pli',6,[(.184,3.977),(.208,3.946)])
    lidband('Liséré sombre',3,[(.059,3.99),(.076,4.012)])
# Soft medial and lateral folds around each hinge.
for sign in [1,-1]:
    fold=joint('Canthus','pleat',org=(sign*3.67,0,0),s=(1.03,.82,1.09))
    rows=[]
    for n in range(13):
        t=n/12
        profileR=sin(pi*t)**.7
        rows.append([Vector((sign*(3.52+.68*t),.154*sign+.29*profileR*cos(tau*i/16),.15+.62*profileR*sin(tau*i/16))) for i in range(16)])
    profile('Caruncule',fold,8,rows,True)
