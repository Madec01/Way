"""Rebind the original Atlas carving and build the moving bays, crown and split doors."""
old=(root/'offline/sentinels-blender.py').read_text()
emit=mesh
def key(name,channel,at=Z,loc=Z,rot=Z,scale=U,parent=None):
    return pivot(name,channel,at,[(0,Z,Z,U),(1,loc,rot,scale)],parent)

# Atlas geometry is authored in exactly the same rest space.
def mesh(name,v,f,m,bevel=0,jaw=False):
    if mode=='face':
        if name in ['Neck','Plinth','Collar'] and variant==2:return
        x=sum(p[0] for p in v)/len(v)
        side=1 if x>0 else -1
        rig=neck if jaw==2 else chin if jaw else head
        if name=='Eye':rig=eyes
        if name in ['Wing','Tassel']:rig=fan[side]
        if variant==1:
            v=[(a*(.88+.12*min(1,abs(b))),b*1.08,c*(1.12 if b<.2 else 1)) for a,b,c in v]
            if name in ['Crown','Temple','Brow']:m=4
            if name=='Eye':m=5
        if variant==2 and name=='Tassel':return
    else:
        rig=parts[int(jaw)]
        if name=='Flute':rig=column
        if name=='Pipe light':rig=organ
        if name=='Lancet':rig=organ
        if name=='Halo feather' or name=='Burnished edge':rig=feather
    return emit(name,v,f,m,rig,bevel)

exec(old[old.index('def shell'):old.index('ring(1.13')])
exec(old[old.index('def beam'):old.index('for j in range(3):\n    y=-2.24')])
def blade(name,path,mat,rig,depth=.1):
    n=len(path)
    emit(name,path+[(x,y,z-depth) for x,y,z in path],[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],mat,rig,.009)

mode='face'
for variant,label in enumerate(['guardian','oracle','keystone']):
    asset(label)
    neck=pivot('Collar','wake',Z,[])
    turn=key('Audience','turn',(0,-.8,0),rot=(0,.94,0),parent=neck)
    rise=pivot('Awakening','wake',(0,-.54,-.22),[(0,Z,(.38,0,0),U),(.7,Z,(-.05,0,0),U),(1,Z,Z,U)],turn)
    head=key('Pulse','kick',(0,-.65,-.08),rot=(.32,0,0),parent=rise)
    chin=pivot('Chant','sing',(0,-.37,-.05),[(0,Z,Z,U),(.34,(0,-.016,0),(.134,0,0),U),(1,(0,-.049,.016),(.49,0,0),U)],head)
    eyes=pivot('Iris','eyes',(0,.048,.686),[(0,(0,0,-.06),Z,(1,.03,1)),(1,Z,Z,U)],head)
    fan={s:key('Feather','brass',(s*.61,.14,.08),rot=(0,s*.14,-s*.44),parent=head) for s in (-1,1)}
    exec(old[old.index('ring(1.13'):old.index('# Right-hand bay')])
    for s in [-1,1]:
        if variant!=2:
            blade('Pauldron',[(s*x,y,z) for x,y,z in [(.29,-.89,-.21),(.96,-.73,-.37),(1.63,-1.06,-.66),(1.17,-1.76,-.28),(.44,-1.47,.15)]],0,neck,.34)
            for i in range(4):
                x=.53+i*.21
                blade('Gorget',[(s*x,-.95,.064-i*.1),(s*(x+.13),-.87,.04-i*.1),(s*(x+.25),-1.42,.09-i*.108),(s*x,-1.62,.12-i*.105)],1 if i%2 else 4,neck)
        for i in range(3+variant):
            x=.09+i*.15
            y=1.95-i*.18 if variant==0 else 1.15+.18*i
            blade('Crest',[(s*x,.63,.36),(s*(x+.16),.49,.34),(s*(x+.19),y-.33,.14),(s*(x+.07),y,.055)],1 if i%2 else 4,fan[s])
            blade('Inlay',[(s*(x+.05),.75,.385),(s*(x+.098),.78,.38),(s*(x+.11),y-.22,.19)],2 if variant!=1 else 5,fan[s],.022)

