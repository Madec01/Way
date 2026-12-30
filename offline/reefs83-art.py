# All passage meshes stay in a supporting half-space per pivot. The pivot
# position at rest points along the normal, including the decimated proxies.
exec((root/'offline/iris83-forms.py').read_text())

def stone(j,m,p,w,h,z,twist=0,n=7,name='Schiste'):
    rows=[]
    for f,b in [(-1,.03),(-.56,.84),(.2,1),(.58,.68),(1,.02)]:
        row=[]
        for i in range(n):
            a=i*tau/n+twist+f*.23
            r=b*(.93+.13*sin(i*7+twist*21))
            row.append(p+Vector((w*r*cos(a)+f*.14*w,h*r*sin(a),z*f)))
        rows.append(row)
    profile(name,j,m,rows,True)

def arc(j,m,angles,R,z,w,d,variation,tag):
    rows=[]
    for a in angles:
        r=R+variation*cos(7*a)
        H=z+.25*sin(3*a)
        rows.append([pol(a,r+x*w,H+y*d) for x,y in
                     [(-1,-.44),(-.32,-1),(.71,-.86),(1,.56),(.38,1),(-.73,.86)]])
    profile(tag,j,m,rows,True)
    wire(j,5,[s[4] for s in rows],.046,'Filet')
    wire(j,4,[s[0] for s in rows],.023)
    return rows

asset('rosette')
for i in range(14):
    a=tau*i/14
    sign=(-1)**i
    j=joint('Clef','kick' if i%2 else 'unfold',org=pol(a,5),
            d=pol(a,.32,.11*sign),r=(.11*sin(a),-.11*cos(a),.052*sign))
    arc(j,1 if i%2 else 2,[a+.055*k for k in range(-4,5)],5.56,.34*sign,.44,.49,.21,'Voûte')
    for f in (-1,1):
        leaf(j,[7,3][i%2],a+f*.2,5.83,-.75,4.14,.64,.41,-.19*f,.52)
        leaf(j,5,a+f*.19,5.41,-.7,6.83,-1.23,.25,-.19*f,.47,'Stud • éperon')
    leaf(j,4 if i%2 else 6,a,5.89,.12,3.8,1.39,.33,.09,.04)
    stone(j,8 if i%3==0 else 2,pol(a,5.23,.83),.2,.22,.38,a,5)
    arc(j,5,[a+k*.072 for k in range(-3,4)],4.85,-1.28,.115,.15,-.31,'Entrelacs')

asset('breach')
for side in [-1,1]:
    for i in range(-4,5):
        h=i*.258
        a=h if side==1 else pi-h
        depth=.84*sin(i*13.4+side)
        j=joint('Strate','split' if i%2 else 'kick',org=pol(a,5),
                d=(side*(.32 if i%2 else .16),.14*sin(i),-.18*side),
                r=(.14*cos(a),.19*sin(a),.09*side))
        # Lobes of obsidian split along asymmetric faults. Keep the rear face.
        R=4.18+.32*sin(i*8)
        row=[]
        for dr,width,z in [(0,.38,.26),(.25,.68,.67),(1.2,.8,.54),(2.56,.97,.12)]:
            p=pol(a,R+dr,depth+z)
            row.append([p+pol(a+pi/2,width*f,d) for f,d in
                        [(-1,-.46),(-.67,.04),(.38,.09),(1,-.12),(.63,-.79),(-.7,-.81)]])
        profile('Miroir',j,1 if i%3 else 0,row,True)
        profile('Fissure',j,3,[row[0],[(row[0][0]+row[0][3])*.5]*6],True)
        wire(j,5,[s[1] for s in row],.048,'Joint')
        for k in range(3):
            leaf(j,[2,3,7][k],a+k*.066,6.13,depth-.41,R+.12*k,depth+.78,.22,.08*(k-1),.11)
        stone(j,4,pol(a+.13,R+.38,depth+.5),.18,.24,.31,a,5,'Stud • éclat')

