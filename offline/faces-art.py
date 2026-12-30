"""Six figures de la procession. Atlas repose à l'origine, l'axe du regard est +Z.
La pierre porteuse reste solidaire des chapiteaux, les visages ont leur propre berceau.
"""
from mathutils import Vector

emit=mesh
old=(root/'offline/sentinels-blender.py').read_text()
exec(old[old.index('def shell'):old.index('ring(1.13')])
carving=compile(old[old.index("shell('Effigy'"):old.index('# The neck and recessed')],'Atlas','exec')
families=['relic','relief','bearer','sibyl','pendulum','colossus']
lowModels.extend(families)

def hinge(label,axis,o,parent,r=Z,d=Z):
    return pivot(label,axis,o,[(0,Z,Z,U),(1,d,r,U)],parent)

def slab(label,bone,m,outline,z,d=.08,b=.012):
    n=len(outline)
    p=[(x,y,z-h) for h in (0,d) for x,y in outline]
    return emit(label,p,[tuple(range(n)),tuple(reversed(range(n,n*2)))]+[
        (i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m,bone,b)

def link(label,bone,m,a,b,r,r2=None,n=7,bevel=.007):
    a,b=Vector(a),Vector(b)
    v=(b-a).normalized()
    u=v.orthogonal().normalized()
    w=v.cross(u)
    points=[p+width*(u*cos(i*tau/n)+w*sin(i*tau/n)) for p,width in ((a,r),(b,r2 if r2 else r)) for i in range(n)]
    emit(label,points,[tuple(reversed(range(n))),tuple(range(n,n*2))]+[
        (i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m,bone,bevel)

def mesh(name,v,f,m,bevel=0,jaw=False):
    # Re-cut the Atlas facial planes. Each contiguous shell, including upper and
    # lower lips, follows the same rest-space deformation up to the jaw hinge.
    side=1 if sum(p[0] for p in v)>0 else -1
    if name in ['Tassel','Wing']:return
    if name=='Prism' and family not in ['bearer','colossus']:return
    bone=jawBone if jaw else head
    if name=='Eye':bone=eyes
    if family=='relic':
        if side>0 and name in ('Temple','Tear','Eye','Jawline','Brow','Chin','Cheek'):return
        if name in ('Crown','Diadem','Effigy','Mandible'):
            clipped=[]
            for face in f:
                x,y,z=sum((Vector(v[i]) for i in face),Vector())/len(face)
                if z>.1 and x>.26-.23*y+.063*sin(y*14):continue
                clipped.append(face)
            f=clipped
        v=[(a+.029*sin(b*48+c*28),b+.028*sin(c*12+a*22),c+.027*sin(a*22+b*19)) for a,b,c in v]
        if name not in ('Eye','Resonator'):m=0 if m==1 else 6
    if family=='relief':
        v=[(x*(.79+.085*y),y*(1.29 if y<0 else 1.10),z*(1.11 if name=='Nose' else 1)+.09*y) for x,y,z in v]
        if name in ['Temple','Brow']:m=4
    if family=='colossus':
        v=[(x*(1+.67*min(.87,max(-.19,-y))),y,z+.16*max(0,-y)) for x,y,z in v]
        if name in ('Cheek','Chin','Nose'):m=0
        if name=='Eye':m=8
        if name=='Brow':v=[(x,y+.075*abs(x),z+.036) for x,y,z in v]
    if family=='sibyl':
        if name=='Eye':return
        v=[(x*(.94+.08*y),y-.066*abs(x),z+.045*cos(x*3)) for x,y,z in v]
        if name in ('Mandible','Effigy'):m=7
    if family=='pendulum':
        if name=='Diadem':return
        if name in ('Cheek','Tear','Jawline','Temple','Brow'):
            bone=leaf[side]
            v=[(x,y,z+.055) for x,y,z in v]
        if name in ('Effigy','Mandible','Crown'):m=3
    return emit(name,v,f,m,bone,bevel)

for family in families:
    asset(family)
    stone=pivot('Foundation','wake',Z,[])
    seat=stone
    if family=='pendulum':
        link('Gallows',stone,0,(0,3,-2.14),(0,3,-3.3),.4)
        link('Gallows pier',stone,6,(0,3,-3.3),(0,-13,-3.3),.84)
        link('Angle brace',stone,1,(0,2.84,-2.05),(0,1.4,-3.3),.17)
        anchor=hinge('Yoke','sing',(0,2.44,-.6),stone,(.12,0,.045))
        seat=pivot('Counter swing','sing',(0,2.2,-.25),
            [(0,Z,Z,U),(.58,Z,(-.13,-.14,-.145),U),(1,Z,(-.08,-.24,-.1),U)],anchor)
        link('Wall socket',stone,0,(0,3,-2.14),(0,2.44,-.6),.48,.29)
        link('Trunnion',stone,1,(-.58,2.44,-.6),(.58,2.44,-.6),.14)
        for k in (-1,1):
            link('Fork',anchor,4,(k*.46,2.44,-.6),(k*.61,2.2,-.25),.11)
            link('Polished tie',seat,1,(k*.61,2.2,-.25),(k*.83,.24,-.25),.048)
            link('Bearing',seat,1,(k*.83,.24,-.31),(k*.83,.24,.14),.182)
        link('Swivel',seat,1,(-.79,2.2,-.25),(.79,2.2,-.25),.072)
        link('Chant spindle',seat,4,(-.88,.24,-.25),(.88,.24,-.25),.12)
    elif family in ('relief','relic'):
        seat=pivot('Socket travel','sing',Z,[(0,(0,0,-.35),Z,U),(.46,(0,0,.018),Z,U),
                      (1,(0,0,.13),(0,-.32,0),U)],stone)
        slab('Backstone',stone,0,[(-1.35,-1.7),(1.35,-1.7),(1.35,1.52),(0,1.96),(-1.35,1.52)],-.51,.88,.056)
        for k in (-1,1):
            slab('Rebate',stone,6,[(k*x,y) for x,y in [(.69,-1.7),(.91,-.33),(.86,1.17),(.67,1.61),(1.36,1.72),(1.36,-1.7)]],.12,.8,.039)
            link('Sill',stone,1,(k*.92,-1.62,.12),(k*1.12,1.51,.12),.048)
            link('Inset',stone,2,(k*1.08,-1.62,.13),(k*1.25,1.45,.13),.019,bevel=0)
        if family=='relic':
            for j in range(5):
                x=.23+j*.096
                slab('Shear face',seat,4 if j%2 else 3,[(x,-.21+j*.12),(x+.11,-.66+j*.17),(x+.16,1.12-j*.17),(x,.82-j*.13)],.28-j*.04,.3)
            link('Broken pin',seat,1,(.4,.15,-.13),(.4,.15,.37),.126)
            link('Vacant eye',seat,3,(.4,.15,.37),(.4,.15,.41),.082)
    rise=pivot('Awakening','wake',(0,-.5,-.17),[(0,Z,(.23,0,0),U),(.82,Z,(-.03,0,0),U),(1,Z,Z,U)],seat)
    head=hinge('Accent','kick',(0,-.41,0),rise,(.19,0,0))
    chinY=-.51 if family=='relief' else -.37
    jawBone=pivot('Mandible','sing',(0,chinY,-.05),[(0,Z,Z,U),(.34,(0,-.018,0),(.133,0,0),U),(1,(0,-.053,.017),(.46,0,0),U)],head)
    eyes=pivot('Lids','eyes',(0,.048,.686),[(0,(0,0,-.08),Z,(1,.03,1)),(1,Z,Z,U)],head)
    if family=='sibyl':
        for k in (-1,1):
            slab('Folded lid',head,1,[(k*x,y) for x,y in [(.09,.068),(.26,.021),(.55,.114),(.42,.003),(.24,-.038)]],.754,.14)
            slab('Lash',eyes,2,[(k*x,y) for x,y in [(.17,-.036),(.28,-.056),(.46,.005),(.26,-.031)]],.764,.016,.001)
    if family=='pendulum':
        leaf={}
        for k in (-1,1):
            leaf[k]=hinge('Temple iris','sing',(k*.74,.1,.4),head,(0,k*.46,k*.19),(k*.094,0,.05))
            axle=pivot('Epicycle','gear',(k*.54,-.208,.68),[(i/8,Z,(0,0,k*i*tau/8),U) for i in range(9)],head)
            link('Ratchet',axle,1,(k*.54,-.208,.4),(k*.54,-.208,.68),.18)
            for i in range(8):
                a=tau*i/8
                x,y=k*.54+.193*cos(a),-.208+.193*sin(a)
                link('Tooth',axle,4,(x,y,.54),(x,y,.673),.044,n=5,bevel=0)
            link('Sapphire',axle,2,(k*.54,-.208,.68),(k*.54,-.208,.71),.06)
    exec(carving)
    if family=='sibyl':
        slab('Votive niche',stone,3,[(-.95,-1.41),(.95,-1.41),(.95,1.05),(0,1.73),(-.95,1.05)],-.49,.47)
        for k in (-1,1):
            for i in range(3):
                x=.66+.093*i
                slab('Veil',head,4 if i==1 else 1,[(k*x,.6-i*.2),(k*(x+.1),.28),(k*(x+.21),-1.42+.19*i),(k*x,-1.19)],.32-i*.13,.09)
    if family in ('bearer','colossus'):
        link('Clavicle',stone,0,(0,-1.69,-.32),(0,-.39,-.27),.94,.39)
        for k in (-1,1):
            for i in range(3):
                x=.14+i*.205
                y=(1.87-.32*i) if family=='bearer' else (1.04+.136*i)
                plume=hinge('Folded aigrette','brass',(k*x,.56,.14),head,(0,k*.12,-k*.19))
                slab('Crest',plume,1 if i==0 else 4,[(k*x,.36),(k*(x+.23),.41),(k*(x+.1),y),(k*(x-.06),y-.21)],.34,.32)
        if family=='bearer':
            slab('Spandrel',stone,0,[(-1.48,-3.7),(1.48,-3.7),(1.48,2.4),(-1.48,2.4)],-.69,.85,.047)
            for k in (-1,1):
                slab('Atlas shoulder',stone,6,[(k*x,y) for x,y in [(.16,-3.5),(.54,-1.2),(1.32,-.64),(1.62,-.72),(1.22,-2.63)]],.02,.92,.061)
                link('Load path',stone,0,(k*1.33,-1.14,-.34),(k*1.38,2.3,-.48),.25,.18)
                for i in range(4):
                    link('Capital',stone,1 if i%2 else 4,(k*1.37,1.62+i*.15,-.46),(k*1.38,1.76+i*.15,-.46),.24+i*.042)
                link('Choir rib',stone,1,(k*.45,-3.67,.132),(k*1.46,-1.12,.132),.054)
            slab('Abacus',stone,6,[(-1.44,2.19),(1.44,2.19),(1.68,2.59),(-1.68,2.59)],.17,1.57,.026)
        else:
            link('Keel',stone,0,(0,-7.95,-.56),(0,-3.96,-.41),1.45,.96,8,.048)
            chest=hinge('Breath','bass',(0,-3.85,-.35),stone,(-.042,0,0))
            link('Thorax',chest,6,(0,-4.62,-.48),(0,-1.47,-.54),.84,1.52,10,.065)
            for i in range(5):
                link('Cuirass',chest,1 if i%2 else 4,(0,-4.09+i*.28,-.48),(0,-3.96+i*.28,-.48),1.07+i*.061,n=10)
            slab('Sternum',chest,1,[(0,-1.14),(.41,-1.95),(0,-3.16),(-.41,-1.95)],.91,.73,.02)
            slab('Heart',chest,2,[(0,-1.43),(.23,-1.95),(0,-2.62),(-.23,-1.95)],.95,.05,.01)
            slab('Carried walkway',stone,0,[(-2.66,-3.1),(2.66,-3.1),(2.66,-2.72),(-2.66,-2.72)],2.71,1.43,.052)
            slab('Gilded sill',stone,1,[(-2.66,-2.84),(2.66,-2.84),(2.66,-2.76),(-2.66,-2.76)],2.75,.091)
            for k in (-1,1):
                slab('Jaw guard',jawBone,1,[(k*x,y) for x,y in [(.15,-.97),(.41,-.62),(.72,-.57),(.64,-1.02),(.48,-1.17)]],.67,.63)
                link('Shoulder',stone,4,(k*.74,-1.52,-.53),(k*2.15,-1.94,-.49),.71,.88)
                link('Humerus',stone,6,(k*1.89,-1.85,-.43),(k*1.98,-4.18,-.21),.55,.44)
                link('Elbow',stone,1,(k*1.5,-4.08,-.21),(k*2.41,-4.08,-.21),.51,.49)
                link('Forearm',stone,0,(k*1.97,-4.12,-.18),(k*1.63,-3.59,1.86),.48,.55)
                link('Bangle',stone,1,(k*1.73,-3.71,1.29),(k*1.7,-3.68,1.45),.613)
                link('Palm',stone,6,(k*1.63,-3.56,1.63),(k*1.6,-3.49,2.4),.52,.47)
                for i in range(4):
                    x=k*(1.22+.251*i)
                    link('Finger',stone,6,(x,-3.52,2.18),(x,-3.31,2.78),.145,.125)
                    link('Fingertip',stone,1,(x,-3.31,2.78),(x,-2.98,2.84),.125,.091)
                link('Thumb',stone,1,(k*1.3,-3.61,1.94),(k*.9,-3.18,2.41),.18,.13)
                for i in range(3):
                    x=k*(.43+.4*i)
                    link('Flute',stone,1,(x,-7.75,.81-i*.22),(x*.59,-4.42,.51-i*.12),.052)
