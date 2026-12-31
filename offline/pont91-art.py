# The existing calibrated forty-eight link mechanism. Keep its indices.
exec((root/'offline/maestro89-art.py').read_text().replace('exec(piers+','full=(piers+'))
full=full.replace('    z=2.16','    z=5.76 if leader else 2.16')
# Enlarge the carved mask and its shutter together about the neck socket.
full=full.replace('key(0),key(.54,x=-.09),key(.8,x=.17),key(.93,x=-.02),key(1)',
    'key(0,s=mask),key(.54,x=-.09,s=mask),key(.8,x=.17,s=mask),key(.93,x=-.02,s=mask),key(1,s=mask)')
# A higher ram clears the silhouette of the leading arm at 125.86 s.
full=full.replace('key(.78,x=-.05,d=(0,.08,0)),key(1,x=.025)',
                  'key(.78,x=-.05,d=(0,.94,0)),key(1,x=.025,d=(0,1.08,0))')
full=full.replace('key(0,y=-.62),key(.5,y=.04),key(1,y=.66)',
                  'key(0,y=.04),key(.5,y=.34),key(1,y=.70)')
mask=(1.34,1.26,1.22)
exec(full.replace('    # Each phalanx','    if leader:beam=lower\n    # Each phalanx'))
# The bearing of the right arm projects forward from the rising shoulder.
# Hold it between two gussets and a fluted pipe cradle. The weight travels
# with the gimballed breastplate while the hand has its own articulated chain.
hubX=-1.92
ram=models['director'][1][9]
for i in (-1,1):
    tube(base,'Cervical • sleeve',[(-4+i*.34,3.35,.9),(-4+i*.34,4.76,.9)],.18,6,9)
    tube(ram,'Cervical • ram',[(-4+i*.34,3.09,.9),(-4+i*.34,4.52,.9)],.117,1,9)
    for j in range(4):box(base,-4+i*.34,4.16+j*.176,1.14,.186,.035,.43,1,'Clamp')

for h,r,m in [(5.39,.276,0),(2,.63,6),(2.12,.52,1),(5.27,.53,6)]:
    disc(base,hubX,3.85,h,r,h-1.23 if r<.3 else .22,m,12)
for i in range(6):
    a=tau*i/6
    x=hubX+.385*cos(a);y=3.85+.385*sin(a)
    tube(base,'Epaulette • tie',[(x,y,1.94),(x,y,5.29)],.071,1 if i%2 else 6,6)
    for z in (2.31,4.96):
        disc(base,x,y,z,.097,.18,0,6)
for z in (2.37,3.58,4.82):arch(base,hubX,3.85,z,.463,0,tau,1,.045,12)
for i in (-1,1):
    tube(base,'Cantilever • fly',[(hubX+i*.22,2.52,1.06),(hubX+i*.22,3.46,4.8)],.095,6,6)
    # Double return cheek around a pin through both sides of the elbow.
    h=5.76+i*.444
    disc(beam,1.58,3.85,h,.48,.125,0,12)
    disc(beam,1.58,3.85,h+.038,.31,.05,1,12)
    for j in range(8):
        a=tau*j/8
        disc(beam,1.58+.395*cos(a),3.85+.395*sin(a),h+.032,.031,.047,6,5)
    # Laminated neck and maintenance hatches seen in profile.
    for j in range(3):
        disc(head,-4+i*.71,5.32,-.05+j*.13,.26,.17,6 if j!=1 else 1,10)
    panel(head,'Reverse plate',[(-4+i*u,v) for u,v in [(0,4.3),(.72,4.7),(.75,5.7),(.29,6.1),(0,6)]],.36,.27,6,.03)
    panel(head,'Fire • iris',[(-4+i*u,v) for u,v in [(.15,5.1),(.72,5.32),(.46,5.1),(.2,5.02)]],1.918,.044,2)
# Access to tendons from below. Cuffs bolt back into the brass ram.
for i in range(5):
    x=2.15+i*.266
    h=3.31+i*.023
    for s in (-1,1):
        tube(beam,'Bent cheek',[(x,3.55,5.76+s*.15),(x,h+.07,5.76+s*.24),(x,h,5.76+s*.16),(x,h,5.76)],.043,6,6)
    box(beam,x,h,5.87,.048,.045,.22,1,'Ferrule')
    box(beam,x,h-.054,5.84,.032,.012,.16,2,'Inspection')