asset('calyx')
for i in range(21):
    k=i%3
    a=tau*i/21+.25
    z=[-1.22,-.18,.79][k]
    j=joint('Pli de nacre',['branch','bass','kick'][k],org=pol(a,5.45),
            d=pol(a,.21+.08*k,-.23),r=(.1*sin(a),-.1*cos(a),.11*(-1)**k))
    rows=[]
    for t,b in [(0,.06),(.24,.76),(.56,1),(.82,.77),(.95,.42),(1,.03)]:
        h=a+.26*t
        rows.append([pol(h+f*b*.29,6.79-t*(2.88-.18*k),
                         z+.42*sin(pi*t)+b*(.15*cos(f*pi*2)+.27*f*f))
                     for f in [-1,-.75,-.5,-.25,0,.25,.5,.75,1]])
    back=[[p-Vector((0,0,.129)) for p in row] for row in rows]
    profile('Nacre',j,[2,4,7][k],rows[::-1])
    profile('Revers',j,[3,7,6][k],back)
    for n in (0,-1):
        profile('Bord',j,5,[[s[n] for s in layer] for layer in [rows,back]])
    for n in (2,4,6):
        wire(j,5 if n==4 else 6,[s[n] for s in rows],.046 if n==4 else .024,'Nervure' if n==4 else 'Bolt')
    for f in [-1,1]:
        leaf(j,3 if k else 5,a+.15,5.7,z+.18,4.67,z+.46,.17,.22*f,.09)

asset('reef')
for i in range(10):
    a=.17+i*.306
    j=joint('Échine','gyro' if i%2 else 'bass',org=pol(a,1.86),r=(0,0,.16*sin(i)))
    p=pol(a,1.86,.24*sin(i*4))
    stone(j,1 if i%2 else 0,p,.66,.54,.69,a)
    for k in range(3):
        leaf(j,[3,2,7][k],a,1.73,.16,2.52+.47*sin(i+k),.58,.22,(k-1)*.23,.06)

def star(name,m,r,ring):
    asset(name)
    j=joint('Marée','bass',s=(1,1.024,1.015))
    lathe(j,m,[(r*cos(a),r*sin(a)) for a in [-1.57+i*3.14/16 for i in range(17)]],32)
    for i in range(8):
        a=tau*i/8
        path=[pol(a+.17*k,r*sin(.24*k),r*cos(.24*k)) for k in range(2,12)]
        wire(j,2 if ring else 5,path,.022*r,'Veine')
    if ring:
        g=joint('Écliptique','gyro',r=(1.34,.12,.43),start=(1.17,-.22,.13))
        for i in range(14):
            a=i*tau/14
            arc(g,2 if i%2 else 5,[a+k*.069 for k in range(-3,4)],2.94,0,.13,.062,.1,'Anneau')
            stone(g,7,pol(a,3.18),.13,.14,.12,a,5,'Stud • lune')
star('moon',1,1.87,True)
star('pearl',7,1,False)

asset('garden')
for i in range(9):
    a=tau*i/9
    j=joint('Fleur','branch' if i%2 else 'bass',org=pol(a,.19),
            r=(.57*sin(a),-.57*cos(a),.13))
    leaf(j,[6,3,7][i%3],a,.07,0,1.48,.46,.53,.42,.49)
    for f in [-1,1]:
        leaf(j,4 if f<0 else 5,a,.14,.42,.91,.7,.22,.34*f,.17)
stone(j,8,Vector((0,0,.56)),.38,.35,.37,0)

asset('shoal')
for i in range(3):
    p=Vector(((i-1)*1.28,.37*cos(i*3),.47*sin(i*7)))
    j=joint(['Méduse','Graine','Éventail'][i],['bass','gyro','kick'][i],org=p,r=(.17,-.28,.25),s=(1.19,.86,1))
    stone(j,[7,5,2][i],p,.47 if i==0 else .19,.32,.31,i)
    for k in range(-3,4):
        pts=[p+Vector((.12*k+.076*sin(t*5+k),-.19*t,.15*cos(k+t))) for t in range(6-i)]
        if i==2:
            pts=[p+pol(1.7+.35*k,t*.29,.14*sin(k+t)) for t in range(4)]
        wire(j,[4,6,3][i],pts,.021 if i<2 else .066,'Cil')
        stone(j,6,pts[-1],.049,.087,.05,k,4,'Stud • graine')
