"""Orfèvrerie du théâtre. Y up, Z forward towards audience; all angular tracks in radians."""
exec((root/'offline/loges90-art.py').read_text().split('def bearing')[0])
def clip(name,ctrl,p,knots,parent=None):
    j=pivot(name,ctrl,p,[(i/24,tuple(Vector(q)-Vector(p)),r,U) for i,q,r in knots],parent)
    for f in j.animation_data.action.fcurves:
        for pt in f.keyframe_points:
            pt.handle_left_type=pt.handle_right_type='AUTO_CLAMPED'
    return j
def arc(j,mat,x,y,a,b,ro,ri,z,th,n=9,name='Voussoir'):
    def strip(i):
        u=a+(b-a)*i/n
        return [(x+cos(u)*r,y+sin(u)*r,d) for r,d in [(ri,z-th),(ro,z-th),(ro,z),(ri,z)]]
    rows=[strip(i) for i in range(n+1)]
    profile(name,j,mat,rows,True)
    for face in [rows[0],rows[-1]]:mesh('Joint',face,[(0,1,2,3)],2,j)
def panel(j,a,b):
    arc(j,1,0,0,a,b,3.83,2.93,.36,.83)
    arc(j,8,0,0,a,b,3.69,3.04,-.47,.12,7,'Dos cobalt')
    for r in [2.91,3.78]:
        arc(j,2,0,0,a,b,r+.096,r,.44,1,5)
    arc(j,4,0,0,a+.006,b-.006,3.57,3.14,.383,.035,6,'Laque')
    arc(j,2,0,0,a+.014,b-.014,3.39,3.31,.4,.04,5,'Stud incrustation')
    u=(a+b)*.5
    for z in [.422,-.598]:
        arc(j,2,0,0,u-.047,u+.047,3.61,3.1,z,.05,2,'Attache')
        arc(j,5,0,0,u-.025,u+.025,3.47,3.24,z+.02,.11,2,'Stud amande')
def sun(j,side=1):
    y=3.35
    for m,outer,inner,z,th in [(2,.895,.009,.54,.24),(0,.797,.011,.59,.09),(5,.755,.699,.61,.06),(8,.612,.543,.64,.06),(2,.482,.003,.68,.1),(5,.322,.002,.726,.07)]:
        arc(j,m,0,y,-pi/2,pi/2,outer,inner,z,th,16,'Soleil')
    for i in range(10):
        a=(i+.5)*pi/10-pi/2
        R=1.29 if i%2 else 1.08
        v=[(.886*cos(a-.096),y+.886*sin(a-.096),.469),(.886*cos(a+.096),y+.886*sin(a+.096),.469),(R*cos(a),y+R*sin(a),.455),(1.01*cos(a),y+1.01*sin(a),.63)]
        mesh('Gnomon',v,[(0,1,3),(1,2,3),(0,3,2),(0,2,1)],2,j)
        arc(j,1,0,y,a-.032,a+.032,.683,.62,.627,.048,2,'Stud heure')
        arc(j,0,0,y,a-.05,a+.05,.46,.38,.701,.042,1,'Stud cadran')
# Asymmetric paths, half of the dial goes down while the other flies up.
for sign,name in [(-1,'leftSun'),(1,'rightSun')]:
    asset(name)
    p=(0,3.35,0)
    j=clip('Cintre • '+name,'flight',p,[
        (0,p,Z),(1,(.36,3.56,-.1),(0,.04,.05)),(5,(3.44,3.44,.18),(.11,.34,.43)),
        (8,(4.52,2.7,.32),(.19,.62,.87)),(11,(5.24,2.3*sign,1.26),(.46,.84,1.78)),
        (14,(5.28,3.13*sign,.38),(.96,1.34,3.34)),
        (17,(5.41,-1.42,-1.34),(.4,1.22,4.91)),(20,(1.83,-2.62,-.52),(.18,.5,5.87)),
        (22,(.02,-2.94,0),(0,0,tau)),(23,(.097,-3.024,0),(.035,.015,tau+.021)),(24,(0,-2.94,0),(0,0,tau))])
    for i in range(7):panel(j,i*pi/14,(i+1)*pi/14)
    sun(j)
