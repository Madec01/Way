exec((root/'offline/iris83-forms.py').read_text())
asset('core')
g=eye()
g=joint('Retrait du cœur','closed',g,d=(0,0,-.17),s=(.93,.93,.87))
base=joint('Retenue','tension',g,d=(0,0,-.42))
chest=joint('Souffle','bass',base,d=(0,0,.24),s=(1.055,1.055,1.03))
axle=joint('Enfoncement','echo',chest,d=(0,0,-.45),s=(1.09,1.09,.92))
lathe(axle,1,[(.01,-2.77),(1.05,-2.51),(1.89,-1.96),(2.48,-1.24),(2.75,-.3),(2.64,.52),(2.3,1.18),(1.54,1.83),(.07,1.79)])
heart=joint('Germe','bloom',axle,d=(0,0,2.1))
lathe(heart,5,[(.05,-.8),(.86,-.25),(.79,.46),(.56,.83),(.01,1)],11)
throat=joint('Calice','bloom',base,d=(0,0,-.76),s=(1.15,1.15,.88))
iris=joint('Concentration','tension',throat,s=(.89,.89,1))
lip=joint('Diaphragme','squeeze',iris,d=(0,0,-.16),s=(.41,.41,1))
# Rolled inner lip and concave throat. Keep the centre black from oblique views.
lathe(lip,0,[(1.26,1.54),(1.32,2.4),(1.29,2.67),(1.22,2.82),
             (1.14,2.87),(1.01,2.8),(.94,2.75),(.52,2.64),(.02,2.60)],36)
lathe(lip,7,[(1.22,2.82),(1.23,2.87),(1.14,2.91),(1.13,2.87)],36)
# Reflective arc on the corneal dome, with two tapering catchlights.
for a,w,m in [(1.81,.61,9),(2.54,.12,8),(-.98,.37,4)]:
    rows=[]
    for i in range(11):
        t=i/10
        rows.append([pol(a+t*w,1.53+u*.094*sin(pi*t),2.87-.09*u) for u in (-1,0,1)])
    profile('Cornée',iris,m,rows)
for i in range(14):
    a=tau*i/14
    muscle=joint('Faisceau','wave'+str(i%3),chest,pol(a,2.05,.48),
                  pol(a,.16,.22),(.19*sin(a),-.19*cos(a),.18))
    leaf(muscle,[3,7,5][i%3],a,2.41,-1.34,2.31,1.51,.24,.35,.1)
for i in range(14):
    a=tau*i/14
    leaf(axle,2 if i%2 else 3,a,2.65,-.88,1.24,1.96,.42,.46,.32)
    leaf(heart,8 if i%3 else 4,a,.65,.27,.12,1.12,.13,-.54)
wire(lip,7,[pol(2+i*.11,.89,2.76) for i in range(6)],.056,'Lueur')
for side,name in [(-1,'A'),(1,'B')]:
    p=Vector((side*2.35,.2,.39))
    rootlet=joint('Traction '+name,'pull'+name,None,p,(side*.38,.12,.13),(0,side*.16,side*.18),(1.23,.86,.96))
    end=joint('Socket '+name,'bass',rootlet,(side*3.86,.22,.71),(side*.24,-.09,.12))
    for k in range(-2,3):
        leaf(end,(2 if side<0 else 6) if k else 5,0,side*2.23,.28,side*3.91,.73,.19,.072*k,.25)
