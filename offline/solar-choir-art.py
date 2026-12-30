"""The sixth gate. A second casting of the Atlas waxes in the solar foundry.
Rest on the nod and lag channels = .18, preparation = 0, contact = 1.
Re-use the original immutable V78 workshop for sockets and stone carriers.
"""
from textwrap import dedent
source=(root/'offline/faces-art.py').read_text()
exec(source[:source.index('for family in families:')])
fixture=compile(dedent(source[source.index('    asset(family)'):source.index("    rise=pivot('Awakening")]),'mounts','exec')
features=compile(dedent(source[source.index("    if family=='sibyl':",source.index('    eyes=pivot')):]),'features','exec')
atlas=mesh
def mesh(name,v,f,m,bevel=0,jaw=False):
    if name=='Resonator':return
    if name=='Lower lip':
        # A projecting edge remains lit both in the shadow of a bow and at profile.
        m=2
        v=[(x*1.14,y+(y+.555)*.37,z+.038) for x,y,z in v]
    if name=='Eye':
        v=[(x,y+(y-.055)*.22,z+.081) for x,y,z in v]
    if name=='Upper lip':m=4
    if name=='Effigy' and family in ('guard','bust','wing'):m=4 if family!='wing' else 6
    if name in ('Crown','Diadem'):return emit(name,v,f,m,crown,bevel)
    if name=='Mandible' and family=='guard':m=4
    if name=='Prism' and family in ('guard','bust','wing'):
        return emit(name,v,f,m if m!=5 else 1,crown)
    return atlas(name,v,f,m,bevel,jaw)
def casting(phase,parent):
    a=phase
    origin=(0,-.63,-.18)
    throat=pivot('Awakening','turn',origin,[(0,Z,Z,U),(.5,Z,(-.052,-.15,-.027),U),(1,Z,(-.041,-.44,-.012),U)],parent)
    neck=pivot('Nape','kick',origin,[(0,Z,(-.029,0,0),U),(.18,Z,Z,U),(1,(0,-.053*a,.034),(.081*a,0,0),U)],throat)
    head=pivot('Accent','kick',(0,-.38,-.01),[(0,Z,(-.065,0,0),U),(.18,Z,Z,U),(.65,Z,(.139*a,.022,0),U),(1,Z,(.294*a,0,.03*(a-.78)),U)],neck)
    y=-.51 if family=='relief' else -.37
    jaw=pivot('Mandible','sing',(0,y,.003),[(0,Z,Z,U),(.27,(0,-.031,.026),(.124,0,0),U),(.72,(0,-.086,.092),(.34,0,0),U),(1,(0,-.126,.169),(.472,0,0),U)],head)
    eyes=pivot('Lids','eyes',(0,.048,.686),[(0,(0,0,-.08),Z,(1,.03,1)),(1,Z,Z,U)],head)
    crown=pivot('Tiara','lag',(0,.24,-.05),[(0,Z,(-.071,0,0),U),(.18,Z,Z,U),(1,(0,-.017,0),(.102*a,0,0),U)],head)
    return neck,head,jaw,eyes,crown