# Three individual blocks exit the arch, show their blue back and lock again.
asset('voussure')
fixed=pivot('Naissance','rest',Z,[])
for i in range(13):
    a=pi*i/13;b=a+pi/13;u=.5*(a+b)
    j=fixed
    if 5<=i<=7:
        x=3.35*cos(u);y=3.35*sin(u);sign=6-i
        j=clip('Clef '+str(i-5),'stone'+str(i-5),(x,y,0),[
            (0,(x,y,0),Z),(3,(x*1.35,y+.48,.24),(.2,0,.14*sign)),
            (9,(x*3.1,y-.54,-1.31),(.28,pi,.48*sign)),
            (13,(x*2.7,y-.28,-1.44),(-.21,pi+.36,.24*sign)),
            (20,(x*1.38,y+.6,0),(0,tau,.1*sign)),
            (22,(x,y,0),(0,tau,0)),(23,(x,y+.058,0),(0,tau,0)),(24,(x,y,0),(0,tau,0))])
    if i==6:
        brick(j,5,0,y,.533,.21,.168,.254,0,'Piton')
        for f in j.animation_data.action.fcurves:
            for pt in f.keyframe_points:
                pt.interpolation='LINEAR'
    panel(j,a,b)
# A keyboard segment and its moving ribs. The rail itself becomes the grandstand.
asset('manual')
for i in range(6):
    y=-2.51;z=1.25-.5*i
    p=(0,y,z)
    j=clip('Marche '+str(i),'tile'+str(i),p,[
      (0,(3.88,-1.7,z),(0,0,pi/2)),(3,(3.43,2.98,z),(0,0,.35)),
      (6,(-2.44,3.21,z),(0,0,.08)),(9,(2.84,3.09,z),(0,0,.19)),
      (12,(4.11,.02,z),(0,0,1.38)),(15,(2.57,-2.36,z),(0,0,.56)),
      (17,p,Z),(18,(0,y-.078,z),Z),(19,p,Z),
      (21,(3.63,-1.86+i*.23,z),(0,0,.31)),
      (22,(4.14,-1.66+i*.62,z),(0,0,.44)),
      (23,(3.27,3.31,z),(0,0,.18)),
      (24,(.02,3.89,z),(0,0,-.32))])
    n=joint('Note','key'+str(i),j,p,d=(0,-.25,0))
    brick(n,7,1.71,y,z,3.42,.206,.49,.026,'Pas')
    if i in (0,2,3):brick(n,0,2.75,y+.14,z,1.34,.12,.438,.013,'Feinte')
    brick(n,2,.48,y+.11,z,.067,.028,.48)
    brick(n,2,3.33,y,z,.18,.39,.49)
    brick(n,2,.31,y-.16,z,.31,.16,.48,.015,'Stud Charnière')
    brick(n,6,1.69,y-.17,z,2.92,.17,.19,0,'Stud Nervure')
# Gallery shears apart, peeling its lacquer and ceiling in opposite directions.
asset('flight')
j=clip('Comble','peel',(3.7,0,0),[
    (0,(3.7,0,0),Z),(2,(3.29,0,0),Z),(4,(4.36,.1,.03),(.1,.09,0)),
    (10,(6.3,1.84,.91),(.63,.39,.47)),(18,(8.1,3.8,.24),(1.48,.06,1.51)),
    (24,(8.6,4.6,-.19),(1.8,-.4,1.67))])
for k in range(10):
    v=3.37+k*.17;y=k*.59-2.85
    brick(j,1,v,y,0,1.52,.41,4.63,.042,'Ivoire')
    brick(j,2,v-.76,y+.14,0,.087,.11,4.59)
    for sign in (-1,1):
        brick(j,4,v+.47,y-.23,sign*1.88,.24,.64,.34)
        brick(j,2,v+.18,y+.1,sign*2.23,.83,.26,.24)
