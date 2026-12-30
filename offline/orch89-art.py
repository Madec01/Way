"""Orphéon • one open balcony per player, Y ascent, +Z public side."""
# Share architectural profiles with the streets, stopping before building a district.
exec((root/'offline/facade-art.py').read_text().split('def plinth')[0])
def axis(name,channel,c,move=Z,turn=Z,scale=U,parent=None):
    j=joint(name,channel,c,move,turn,scale,parent)
    for f in j.animation_data.action.fcurves:
        for pt in f.keyframe_points:pt.interpolation='LINEAR'
    return j
def rod(g,a,b,r,m=1,n=7):
    tube('Bras',[a,b],r,m,g,n)
def disc(g,x,y,z,r,m):
    lathe('Articulation',x,y,[(.015,z-r*.44),(r,z-r*.28),(r,z+r*.28),(r*.72,z+r*.49),(.01,z+r*.49)],m,g,12)
def hall(name):
    asset(name)
    g=pivot('Tablier','rest',Z,[])
    for y,w,d,h,m in [(-3,5.75,2.1,.14,0),(-2.87,5.95,2.23,.12,1),(-2.72,5.68,2.14,.18,0),(-2.6,5.6,2.15,.05,2)]:
        stack('Coursive',0,.26,[(y,w/2,d/2,.27),(y+h,w/2,d/2,.27)],m,g)
    for side in [-1,1]:
        for i in range(4):
            x=(2.51-.56*i)*side
            prism('Garde corps',x,-2.61,1.35,.17,.56,.14,6,g)
            prism('Stud',x,-2.61,1.43,.07,.29,.03,2,g)
        rod(g,(side*2.52,-2.61,-.58),(side*.7,-.23,-.58),.17,6)
    return g
def percussion(heavy):
    g=hall('heavy' if heavy else 'agile')
    size=1 if heavy else .84
    bust=axis('Sternum','bow',(0,-2,-.63),turn=(.14,0,0))
    stack('Plastron',0,-.63,[(-2.62,.76,.53,.2),(-.78,.44,.49,.32),(.73,1.20*size,.68,.26),(1.24,1.31*size,.52,.33),(1.48,.5,.34,.21)],6,bust)
    for i in range(5):
        h=.96-i*.29;w=1.13-.10*i
        cutout('Côtes', [(-w,h),(0,h-.28),(w,h),(w,h+.14),(0,h-.07),(-w,h+.14)],.16,.19,1 if i%2 else 0,bust)
    disc(bust,0,1.03,.22,.28,2)
    head=axis('Nuque','bow',(0,1.44,-.45),turn=(.12,.28,0),parent=bust)
    stack('Masque',0,-.46,[(1.48,.23,.39,.09),(1.85,.56*size,.59,.22),(2.39,.69*size,.57,.27),(2.68,.56*size,.52,.16),(2.83,.24,.14,.12)],0 if heavy else 4,head)
    for s in [-1,1]:
        cutout('Visière',[(s*.028,2.01),(s*.56*size,2.16),(s*.55*size,2.26),(s*.028,2.19)],.166,.2,2 if heavy else 5,head)
        cutout('Aile',[(s*.45*size,2.05),(s*.49*size,2.46),(s*(1 if heavy else .8),2.93),(s*.83,2.21)],-.23,.22,1,head)
        disc(head,s*.64*size,2.16,-.29,.214,6)
    for i in [-1,0,1]:
        prism('Bec',i*.102,1.84,.17,.066,.36-.08*abs(i),.085,1,head)
    for i,s in enumerate([-1,1]):
        k=str(i)
        def P(x,y,z=1.12):return (s*x,y,z)
        A=P(1.25,1.17,.12);B=P(2.46,.57,.48);C=P(2.29,-.18,.92);D=P(1.23,-.99)
        root=axis('Appui'+k,'dent'+k,A,move=(0,-.082,0))
        shoulder=axis('Clavicule','wind'+k,A,turn=(0,0,s*.20),parent=root)
        disc(shoulder,*A,.52*size,1)
        disc(shoulder,*P(1.25,1.17,.44),.31,0)
        rod(shoulder,A,B,.23*size,6)
        rod(shoulder,P(1.28,1.42,.16),P(2.5,.81,.41),.092)
        elbow=axis('Coude','arm'+k,B,turn=(0,0,-s*.55),parent=shoulder)
        disc(elbow,*B,.32,4 if heavy else 1)
        rod(elbow,B,C,.18,0)
        rod(elbow,P(2.63,.65,.55),P(2.49,-.18,.92),.08)
        wrist=axis('Pince','wrist'+k,C,turn=(0,0,-s*.98),parent=elbow)
        disc(wrist,*C,.29,6)
        for jj in range(3):
            rod(wrist,P(2.14+jj*.11,.025,.97),P(2.07+jj*.11,-.18,1.24),.072,2)
        rod(wrist,C,D,.084 if heavy else .068,1)
        # 12 sides place an actual vertex at phi=-pi/2. Keep the centre
        # of the membrane and the felt at exactly y=-1.26 upon contact.
        # Export the bands individually. Decimation must never replace a
        # contact vertex on the central ring with an approximation of it.
        felt=[(.01,.85),(.205,.89),(.27,1.12),(.20,1.3),(.01,1.36)]
        for band in range(4):
            lathe('Feutre'+k,s*1.23,-.99,felt[band:band+2],7 if heavy else 2,wrist,12)
        stack('Fût',s*1.23,1.12,[(-2.47,.36,.33,.2),(-2.25,.78,.62,.3),(-1.5,1.05,.72,.44),(-1.32,1.09,.75,.45)],4 if heavy else 0,g)
        for x in [-.67,-.29,.29,.67]:
            rod(g,P(1.23+x*.72,-2.29,1.66),P(1.23+x,-1.34,1.85),.045,1)
        stack('Cercle',s*1.23,1.12,[(-1.5,1.09,.77,.45),(-1.4,1.09,.77,.45)],1,g)
        skin=axis('Peau'+k,'dent'+k,P(1.23,-1.26),move=(0,-.082,0))
        stack('Peau',s*1.23,1.12,[(-1.44,1,.71,.42),(-1.26,1,.71,.42)],7,skin)
        rod(g,P(1.23,-2.41,1.12),P(1.23,-2.61,.71),.3,1)