families+=['bust','guard','wing']
lowModels.extend(['bust','guard','wing','tier','chorus'])
for family,a in zip(families,[.88,.97,.65,.87,.94,.71,1.21,1.09,.77]):
    exec(fixture)
    neck,head,jawBone,eyes,crown=casting(a,seat)
    exec(features)
    # Throat shadow recessed in the maxilla, never the luminous tongue of Atlas.
    y=-.7 if family=='relief' else -.54
    emit('Cavity', [(-.33,y+.02,.55),(.33,y+.02,.55),(.18,y-.42,.366),(-.18,y-.42,.366)],[(0,1,2,3)],3,head)
    if family in ('bust','guard','wing'):
        slab('Polished chin',jawBone,1,[(-.23,-.76),(.23,-.76),(.127,-.985),(0,-1.052),(-.127,-.985)],.638,.131)
        slab('Chin inlay',jawBone,4,[(-.114,-.796),(.114,-.796),(0,-.96)],.648,.012,.003)
    if family=='sibyl':
        link('Necklace',stone,6,(0,-1.7,-.29),(0,-.35,-.18),.68,.37)
    if family not in ('bust','guard','wing'):continue
    rib=hinge('Breath','bass',(0,-2.36,-.23),stone,(-.035,0,0),(0,.03,.01))
    link('Neck',neck,4,(0,-1.5,-.35),(0,-.35,-.14),.44,.38,10)
    link('Pectoral',rib,0,(0,-2.39,-.28),(0,-1.36,-.31),.81,.59,12,.046)
    link('Socket',stone,6,(0,-2.4,-.23),(0,-2.18,-.21),1.01,.92,10)
    for i in range(3):
        y=-1.24-i*.107
        link('Collar',rib,1 if i!=1 else 4,(0,y,-.28),(0,y-.07,-.28),.53+.07*i,n=10)
    for k in (-1,1):
        p=lambda profile:[(k*x,y) for x,y in profile]
        slab('Shoulder armour',rib,6,p([(.12,-1.44),(.65,-1.29),(1.34,-1.55),(1.46,-1.83),(.97,-2.22),(.19,-2.32)]),.21,1.05,.05)
        for i in range(3):
            y=-1.47-.108*i
            slab('Clavicle',rib,4 if i==1 else 1,p([(.01,y-.34),(1.04,y-.019),(1.3,y-.11),(.16,y-.43)]),.56-i*.03,.3,.016)
        slab('Chin runner',jawBone,1,p([(.07,-.86),(.36,-.696),(.43,-.68),(.205,-.98),(.026,-1.01)]),.614,.074)
        link('Auricle',head,1,(k*.68,.03,.1),(k*.85,.03,.1),.273,.22,10)
        link('Spindle',head,3,(k*.83,.03,.1),(k*.92,.03,.1),.139,n=8)
        if family=='guard':
            slab('Coronet',crown,1,p([(.18,.79),(.62,.67),(.865,1.1),(1.05,1.54),(.472,1.124)]),.371,.17)
            slab('Fascia',crown,0,p([(.26,.873),(.62,.746),(.905,1.306),(.471,1.036)]),.381,.046)
            slab('Helm cheek',head,1,p([(.51,-.14),(.76,.19),(.84,-.03),(.67,-.72),(.59,-.84)]),.49,.18,.015)
            slab('Temple etching',head,0,p([(.59,-.21),(.741,.031),(.66,-.5)]),.499,.016)
            for i in range(3):
                x=.12+.19*i;h=1.88-.21*i
                slab('Lance',crown,1 if i!=1 else 4,p([(x,.71),(x+.19,.51),(x+.39,h+.24),(x+.21,h)]),.195,.35)
        if family=='bust':
            for i in range(5):
                x=i*.155
                slab('Sun feather',crown,1 if i%2 else 4,p([(x,.44),(x+.115,.5),(x*1.63+.2,1.68-.094*i),(x*1.63,1.49-.094*i)]),-.11,.14)
                link('Stud feather',crown,1,(x*k,.53,-.075),((x*1.63+.11)*k,1.53-.094*i,-.075),.024,.012,5,0)
        if family=='wing':
            wing=hinge('Golden remiges','strings',(k*1.05,-1.56,-.44),rib,(0,-k*.084,-k*.118))
            for i in range(5):
                x=1.05+.176*i; y=2.2-.441*i
                slab('Shield quill',wing,1 if i%2 else 4,p([(.74,-1.68),(.97+i*.098,-1.6),(x+.17,y),(x,y-.143)]),-.211-i*.077,.25,.02)
                link('Quill spine',wing,1,(k*(.85+i*.096),-1.6,-.19-i*.077),(k*(x+.086),y-.235,-.19-i*.077),.033,.013,6)
    slab('Heart',rib,2,[(0,-1.52),(.13,-1.86),(0,-2.16),(-.13,-1.86)],.6,.38)

asset('tier')
stone=pivot('Terrace','bass',Z,[])
slab('Fluted podium',stone,0,[(-1.32,-2.36),(1.32,-2.36),(1.38,-12.52),(-1.38,-12.52)],1.32,2.64,.044)
for k in [-1,1]:
    slab('Foundry seam',stone,4,[(k*1.04,-2.43),(k*1.19,-2.43),(k*1.12,-12.43)],1.343,2.69,.019)
