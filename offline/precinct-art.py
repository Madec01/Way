"""Half-bays of the buried city. Y vertical, viewer at positive Z."""
def build():
    def block(x,y,z,w,h,d,m,g,b=.04,name='Ashlar'):
        mesh(name,[(x+i*w*.5,y+j*h*.5,z+k*d*.5) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],m,g,b)
    def prism(name,xy,z,d,m,g,b=.025):
        n=len(xy)
        mesh(name,[(x,y,z+q*d/2) for q in (-1,1) for x,y in xy],[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,g,b)
    def hinge(n,key,c=Z,v=Z,r=Z,p=None):
        return pivot(n,key,c,[(0,Z,Z,U),(.4,Vector(v)*.3,Vector(r)*.33,U),(1,v,r,U)],p)
    def start(name):
        asset(name)
        return pivot('Plinth','wake',Z,[])
    def pier(x,y,z,w,h,g):
        for j,(f,t,r,m) in enumerate([(0,.1,1.58,0),(.1,.04,1.44,4),(.14,.02,1.31,1),(.16,.68,1,6),(.84,.05,1.17,4),(.89,.018,1.3,2),(.908,.092,1.62,0)]):
            block(x,y+(f+t*.5)*h,z,r*w,h*t,r*w,m,g,.065)
        for i in [-1,0,1]:
            block(x+i*.29*w,y+h*.5,z+w*.51,.081,h*.62,.062,2 if not i else 1,g,0)
    def stair(x,y,z,d,g,broken=False):
        for j in range(9):
            c=(x+j*.48,y+j*.31,z-j*d*.82)
            p=hinge('Broken riser','fracture',c,(.39*sin(j),j*.39,.23*j*d),(.05*j,.12*sin(j),.13*cos(j)),g) if broken else g
            block(*c,3.8,.34,1.07,6 if j%2 else 0,p)
            block(c[0]-1.89,c[1]+.14,c[2],.06,.08,1.06,1,p,0)
    def vault(w,y,n,g,broken=False):
        for i in range(n):
            a=i*pi/(2*n);b=a+pi/(2*n)-.006
            def pt(t,r):return r*cos(t),y+r*sin(t)
            c=(*pt((a+b)*.5,w),0)
            p=hinge('Voussoir','fracture',c,(1.7+1.15*sin(i*1.6),.48*i,1.56*cos(i)),(.33*cos(i),.19*i,.23*sin(i)),g) if broken else g
            for r,t,z,m,d in [(w,.92,0,0,1.62),(w+.11,.11,.853,1,.12),(w+.41,.22,.825,4,.09),(w+.81,.046,.83,2,.07)]:
                prism('Keystone', [pt(a,r),pt(a,r+t),pt(b,r+t),pt(b,r)],z,d,m,p,.016 if d>1 else 0)
    def terrace(x,y,z,r,g,ang):
        for i in range(9):
            a=ang*(i/9-.5);b=a+ang/9-.004
            for h,t,m,R in [(0,1.3,0,r),(.63,.12,1,r-.18),(-.28,.074,2,r-.07)]:
                pts=[(x+q*cos(k),y+h+j*t/2,z+q*sin(k)) for j in [-1,1] for q,k in [(R,a),(R+3,a),(R+3,b),(R,b)]]
                mesh('Crescent',pts,[(0,1,2,3),(7,6,5,4)]+[(i,i+4,(i+1)%4+4,(i+1)%4) for i in range(4)],m,g)
    # Relief inlays are modelled on each slab. Interrupt them at fractured stairs.
    def seal(r,y,z,g):
        for j in range(12):
            a=pi*(j+.5)/12
            for profile,m in [([(.22,0),(.72,.104),(.98,0),(.72,-.104)],4),([(.35,0),(.72,.041),(.86,0),(.72,-.041)],1)]:
                points=[(r*v*sin(a+b),y+.008*m**-1,z+r*v*cos(a+b)) for v,b in profile]
                mesh('Damascene lotus',points,[(0,1,2,3)],m,g)
    g=start('crypt')
    seal(4,-2.29,0,g)
    for j in range(5):
        block(2.83,-2.303,-9+j*4.5,5.63,.012,.046,4,g,0)
        x=4.36
        block(x,-2.291,-9+j*4.5,.19,.014,3.8,1,g,0)
    for z in [-6,6]:
        vault(4.5,-.87,8,g)
        for k in range(3):block(4.52,-1.85+k*.35,z,.88,.346,1.52,4,g)

    block(6.34,-.6,0,1.43,9.3,21.98,0,g)
    block(3.21,4.59,0,6.42,1.06,22,6,g)
    block(2.94,-2.81,0,5.88,1.01,22,0,g)
    arch=hinge('Pressure shell','bass',(5.6,3,0),(0,.105,0),p=g)
    for z in [-9,-3,3,9]:
        pier(5.43,-2.3,z,.94,5.5,g)
        for j in range(4):
            block(4.87-j*.67,3.12+j*.23,z,1.65,.43,1.69,4 if j==2 else 6,arch)
        block(1.38,3.98,z,2.77,.33,1.37,0,arch)
        block(.98,3.77,z,1.9,.088,.15,2,arch,0)
        for j in range(4):
            block(5.57,-1.69+j*1.34,z+2, .22,1.29,3.16,6 if j%2 else 0,g)
    g=start('choirLoft')
    block(4.41,-3.04,0,8.82,1.38,21.99,0,g)
    seal(7.43,-2.33,0,g)
    for j in range(5):
        block(4.41,-2.345,4.27*j-8.54,8.82,.017,.041,1,g,0)

    pier(8,-8,0,2.5,15,g)
    vault(8,7,8,hinge('Respiration','bass',(8,7,0),r=(0,0,-.018),p=g))
    for y in [-3.1,3.64,8.8]:
        block(12,y,0,5.78,.78,21.99,0,g)
        block(9.08,y+.28,0,.2,.11,21.98,1,g)
        for i in range(9):block(9.38,y+.86,i*2.52-10.08,.41,1.01,.35,4,g)
    for z in [-6,6]:
        pier(12,-5,z,1.38,19,g)
        prism('Flying buttress',[(7.9,8),(8,9.7),(13.7,5.1),(14,3.1)],z*.41,1.13,4,g)
        for j in range(5):
            x=11.6;h=8.5-abs(2-j)*1.1;k=z+(j-2)*1.14
            pane=hinge('Lancet','strings',(x,5,k),r=(0,.39,0),p=g)
            block(x,4,k,.15,h,1.035,5 if j==2 else 7,pane,.075)
            block(x-.12,4,k-.54,.23,h+.37,.11,1,pane)
            for y in [2,4,6]:block(x-.14,y,k,.15,.08,1.09,4,pane,0)
    g=start('dome')
    terrace(0,1,0,13,g,2.38)
    block(6.7,-3.03,0,13.4,1.35,25.9,6,g)
    seal(10,-2.34,0,g)
    for i in range(9):
        a=(i-4)*pi/9
        if i not in (0,8):pier(14.55*cos(a),-10,14.55*sin(a),1.3,17,g)
        for j in range(6):
            def shell(k,t):return (14.5*cos(t)*cos(k),7+10.7*sin(t),14.5*cos(t)*sin(k))
            path=[shell(k,t) for k,t in [(a-.16,j*.23),(a+.16,j*.23),(a+.16,(j+1)*.23),(a-.16,(j+1)*.23)]]
            mesh('Coffer',path,[(0,1,2,3)],6 if (j+i)%2 else 4,g)
            x,y,z=path[0];block(x,y,z,.22,.24,.31,2,g,0)
    g=start('suspension')
    block(1.59,-2.71,0,3.18,.82,22,6,g)
    seal(2.86,-2.29,0,g)
    for j in range(11):
        block(3.26,-2.61,j*2-10,.21,.9,1.83,1,g)
    support=hinge('Counterbalance','vault',(5,-8,0),r=(0,0,-.165),p=g)
    pier(5,-23,0,1.84,30,support)
    for s in [-1,1]:
        mesh('Tension fan',[(4.56,6,0),(3.36,-2.4,10.97*s),(3.41,-2.4,10.97*s),(4.65,6,0)],[(0,1,2,3)],1,support)
    g=start('ruin')
    pier(7,-18,0,1.65,20,g)
    vault(7,2,7,g,True)
    stair(4,-5.7,5,1,g,True)
    for i in range(5):
        h=4-abs(i-2)*.85;x=8.42+i*.77
        p=hinge('Broken glass','fracture',(x,2,0),(i*.74,1.8*sin(i),i*.91),(.52,.38*i,.24*cos(i)),g)
        block(x,2,0,.7,h,.23,5 if i==2 else 7,p)
        block(x-.36,2,0,.073,h,.3,1,p,0)
    g=start('belvedere')
    terrace(0,-3.54,0,9,g,2.53)
    stair(5.75,-2.55,3,1,g)
    pier(10,-21,0,1.94,18,g)
    g=start('court')
    seal(4.9,-2.38,0,g)

    terrace(0,-3.91,0,17,g,pi)
    for i in range(5):
        a=(i-2)*.51
        x=18*cos(a);z=18*sin(a)
        pier(x,-13,z,1.66,17+(i%2)*3,g)
        block(x,-1,z,3.41,1.13,3.41,4,g)
    for i in range(5):
        x=i*1.23
        block(x+.6,-3.07,0,1.18,1.2,14-1.6*i,6,g)
        block(x+.59,-2.44,0,1.12,.08,13.8-1.6*i,6 if i%2 else 4,g)
    g=start('citadel')
    for j in range(5):
        x=4+j*3.86;h=6+8*abs(sin(j*11+1));z=2.9*cos(j*4)
        block(x,h*.5-10,z,3.82,h+18,5,0,g,.13)
        for i in range(4):
            block(x,h-1.4+i*.47,z,4.3-i*.84,.51,5-i,1 if i==0 else 6,g)
        prism('Needle',[(x-1,h),(x,h+5),(x+1,h)],z,1.8,4,g)
build()