percussion(True)
percussion(False)

g=hall('keyboard')
# 25 distinct measured pitches, horizontal order shared across the city.
register=axis('Sommier','register',(0,-1.9,-.34),move=(0,.34,.36))
for i in range(25):
    x=(i-12)*.212
    z=.35-.105*x*x
    h=1.43-.13*abs(x)
    key=axis('Levier','note'+str(i),(x,h,z),turn=(-.44,0,0),parent=register)
    prism('Marche',x,h-1.42,z,.198,2.88,.29,7 if i%2==0 else 6,key)
    prism('Front',x,h-2.73,z+.17,.197,.26,.09,1,key)
    rod(key,(x,h,z),(x,h+.55,z),.066,6)
    prism('Masse',x,h+.72,z,.184,.33,.36,2 if i%3 else 4,key)
    prism('Longeron',x,-.12,z-.28,.206,4.87,.2,0,g)
    prism('Poussoir',x,h-3.17,z,.152,.27,.15,1,register)
for s in [-1,1]:
    stack('Piédroit',s*2.77,-.27,[(-2.57,.21,.6,.11),(1.8,.21,.46,.13),(2.78,.064,.24,.035)],1,g)
    rod(g,(s*2.77,2.52,-.36),(0,2.91,0),.09,2)
    rod(g,(s*2.77,-2.1,-.28),(0,-2,.33),.13,1)

def harp(short):
    g=hall('lyre' if short else 'harp')
    frame=axis('Console','pluck',(0,-2.36,-.18),turn=(.095,0,-.045))
    def top(x):return (1.66+.18*x*x if short else 1.94-.36*x+.18*sin(x*2))
    def bottom(x):return -1.7+.13*x*x
    for side in (-1,1):
        for delta,m in [(0,1),(.2,6)]:
            x=(2.25+delta)*side
            tube('Corne',[(x*.49,-2.55,-.15),(x*.95,-1.02,-.25),(x,.32,-.16),(x*1.05,top(x)-.12,-.07),(x*.93,top(x)+.24,.06)],.128,m,frame)
        disc(frame,side*2.22,top(2.22*side),0,.232,2)
    for k in (0,1):
        tube('Traverse',[(x,(top(x)+k*.21 if k else bottom(x)),0) for x in [i*.24 for i in range(-10,11)]],.16,1 if k else 6,frame)
    for i in range(8):
        x=(i-3.5)*.54
        b=bottom(x);h=top(x)+.21;centre=(h+b)*.5
        for sign,end in [(-1,b),(1,h)]:
            j=axis('Corde','string'+str(i),(x,end,.06),turn=(0,0,sign*.15),scale=(1,1.011,1),parent=frame)
            rod(j,(x,end,.06),(x,centre,.06),.046,7 if short else 2,6)
            disc(frame,x,end,0,.137,0)
        arm=axis('Onglet','finger'+str(i),(x-.2,b,.36),turn=(0,0,-.31),parent=frame)
        rod(arm,(x-.2,b,.36),(x-.2,centre,.36),.071,6)
        rod(arm,(x-.2,centre,.36),(x-.11,centre,.13),.125,4)
        disc(arm,x-.2,centre,.35,.114,1)
        disc(frame,x-.2,b,.36,.15,1)