for i in range(5):
    r=1.57-.14*i
    y=-2.4+.48*i
    slab('Curule stair',stone,0 if i%2==0 else 6,[(-r,y),(r,y),(r,y+.48),(-r,y+.48)],r,2*r,.023)
    slab('Inlaid thread',stone,1,[(-r,y+.28),(r,y+.28),(r,y+.356),(-r,y+.356)],r+.009,2*r+.018,.01)
for k in [-1,1]:
    x=k*1.138
    link('Cup shaft',stone,4,(x,-1.4,1.09),(x,-.32,1.09),.155,.076)
    link('Fire bowl',stone,1,(x,-.391,1.09),(x,-.163,1.09),.103,.291,9,.017)
    link('Embers',stone,8,(x,-.165,1.09),(x,-.118,1.09),.275,.227,9,.013)
    link('Incense',stone,2,(x,-.12,1.09),(x+.025,.105,1.067),.159,.035,6)
    for i in range(4):
        y=-1.9+i*.48
        slab('Seal',stone,2,[(k*.13,y),(0,y+.142),(-k*.13,y),(0,y-.142)],1.438-i*.14,.16)
asset('chorus')
family='chorus'
stone=pivot('Choristers','bass',Z,[])
neck,head,jawBone,eyes,crown=casting(.94,stone)
slab('Distant profile',head,4,[(-.72,.47),(.72,.47),(.53,-.43),(0,-.53),(-.53,-.43)],.4,.86,.036)
slab('Diadem',crown,1,[(-.84,.27),(-.77,1.157),(0,.85),(.77,1.157),(.84,.27)],.52,1.1,.04)
slab('Lips',jawBone,2,[(-.49,-.55),(.49,-.55),(.23,-.93),(-.23,-.93)],.594,.95,.04)
slab('Neck',stone,6,[(-.82,-1.7),(.82,-1.7),(.28,-.38),(-.28,-.38)],.04,.61,.038)
emit('Prow',[(0,.227,.563),(.211,-.239,.39),(-.211,-.239,.39),(0,-.224,.936),(0,-.338,.711)],[(0,1,3),(3,2,0),(3,1,4),(2,3,4),(1,2,4)],1,head,.021)
slab('Pediment',crown,4,[(-.66,.431),(0,.66),(.66,.431),(0,1.51)],.56,.82,.02)
slab('Cavity',head,3,[(-.41,-.412),(.41,-.412),(.19,-.84),(-.19,-.84)],.36,.28,.009)
for k in (-1,1):
    slab('Zygoma',head,1,[(k*.18,-.086),(k*.682,-.007),(k*.47,-.36)],.49,.22,.011)
    slab('Eyes',eyes,3,[(k*.07,.094),(k*.66,.23),(k*.45,-.04)],.49,.14,.012)
    slab('Brow',head,1,[(k*.03,.11),(k*.66,.25),(k*.28,.29)],.58,.22)
asset('causeway')
stone=pivot('Via Solis','bass',Z,[])
slab('Keystone',stone,0,[(-6,-3.2),(6,-3.2),(6,-2.5),(-6,-2.5)],11.02,22.04,.015)
for k in [-1,1]:
    def chase(label,outline,m,h=.01):
        # Top-only inlays are flush with the road; no duplicate walls or hidden faces.
        emit(label,[(k*x,-2.5+h,z) for x,z in outline],[tuple(range(len(outline)))],m,stone)
    for x,w,m in [(.065,.022,4),(2.87,.091,4),(3.04,.035,1),(3.24,.21,3),(3.57,.049,1),(4.36,.083,2),(4.58,.23,4),(5.09,.043,1),(5.56,.31,3)]:
        chase('Vanishing inlay',[(x,-11),(x+w,-11),(x+w,11),(x,11)],m)
    for i in range(-5,6):
        z=i*2
        chase('Masons mark',[(3.7,z+.25),(4.22,z+.87),(4.22,z+.76),(3.7,z+.08)],1)
        chase('Anointing',[(4.14,z-.76),(4.2,z-.16),(3.74,z-.52)],4)
        chase('Fret',[(5.19,z-.23),(5.375,z+.04),(5.19,z+.27)],1)
        if i%2==0:
            chase('Broken slate',[(.36,z+.26),(2.71,z-.89),(2.71,z-.961),(.36,z+.22)],6)