asset('blades')
g=eye()
g=joint('Retrait des lames','closed',g,d=(0,0,-.33),s=(.84,.84,.83))
dial=joint('Ouverture','unfold',g,r=(0,0,.37))
for i in range(14):
    a=tau*i/14
    p=pol(a,2.23,1.77)
    d=joint('Quartier','split',dial,p,pol(a,1.38+i%3*.41,.88*sin(3*a)),(.56*sin(a),-.46*cos(a),(-1)**i*.62))
    b=joint('Corolle','bloom',d,p,pol(a,.17,.13),(1.88*sin(a),-1.88*cos(a),.58))
    k=joint('Impact','squeeze',b,p,pol(a+.62,-.54,-.055),(0,0,.094))
    for n in range(3):
        q=a+.16*n-.16
        rows=[]
        for t in (0,.18,.33,.51,.73,.91,1):
            h=q+.61*t+.03*sin(5*t)
            r=2.57-1.42*t
            z=1.36+1.47*sin(t*1.6)+.07*sin(8*t+i)
            rows.append([pol(h+u*.089,r,z-.22*abs(u)) for u in (-1,0,1)])
        profile('Fibre radiale',k,[3,7,4,2,9][(i+n)%5],rows)
        wire(k,[5,6,9][n],[row[1] for row in rows],.029)

    leaf(k,[3,7,9,3,4,2,7][i%7],a,2.47,1.38,1.10,2.66,.52,.62,.22)
    leaf(k,5,a+.13,2.28,1.83,.92,2.79,.107,.52,.22)
    for f in [-1,1]:
        leaf(k,4 if i%2 else 3,a,1.92,1.66,.96,2.38,.22,.59+f*.42,.23,'Stud • Bifurcation')
    if i==4:
        for lift in [-.24,.24]:
            wire(k,8,[pol(a+t,2.1-t*1.76,1.98+1.6*t+lift) for t in [.14,.27,.25,.43,.48]],.07,'Cicatrice')
asset('crown')
g=joint('Retrait des secteurs','closed',d=(0,0,-.76),s=(.71,.71,.83))
g=joint('Rosace','unfold',g,d=(0,0,.32),r=(0,0,-.35))
for i in range(7):
    a=tau*i/7
    p=pol(a,2.48,1.12)
    d=joint('Détachement','split',g,p,pol(a,1.62,.92*cos(a*3)),(.57*sin(a),.48*cos(a),(-1)**i*.55))
    b=joint('Ramification','branch',d,p,pol(a,.74,.24),(.73*cos(a),.73*sin(a),-.46),(1.29,1.29,1))
    e=joint('Contre-ouverture','kick',b,p,pol(a,.48,.21))
    k=joint('Secteur '+str(i),'sector'+str(i),e,p,pol(a,1.19,.66),(1.54*cos(a),1.54*sin(a),.34))
    for h in range(-1,2):
        leaf(k,[2,5,3][h+1],a+h*.19,2.04,1.3,3.98-.56*abs(h),.47,.5,.18,.47)
        for f in [-1,1]:
            leaf(k,4 if h else 7,a+h*.19,2.64,1.39,3.8-.5*abs(h),.84,.17,.18+f*.24,.18,'Stud • nervure')
# Extra articulated generation comes last, keeping the seven parent indices.
for i in range(7):
    a=tau*i/7
    parent=models['crown'][1][5+4*i]
    p=pol(a+.14,3.54,.96)
    u=joint('Fougère '+str(i),'fern'+str(i),parent,p,pol(a,.12,.19),
            (.72*sin(a),-.72*cos(a),-.18),(1.33,1.33,1.14))
    for f in (-1,1):
        leaf(u,7 if f==1 else 4,a+.14,3.44,.95,4.36,1.65,.245,f*.19,.22)
        for n in (0,1):
            leaf(u,6 if n==1 else 3,a+.14+.12*f,4.01,1.56,4.47,1.68,.112,
                 f*(.074+.128*n),.15)
    stone=joint('Éclat '+str(i),'chip'+str(i),parent,p,pol(a-.24,.79,.78),
                (.65*cos(a),-.65*sin(a),.63))
    for n in (-1,0,1):
        leaf(stone,[8,9,7][n+1],a+.12*n,2.94,1.36,3.89,1.67,.17,.13*n,.12)