harp(False)
harp(True)

g=hall('horn')
stack('Tour',0,-.7,[(-2.61,1.88,.8,.44),(-2.27,1.78,.76,.4),(.82,1.41,.63,.24),(2.84,.49,.42,.19)],0,g)
for s in [-1,1]:
    for j in range(3):
        x=s*(1.44+.27*j)
        tube('Conduit',[(x,-2.48,0),(x,-1,0),(s*(2.03+.23*j),-.32,.12),(s*(2.03+.23*j),1.74-.21*j,.12),(.85*s,2.4-.21*j,0)],.122,1,g)
    ext=axis('Coulisse','extension',(s*2.48,-.4,.15),move=(0,-.55,0))
    tube('Trombone',[(s*2.16,.22,.21),(s*2.16,-1,.21),(s*2.47,-1.29,.21),(s*2.76,-.99,.21),(s*2.76,.26,.21)],.091,2,ext)
    for x in [2.16,2.76]:
        rod(g,(s*x,-.39,.21),(s*x,1.23,.21),.132,6)
for i in range(3):
    x=(i-1)*.84
    j=axis('Piston','piston'+str(i),(x,-.69,.55),move=(0,-.69,0))
    rod(j,(x,-.29,.55),(x,-1.75,.55),.177,6)
    prism('Poussoir',x,-.61,.55,.72,.26,.69,2,j)
    rod(g,(x,-2.43,.55),(x,-1.61,.55),.336,1)
    for y in [-1.64,-2.29]:rod(g,(x,y-.068,.55),(x,y+.068,.55),.39,6)
bell=axis('Respiration','inflate',(0,1,-1),move=(0,.26,.45),turn=(-.31,.13,0))
lathe('Trompe',0,1,[(.17,-1),(.48,-.3),(.63,.76),(.75,1.06),(.62,1.06),(.21,-.5)],1,bell,18)
lathe('Fond',0,1,[(.015,.74),(.63,.75)],3,bell,18)
diaphragm=axis('Poumon','inflate',(0,1,-.38),scale=(1.17,1.17,1.32))
for i in range(5):
    lathe('Anche',0,1,[(.57,.14*i),(.71,.14*i+.077),(.57,.14*i+.14)],6,diaphragm,16)
for i in range(12):
    a=tau*i/12
    j=axis('Pavillon','flare',(.55*cos(a),1+.55*sin(a),.75),turn=(-.55*sin(a),.55*cos(a),0),parent=bell)
    def lip(r,z):return [(r*cos(a+b),1+r*sin(a+b),z) for b in (-.248,-.124,0,.124,.248)]
    loft('Lèvre',[lip(r,z) for r,z in [(.58,.8),(.75,1.29),(1.21,1.52),(1.39,1.65),(1.35,1.75),(1.19,1.64),(.66,1.41),(.49,.84)]],1 if i%2 else 7,j,False)
    tube('Ourlet',lip(1.38,1.66),.061,2,j)

g=hall('bass')
for s in [-1,1]:
    for x in [1.73,2.54]:
        rod(g,(x*s,-2.6,.01),(x*s,2.64,.01),.136,6)
        rod(g,(x*s,-2.59,.131),(x*s,2.64,.131),.026,2)
    for y in [-2.32,2.64]:
        prism('Arceau',2.14*s,y,0,1.18,.34,.77,1,g)
    j=axis('Contrepoids','low'+str(0 if s<0 else 2),(2.17*s,1.4,.15),move=(0,-2.62,0))
    for k in range(4):
        prism('Lest',2.14*s,1.04+k*.31,.1,.59,.26,1,4 if k==1 else 1,j)
for k in range(3):
    y=-2.54+k*1.76
    prism('Ancrage',0,y,0,3.54,.17,1.54,0,g)
    j=axis('Plateau','low'+str(k),(0,y,0),move=(0,.77,0))
    prism('Table',0,y+.61,0,3.39,.19,1.62,7,j)
    prism('Filet',0,y+.47,0,3.28,.107,1.46,4,j)
    b=axis('Soufflet','low'+str(k),(0,y,0),scale=(1,2.83,1))
    for i in range(3):
        stack('Accordéon',0,0,[(y+.14*i,1.17,.54,.11),(y+.14*i+.07,1.4,.69,.14),(y+.14*i+.14,1.17,.54,.11)],1,b)
