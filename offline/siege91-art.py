"""Orphéon • Street organs. Preserve the controls & lever pivots, replace balconies."""
library=(root/'offline/orch89-art.py').read_text()
exec(library[:library.index('def hall')])
def rootPart(name):
    asset(name)
    return pivot('Fondation','rest',Z,[])
def hall(name):
    g=rootPart(name)
    # Separate bearing blocks, inspection void right through the building
    w={'horn':1.32,'bass':2.13,'keyboard':2.76,'agile':.58,'lyre':2.08,'harp':2.15}[name]
    for s in (-1,1):
        x=w*s
        stack('Aiguille',x,-.45,[(-19,.69,1.29,.21),(-5,.48,1,.21),(-3.41,.33,.71,.12),(-2.61,.39,.87,.12)],0,g)
        for y in (-7.15,-3.65,-2.79):
            prism('Palier',x,y,-.4,.94,.21,1.96,1,g)
        prism('Fente',x,-6.27,.57,.093,5, .15,2,g)
        rod(g,(x,-5.45,.28),(0,-3.04,.28),.125,6)
        rod(g,(x,-4.1,-.77),(0,-2.8,-.77),.103,1)
        if name=='horn':
            for j in range(3):
                tube('Vent',[(x+s*.21*j,-9,.62),(x+s*.21*j,-4,.62),(x+s*(j*.21+.21),-3,.8),(x+s*(.34+.21*j),-.59,.53)],.09,1 if j!=1 else 6,g,8)
        if name=='agile':
            for a in (-1,1):
                rod(g,(x,-4,-.14),(s*1.35,-1.98,1.22+a*.37),.14,1)
        if name=='keyboard':
            for k in range(9):
                prism('Corniche',x,-4.24-.48*k,-.24,1.03,.095,2.1,6,g)
    if name!='agile':
        prism('Collecteur',0,-2.775,-.38,2*w,.34,1.39,0,g)
        prism('Embase',0,-2.645,.3,2*w,.077,.15,1,g)
    return g
exec(library[library.index('def percussion'):].replace('percussion(True)',''))
g=rootPart('rail')
for s in (-1,1):
    for x,y,w,h,m in [(.91,-1.57,.16,.4,0),(.91,-1.34,.235,.08,6),(.79,-1.36,.026,.054,2),(.32,-1.43,.245,.09,0),(.92,-1.79,.21,.08,1)]:
        prism('Longrine',s*x,y,0,w,h,12,m,g)
    for k in range(3):
        z=-4+4*k
        prism('Pose',s*.91,-1.29,z,.067,.028,.76,1,g)
        rod(g,(s*.91,-1.63,z-2),(s*.32,-1.48,z),.055,6,5)
        rod(g,(s*.32,-1.48,z),(s*.91,-1.63,z+2),.055,6,5)
for k in range(6):prism('Traverse',0,-1.56,2*k-5,1.85,.13,.14,0,g)
def bridge(name):
    g=rootPart(name)
    for s in (-1,1):
        x=(12 if name=='fan' and s==1 else 6)*s
        stack('Pylône',x,0,[(-26,1.3,1.6,.41),(-2.7,.67,1.2,.23),(6,.51,.73,.19),(8,.18,.52,.11)],0,g)
        for y in (-4.2,-2.42,5.1,7.56):
            prism('Selle',x,y,0,1.53,.22,2.44,1,g)
        rod(g,(x,-5,0),(s,-1.8,0),.24,6)
        rod(g,(x,6.8,0),(0,7.8,0),.32,1)
        for k in range(4):
            # two half-strands, bow at the centre, fixed at both ends
            a=(x,5.85+.52*k,.24)
            b=(s*((9 if name=='fan' and s==1 else 2.15)+.46*k),-2.1,4.7+k*1.92)
            c=tuple((u+v)*.5 for u,v in zip(a,b))
            rod(g,b,(s,-1.76,b[2]),.11,1)
            rod(g,b,(x,-2.5,0),.13,0)
            disc(g,*b,.23,1)
            for j,pt in enumerate((a,b)):
                arm=axis('Toron','string'+str(k+(4 if s==1 else 0)),pt,turn=(0,0,(1 if j else -1)*.067*s))
                rod(arm,pt,c,.074,7,6)
                rod(arm,pt,(c[0]+s*.077,c[1],c[2]),.039,1,6)
bridge('fan')
bridge('stays')
g=rootPart('relais')
for s in (-1,1):
    x=s*1.46
    rod(g,(x,-16,0),(x,2.4,0),.23,0)
    for y in (-3,-2.4,2.37):disc(g,x,y,0,.32,1)
for k in range(8):
    y=-2+k*.55
    j=axis('Volet','blade'+str(k),(0,y,0),turn=(-1.31,0,0))
    prism('Lame',0,y,0,2.85,.478,.104,6,j)
    prism('Tranche',0,y+.23,0,2.85,.067,.132,1,j)
    prism('Évent',0,y-.06,-.061,2.63,.19,.021,2,j)
    for s in (-1,1):disc(g,s*1.46,y,.19,.112,1)
# Upper transmission of the string foundry. Threaded hawsers meet at the
# central copper coupling. Opposite half-turns keep the span under tension.
g=rootPart('treuil')
for s in (-1,1):
    x=6.9*s
    stack('Cheminée',x,0,[(-18,1.3,1.32,.32),(-1,.83,1.22,.31),(4,.58,1.1,.22),(11,.28,.96,.2)],0,g)
    for k in range(13):
        y=-1+k*.52
        rod(g,(x-.26,y,1.27),(x+.26,y,1.27),.036,6)
    for u in (-.26,.26):rod(g,(x+u,-1.16,1.27),(x+u,5.75,1.27),.054,1)
    for y in (-2.26,1.06,5.5):
        prism('Visite',x,y,0,2.4,.15,4,6,g)
        prism('Garde',x,y+.41,1.92,2.4,.062,.1,1,g)
        for i in (-1,0,1):prism('Pied',x+i,y+.2,1.92,.1,.4,.1,1,g)
    rod(g,(x,-3.9,0),(s,-1.74,0),.35,6)
    axle=axis('Réaction','string1',(x,3.54,0),turn=(0,0,.47*s))
    disc(axle,x,3.54,0,1.22,1)
    disc(axle,x,3.54,.41,.81,3)
    for j in range(8):
        a=tau*j/8
        rod(axle,(x,3.54,.84),(x+.92*cos(a),3.54+.92*sin(a),.84),.094,6)
    for k in range(3):
        y=2.75+k*.44
        h=axis('Faisceau haut','string1' if k==0 else 'string'+str(k+2),(x,y,0),turn=(0,0,.074*s))
        for a in range(3):
            tube('Toron',[(x*(1-u/8),y+.043*cos(a*tau/3+u*2),.043*sin(a*tau/3+u*2)) for u in range(9)],.041,1 if a else 7,h,5)
        if s==1:prism('Raccord',0,y,0,.31,.18,.18,1,h)
