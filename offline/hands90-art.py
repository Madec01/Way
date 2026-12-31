# The hand is built from a sequence of lofts. Local (+x) points out of the
# theatre, so every socket can be played from the gallery above, below or aside.
exec((root/'offline/iris83-forms.py').read_text())
X,Y,D=Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))
def section(j,m,name,rows):
    profile(name,j,m,rows,True)
def band(j,m,name,p,q,rs,n=10):
    p,q=Vector(p),Vector(q)
    b=q-p
    u=b.cross(D)
    if u.length<.0005:u=b.cross(X)
    u.normalize()
    v=b.normalized().cross(u)
    rings=[]
    for t,r in rs:
        rings.append([p+b*t+r*(u*cos(tau*i/n)+v*sin(tau*i/n)) for i in range(n)])
    section(j,m,name,rings)
def bar(j,m,p,q,w,n=8,name='Bielle'):
    band(j,m,name,p,q,[(0,.003),(0,w),(1,w),(1,.003)],n)
def pad(j,m,name,org,size,w=0):
    p=Vector(org);x,y,z=[a*b*.5 for a,b in zip([X,Y,D],size)]
    mesh(name,[p+i*x+k*y+l*z for l in [-1,1] for i,k in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,j,w)
def ball(j,m,name,p,r,n=10):
    p=Vector(p)
    band(j,m,name,p-D*r,p+D*r,[((1-cos(a*pi/6))*.5,r*sin(a*pi/6)) for a in range(7)],n)
def knuckle(j,p,w):
    ball(j,2,'Nœud doré',p,w,8)
    bar(j,0,p+D*w*.66,p+D*w*1.03,w*.54)
    bar(j,5,p+D*w*1.01,p+D*w*1.09,w*.32,6,'Stud • rivet')
def bone(j,a,b,w,name):
    band(j,1,name,a,b,[(.095,.48*w),(.15,.83*w),(.24,w),(.61,.86*w),(.82,.93*w),(.91,.73*w),(.94,.38*w)],9)
    band(j,2,'Bague',a,b,[(.19,.96*w),(.24,w*1.027),(.29,.99*w)],9)
    wire(j,2,[a.lerp(b,k)+D*w*v for k,v in [(.24,.97),(.42,.91),(.63,.86),(.82,.95)]],.016)
def tip(j,p,r):
    # Split the contact band into short rings so lower detail keeps the pole.
    rows=[[(p+r*Vector((sin(a)*cos(b),-cos(a),sin(a)*sin(b)))) for b in [tau*i/8 for i in range(8)]] for a in [0,.45,.91,pi/2,2.,2.52,pi]]
    for a,b in zip(rows,rows[1:]):section(j,7,'Pulpe',[a,b])
def organ(name):
    asset(name)
    base=pivot('Loge','rest',Z,[])
    if name=='salon':
        # The little finger kisses the contact stud along +Z. All other
        # phalanges stay ahead of the velvet instead of disappearing into it.
        base=pivot('Charge de corniche','rest',Z,[(0,(0,-.135,.912),Z,U)],base)
    # Moving pressure group: the arm and its bearing travel on a common y rail.
    press=joint('Chariot de pression','press',base,d=(0,-.196,0))
    pivotW=Vector((2.02,1.07,-.32))
    plumb=joint('Piston du bras','reach',press,d=(.61 if name=='salon' else -.336,0,0))
    wrist=joint('Carpe','arm',plumb,pivotW,r=(0,0,-.39))
    # Cuff attaches directly to the side wall. Inner sleeve slides inside it.
    start,end=Vector((3.19,1.07,-.32)),pivotW
    band(base,2,'Éventail de loge',start,end,[(0,.35),(.02,.77),(.09,.77),(.12,.59),(.15,.6)],16)
    band(base,4,'Velours de loge',start,end,[(.08,.64),(.18,.61),(.27,.53)],16)
    bellow=joint('Soufflet','reach',press,start,s=(.48 if name=='salon' else 1.288,1,1))
    band(bellow,3,'Manche plissée',start,end,[(i/19,.486-.15*i/19+.08*(i%2)) for i in range(3,19)],14)
    for i in (3,7,11,15):
        r=.572-.15*i/19
        band(bellow,2,'Stud • passementerie',start,end,[(i/19-.024,r-.022),(i/19,r+.012),(i/19+.024,r-.022)],14)
    band(plumb,2,'Manchette',start,end,[(.72,.29),(.75,.51),(.79,.52),(.91,.39),(.96,.41),(.99,.33)],16)
    band(plumb,0,'Émail',start,end,[(.8,.525),(.89,.43)],16)
    knuckle(wrist,pivotW,.34)
    # Continuous convex metacarpal vault, little finger edge lifted.
    rows=[]
    for x,y,z,height,width in [(2.17,1.06,-.32,.168,.23),(1.85,1.09,-.34,.274,.32),(1.61,1.105,-.30,.337,.44),(1.37,1.14,-.27,.38,.54),(1.03,1.14,-.29,.349,.62),(.81,1.128,-.31,.27,.54),(.697,1.132,-.3,.105,.477)]:
        row=[]
        for i in range(14):
            a=tau*i/14
            row.append(Vector((x+.087*sin(a)**2,y+height*cos(a)-.146*sin(a),z+width*sin(a))))
        rows.append(row)
    section(wrist,1,'Paume concave',rows)
    for i in (0,1,3,5,7,10):
        wire(wrist,2,[row[i] for row in rows],.019)
    centre=Vector((1.42,1.075,.24))
    bar(wrist,2,centre,centre+.05*D,.194,10,'Came')
    bar(wrist,3,centre+.05*D,centre+.081*D,.132,8,'Émail carmin')
    # Empty datums survive Blender edits and can be verified in the source.
    def datum(title,parent,p):
        ob=bpy.data.objects.new('Contact '+title,None)
        parent.users_collection[0].objects.link(ob)
        ob.parent=parent
        ob.location=Vector(p)-Vector(parent['origin'])
        ob.empty_display_size=.042
        ob.empty_display_type='SPHERE'
    if name!='pince':datum('support',press,(0,.135,-.912) if name=='salon' else Z)
    # The tangent point of the first finger is (0,0,0) in the playing pose.
    for i in range(4):
        z=-i*.259
        k=Vector((.792+.036*i,.951+.144*i,z))
        p=Vector((.249-.047*i,.865+.197*i,z-.015))
        d=Vector((.007-.016*i,.459+.155*i,z))
        q=Vector((0,.135,z)) if not i else Vector((-.014-.013*i,.335+.138*i,z))
        if name=='salon':
            q=Vector((.123*(3-i),.135,z))
            d=Vector((.065*(3-i),.468+i*.067,z))
        if name=='clavier' and i==1:q=Vector((.023,.135,z))
        if name in ['tension','ressort']:
            p=Vector((.157, .564+.05*i,z))
            d=Vector((0,.135,z))
            q=Vector((.394,.173+.018*i,z))
        # On the cornice the three leading digits change span for each
        # of the four elevations. The little finger stays on the stud.
        anchor=wrist
        if name=='salon' and i!=3:
            anchor=joint('Éventail '+str(i),'span'+str(i),wrist,d=(.092,0,0))
        a=joint('Métacarpe '+str(i),'raise'+str(i),anchor,k,r=(0,.08*i,-.49))
        b=joint('Phalange '+str(i),'curl'+str(i),a,p,r=(0,0,.98))
        c=joint('Ongle '+str(i),'curl'+str(i),b,d,r=(0,0,.77))
        for r,v,w,radius in [(a,k,p,.148),(b,p,d,.14),(c,d,q,.128)]:
            if name in ['tension','ressort'] and v==d:tip(r,v,.135)
            else:knuckle(r,v,radius*.91)
            bone(r,v,w,radius,'Phalange')
        tip(c,q,.135)
        datum(str(i),c,d-.135*Y if name in ['tension','ressort'] else q-.135*D if name=='salon' and i==3 else q-.135*Y)
        bar(c,2,d+D*.134,d.lerp(q,.72)+D*.124,.036,6,'Stud • ongle')
    # Opposed thumb crosses in front of the palm.
    k=Vector((1.58,.89,.103));p=Vector((1.17,.617,.402));d=Vector((.91,.413,.493));q=Vector((.616,.342,.413))
    if name=='salon':
        k=Vector((1.53,.825,.17));p=Vector((1.28,.548,.51));d=Vector((.94,.193,.515));q=Vector((.55,-.135,.334))
    a=joint('Trapèze','thumb',wrist,k,r=(-.28,.06,-.37) if name=='salon' else (-.18,-.16,.52))
    b=joint('Pouce','thumb',a,p,r=(0,0,-.28 if name=='salon' else .36))
    c=joint('Opposition','thumb',b,d,r=(0,0,-.38 if name=='salon' else .49))
    for j,u,v,r in [(a,k,p,.19),(b,p,d,.177),(c,d,q,.167)]:
        knuckle(j,u,r*.88);bone(j,u,v,r,'Pouce')
    tip(c,q,.154)
    if name in ['verrou','clavier','ressort']:
        # Black lower bearing, extending all the way back into the recess.
        pad(base,0,'Traverse',(1.38,-.846,-.38),(3.68,.22,1.27),.052)
        pad(base,2,'Filet',(1.38,-.81,.27),(3.68,.046,.054),.013)
        bar(base,2,(-.34,-.778,.075),(.32,-.482,.075),.06)
        pad(press,1,'Touche',(.32,-.117,-.336),(1.42,.234,1.12),.047)
        pad(press,2,'Claquoir',(.32,-.201,.232),(1.39,.039,.037))
        for x in [-.073,.82]:
            bar(press,2,(x,-.65,0),(x,-.222,0),.087)
            bar(base,6,(x,-.83,0),(x,-.48,0),.117)
        spring=joint('Ressort de rappel','press',base,(.24,-.747,.118),s=(1,.62,1))
        wire(spring,2,[Vector((.281+.125*cos(i*tau/10),-.747+.514*i/50,.063+.125*sin(i*tau/10))) for i in range(51)],.034,'Ressort')
        link=joint('Linéaire','slide',base,d=(.83,0,0))
        pad(link,2,'Pêne',(1.59,-.34,-.42),(1.08,.169,.38),.032)
        if name=='verrou':
            for i in range(7):
                x=1.13+.255*i
                names=['Pêne','Crochet','Broche','Traverse','Contrepoids','Glissières','Béquille']
                delta=[(.55,0,.24),(0,.57,.09),(0,0,.57),(-.32,.37,.09),(0,-.72,.12),(0,-.35,.17),(.21,-.37,.03)]
                angle=[0,.14,0,.58,-.06,0,-1.23]
                lock=joint(names[i],'lock'+str(i),base,(x,-.67,.074),d=delta[i],r=(0,0,angle[i]))
                if i==1:
                    wire(lock,2,[Vector((x+.08*cos(tau*j/11),-.132+.117*sin(tau*j/11),.154)) for j in range(10)],.036,'Croc')
                if i==2:bar(lock,6,(x,-.134,-.44),(x,-.134,.15),.066)
                if i==3:pad(lock,2,'Poutre',(x,-.132,.14),(.353,.081,.127))
                if i==4:ball(lock,0,'Plomb',(x,-.593,.232),.145)
                if i==5:
                    pair=joint('Glissière haute','lock5',base,d=(0,.35,.17))
                    pad(pair,6,'Glissière',(x+.092,-.325,.123),(.062,.676,.089))
                if i==6:bar(lock,6,(x,-.526,.14),(3.1,-.078,.14),.071)
                pad(lock,2 if i%2 else 1,'Barillet',(x,-.425,.074),(.162,.62,.179),.039)
                bar(lock,3,(x,-.52,.173),(x,-.52,.21),.056)
                bar(lock,2,(x,-.23,.154),(x,-.23,.243),.096,3+i,'Sceau')
                pad(lock,3,'Bec de clé',(x,-.32+.027*i,.206),(.06+.01*i,.08,.063))
        else:
            cam=joint('Marteau','hammer',base,(2.726,-.747,.36),r=(0,0,1.51))
            bar(cam,2,(2.726,-.747,.36),(2.726,.28,.36),.042)
            bar(cam,3,(2.53,.28,.36),(2.91,.28,.36),.127)
            bar(cam,2,(2.516,.28,.36),(2.582,.28,.36),.134)
            for i in range(5):
                x=1.27+.337*i
                j=joint('Claquoir '+str(i),'lock'+str(i),base,(x,-.57,.14),r=(0,0,-.18),d=(0,-.17,.405))
                pad(j,1,'Lame',(x,-.337,.14),(.238,.78,.28),.028)
                pad(j,0,'Dièse',(x-.145,-.143,.219),(.134,.394,.174),.009)
        return
    if name=='pince':
        # String is broken at the plucking pad into two segments, socket local.
        for sign in [-1,1]:
            # Keep both ends stationary and the junction at Z=0 by baking
            # 25 affine keys. The tip travels from x=-.336 to x=0 on the pull.
            origin=Vector((-.336,-.042,sign*1.52))
            keys=[]
            for frame in range(25):
                x=.028*(frame-12)
                angle=math.atan2(-sign*x,1.52)
                keys.append((frame/24,Z,(0,angle,0),(1,1,1/cos(angle))))
            j=pivot('Fil '+str(sign),'deflect',origin,keys,press)
            datum('fil '+str(sign),j,origin-sign*1.52*D+.042*Y)
            band(j,2,'Fil de laiton',origin,origin-sign*1.52*D,[(0,.042),(1,.042)],8)
            bar(press,1,origin,(3.19,.35,sign*1.52),.103)
            bar(press,2,origin-.14*Y,origin+.134*Y,.112)
        pad(press,0,'Chevalet',(2.93,.326,0),(.22,.216,3.271),.06)
        return
    if name in ['tension','ressort']:
        for y in [-.5,-.4]:
            bar(base,2,(.2,y,-.35),(.2,y+.08,-.35),.917,20)
        bar(press,0,(.2,-.067,-.35),(.2,0,-.35),.821,20)
        hoop=joint('Peau tendue','press',base,(.2,-.33,-.35),s=(1,.256,1))
        band(hoop,2,'Peau plissée',(.2,-.33,-.35),(.2,-.066,-.35),[(0,.892),(.36,.869),(.64,.884),(1,.82)],20)
        for i in range(5):
            x=.24+i*.44
            j=joint('Onde '+str(i),'wave'+str(i),base,d=(0,-.34,0))
            pad(j,1,'Résonateur',(x,-.736,-.31),(.32,.23,.84),.038)
        pad(base,2,'Contrepoids',(2.005,-.46,-.31),(2.36,.18,.46))
        return
    # Grip: cornice at the same local datum as the striking plate.
    pad(press,3,'Poignée',(.32,-.212,-.337),(.94,.424,1.034),.064)
    pad(press,2,'Lèvre',(.25,-.173,-.835),(.93,.22,.08),.04)
    for i in range(3):
        bar(press,2,(-.13,-.11-i*.09,-.853),(-.13,-.11-i*.09,.14),.036)
    grip=joint('Attache textile','curtain',press,(.179,-.346,-.43),s=(.63,3.73,1))
    band(grip,3,'Fronce',(.179,-.346,-.43),(.179,-.682,-.43),[(0,.153),(.46,.19),(.94,.282)],14)
    bar(grip,2,(.179,-.47,-.43),(.179,-.51,-.43),.213,14)
for name in lowModels:organ(name)