asset('lids')
for sign,ctrl in [(1,'upper'),(-1,'lower')]:
    u=joint('Paupière '+ctrl,ctrl,r=(-sign*(1.48 if sign>0 else 1.33),0,0))
    u=joint('Sépale','bud',u,Z,(0,-sign*.04,.26),(sign*.016,0,0))
    j=joint('Commissure','pleat',u,(0,0,1.3),(0,-.13*sign,.14),(.16*sign,0,0),(.96,.67,1.08))
    for side in (-1,1):
        for idx in range(3):
            pts=[]
            for n in range(9):
                t=n/8
                pts.append(Vector((side*(2.33+t*.89),sign*(.09+idx*.155)*sin(pi*t),
                                   2.19-1.65*t+.14*sin(t*pi))))
            wire(j,[4,7,5][idx],pts,.064,'Ourlet charnu')
    for i in range(-3,4):
        h=i*.422
        def skin(t,f,z=0):
            x=h+.214*f
            a=1.84*(1-t)-.033+.042*sin(x*5)*sign-.072*t**5*cos(f*pi)*sign
            r=3.27+.053*cos(4*x)+z+.14*t**4
            return Vector((r*sin(x),sign*r*cos(x)*sin(a),r*cos(x)*cos(a)))
        p=skin(.19,0)
        a=pi/2-h
        d=joint('Plaque','split',u,p,(sin(h)*2,sign*(1.68+.46*sin(i*3)),1.28*cos(i*4)),(sign*1.63,.37*i,-sign*h*.54))
        v=joint('Pétale','bloom',d,p,pol(sign*a,.14,.56),(-sign*(2.04+.19*cos(3*i)),.19*i,-sign*h*1.17),(1.23,.81,.74))
        def layer(c):
            return [[skin(t,f,c+.095*cos(f*pi)) for f in [-1,-.53,0,.53,1]] for t in (0,.18,.39,.61,.8,.93,1)]
        out=layer(0)
        inn=layer(-.13)
        tip=joint('Ourlet','branch',v,skin(.61,0),Z,(-sign*.52,.08*i,-sign*.07*i),(1,.81,.89))
        for v,out,inn,last in [(v,out[:4],inn[:4],False),(tip,out[3:],inn[3:],True)]:
            profile('Pli',v,1 if i%2 else 2,out if sign>0 else out[::-1])
            profile('Revers',v,7,inn[::-1] if sign>0 else inn)
            if last:
                profile('Couture',v,5,[out[-1],inn[-1]])
                wire(v,4 if sign>0 else 7,out[-1],.113,'Bourrelet')
                wire(v,6,out[-2],.049,'Repli')
            for f in [0,-1]:
                profile('Tranche',v,3,[[r[f] for r in l] for l in [inn,out]])
            for f in [1,3]:wire(v,2,[s[f] for s in out],.028)
            wire(v,4 if i%2 else 3,[s[2] for s in out],.045,'Nervure')
            for f in [0,4]:
                wire(v,4,[s[f] for s in inn],.064,'Liseré')
                wire(v,5,[inn[0][2],inn[1][1 if f==0 else 3],inn[3][f]],.031)
            wire(v,5,[s[2] for s in inn],.052,'Étamine')
asset('orbits')
for idx in range(3):
    R=3.57+.56*idx
    tilt=joint('Axe','gyro',r=[(.87,.41,.69),(-1.21,.36,-.67),(.35,-.84,.77)][idx],start=[(.38,-.16,-.55),(-.42,-.57,.41),(.84,.24,-.31)][idx])
    hub=joint('Rejointement','unfold',tilt,r=(.32*(-1)**idx,.1,.76))
    for i in range(6):
        a=tau*i/6
        p=pol(a,R)
        d=joint('Décrochage','split',hub,p,pol(a,.89,.86*(-1)**i),(.58,-.82,.33*(-1)**i))
        j=joint('Support','branch',d,p,pol(a,.3,-1),(0,.44,.28))
        hs=[a-.425+t*.10625 for t in range(9)]
        profile('Arc',j,[5,3,2][idx],[[pol(h,R+v,w) for v,w in [(0,.13),(.12,0),(0,-.11),(-.12,0)]] for h in hs],True)
        wire(j,6,[pol(h,R,.132) for h in hs],.024)
        leaf(j,[4,7,9][idx],a+.41,R,-.31,R-.24,.42,.21,.03,.07)

exec((root/'offline/iris83-camera.py').read_text())