for s in (-1,1):
    tube(beam,'Tie rod',[(1.58,3.56,5.76+s*.12),(2.15,3.31,5.76+s*.12),(3.22,3.4,5.76+s*.12),(4.33,3.74,5.76+s*.12)],.044,1,7)
# Steel lattice frames rooted in the stationary bridge piers.
pier=models['director'][1][0]
for x in (-4,6):
    length=2.28 if x==6 else 4 # leave the eastern louvres clear
    for s in (-1,1):
        u=x+s*1.03
        for z in (-length,length):
            box(pier,u,-7,z+.19,.185,7,.38,0,'Shoulder • fluted legs')
            for j in range(5):
                h=-2.43*j
                tube(pier,'Shoulder • brace',[(u,h,z),(u,h-2.37,0)],.136,6,5)
                box(pier,u,h,max(0,z),.14,.085,length,1,'Tie back')
        for z in (-length+.18,length-.18):
            box(pier,u,-5.7,z+.06,.074,5.7,.12,1,'Rib')
    for j in range(3):
        h=-4.86*j
        box(pier,x,h,length+.22,1.3,.114,2*length+.44,6,'Service tablier')
        box(pier,x,h-.12,length+.22,1.22,.04,2*length+.44,1,'Stringer')
    for i in range(17):
        box(pier,x+.24,-.24-.255*i,length+.29,.2,.018,.08,6,'Stud • rung')
    for s in (-1,1):
        box(pier,x+.24+s*.2,-2.36,length+.28,.032,2.36,.1,1,'Escalier')
# Landings finish on the piers, short of the limit of travel of the wrist.
for j in range(2):
    x=5.57+j*.95
    for z in (1,2.28):
        tube(pier,'Maintenance • access',[(x,.12,z),(x,1.13,z)],.038,1,5)
    box(pier,x,1.16,2.3,.46,.072,1.53,0,'Catwalk')
    box(pier,x,1.51,2.3,.49,.017,.05,1,'Guard')
    for u in (-.43,0,.43):box(pier,x+u,1.33,2.3,.017,.18,.05,6,'Stanchion')
# Two sliding turbine cars resting on fixed rails. Stators, swept fan blades,
# centre blades cut away to reveal the distant mass of the conductor.
asset('lock91')
frame=pivot('Crosshead','rest',Z,[])
for h in (-3.2,12.85):
    box(frame,0,h,.53,22,.29,1.18,0,'Rail')
    box(frame,0,h+.25,.61,22,.045,1.25,1,'Wear plate')
    for side in (-1,1):
        box(frame,side*21,-3,.17,1,16,2.1,0,'Outer common post')
        for k in range(3):
            x=side*(20.07+.81*k)
            box(frame,x,-2.5,.51,.132,15.46,.5,[1,6,1][k],'Mullion')
for side in (-1,1):
    x=side*6.38;y=4.8
    car=pivot('Traverse • shoe','release',(x,y,0),[key(0),key(.4,d=(side*2.7,0,0)),key(1,d=(side*8.15,0,0))],frame)
    for k in (-1,1):
        box(car,x,y+7.26*k,1.07,5.19,.44,2.18,0,'Cast shoe')
        for j in (-1,1):
            u=x+4.25*j
            tube(car,'Spar',[(u,y+6.84*k,0),(x+j*2.34,y+k*3.86,0)],.42,6,7)
            gear(car,u,y+7.21*k,1.26,.55)
    for z in (-.81,.72):
        arch(car,x,y,z,4.61,0,tau,0,.33,32)
        arch(car,x,y,z+.23,4.53,0,tau,1,.126,32)
    axle=pivot('Volute • induction','spin',(x,y,0),[key(i/4,z=side*i*pi/2) for i in range(5)],car)
    for i in range(12):
        def pt(a,r):
            angle=tau*i/12+side*a
            return x+r*cos(angle),y+r*sin(angle)
        panel(axle,'Swept rotor',[pt(a,r) for a,r in [(0,1.15),(.22,2.92),(.21,4.28),(.48,4.28),(.44,3.05),(.19,1.16)]],.16,.33,6 if i%2 else 1)
        tube(axle,'Compressor • rib',[(*pt(a,r),.195) for a,r in [(.05,1.29),(.26,2.97),(.27,4.17)]],.049,7,5)
        tube(car,'Barrel',[(*pt(0,4.58),-.8),(*pt(0,4.58),.8)],.146,6,6)
    disc(axle,x,y,.6,1.35,1.26,3)
    gear(axle,x,y,.71,1.17)
    disc(axle,x,y,1,.42,.3,2)