mode='hall'
asset('arcade')
wall=pivot('Footing','wake',Z,[])
column=key('Flying buttress','vault',(6.9,-2,0),rot=(0,0,-.39))
vault=key('Split roof','vault',(6.78,4.85,0),rot=(0,0,-1.26),parent=column)
organ=key('Reeds','vault',(9,-2,0),loc=(5,-5,0),rot=(0,0,-.3))
parts={3:wall,4:vault,5:wall,6:organ}
# Keep the ledges rigid. Tie shafts and the two vault leaves to the same hinge.
before=old[old.index('for j in range(3):\n    y=-2.24'):old.index('for z in [-5.3')]
exec(before)
parts[3]=column
exec(old[old.index('for z in [-5.3'):old.index('# Two mirrored')])
# Articulated windows. Bronze borders pick up the climbing light of the floor.
for s in [-1,1]:
    pane=key('Lancet shutter','strings',(8.8,2,s*4.8),rot=(0,-s*.97,0),parent=organ)
    for i in range(5):
        d=.85*i
        shard=key('Glass shard','fracture',(8.72,3,s*(d+.45)),loc=(1+i*.7,.5+i*.86,-s*d*.41),rot=(s*(i+1)*.52,.46*i,s*.91),parent=pane)
        points=[(8.7,-1,s*(d+.46)),(8.67,1.3,s*(d+.08)),(8.6,6.6-d*.52,s*(d+.06)),(8.68,8.9-d*.73,s*(d+.44)),(8.6,6.6-d*.52,s*(d+.81)),(8.67,1.3,s*(d+.81))]
        for k in range(6):
            emit('Leaded glass',[points[k],points[(k+1)%6],(8.25,4,s*(d+.44))],[(0,1,2)], [0,4,5,1,6,0][k],shard)
        blade('Spire',[(8.17,.4,s*(d+.45)),(8.15,4.5,s*(d+.34)),(8.19,7.3-d*.49,s*(d+.46))],1,shard,.026)
# Stairways branching up from the flying buttresses.
for i in range(12):
    x=6.3+.46*i
    y=-1.52+.47*i
    step=key('Ascent','fracture',(x,y,0),loc=(i*.39,i*.18,1.7*sin(i)),rot=(.55*i,0,i*.058),parent=column)
    parts[9]=step
    beam('Tread',[(x,y,-2.5),(x+.54,y,-2.5)],.15,1.56,0,9)
    beam('Nosing',[(x,y+.12,-2.5),(x+.07,y+.12,-2.5)],.035,1.58,1,9)

asset('door')
parts[7]=pivot('Separation','gate',Z,[(0,Z,Z,U),(.3,(.73,0,0),(0,-.08,0),U),(1,(8.7,0,0),(0,-.61,0),U)])
parts[8]=key('Lintel','gate',Z,(0,6.8,0))
feather=key('Folding crest','brass',(3,5,0),rot=(0,0,-.44),parent=parts[8])
exec(old[old.index('for i in range(6):\n    x=1.65'):old.index('# Separate pivots')])
for i in range(6):
    x=.13+i*.54
    y=2.7+.3*i
    lock=key('Retracting jaw','gate',(x,4,0),loc=(i*.53,.34*i,0),rot=(0,.31,-.23*i),parent=parts[7])
    blade('Mandible',[(x,y,.51),(x+.42,y+.6,.53),(x+.45,-1,.49),(x+.29,-2.52,.41),(x,-.85,.49)],4 if i%2 else 0,lock,.39)
    blade('Fang',[(x+.05,y,.56),(x+.16,y+.14,.56),(x+.13,-1.04,.55)],2,lock,.022)
