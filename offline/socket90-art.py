exec((root/'offline/iris83-forms.py').read_text())
asset('niche')
seat=joint('Fond de scène','rest')
lathe(seat,4,[(.01,-2.62),(4,-2.65),(6.75,-1.7),(14,-2)],64)
lathe(seat,0,[(3.7,-.9),(4.03,.18),(4.23,.38),(4.48,-.17),(5.4,-1.01)],72)
lathe(seat,2,[(4.023,.14),(4.08,.32),(4.128,.33),(4.17,.23)],80)
lathe(seat,1,[(4.24,.23),(4.39,.38),(4.54,.22),(4.62,-.09)],80)
lathe(seat,2,[(4.61,.12),(4.71,.15),(4.84,-.23),(5.38,-.75)],80)
for j in range(24):
    a=j*tau/24
    hinge=joint('Clavette du théâtre','wave'+str(j%3),seat,pol(a,4.4,-.14),d=pol(a,.17,.22))
    def row(r,z,w):
        return [pol(a+i*w,r,z+(.075 if not i else 0)) for i in [-1,0,1]]
    profile('Canal cannelé',hinge,1 if j%3 else 3,[row(4.66,-.16,.093),row(5,-.05,.11),row(5.56,-.56,.105),row(7.7,-1,.128),row(9,-1.5,.129)])
    wire(hinge,2,[pol(a,4.6,-.05),pol(a,5,.06),pol(a,5.56,-.46),pol(a,7.7,-.87),pol(a,9,-1.4)],.055)
    if j%2==0:
        wire(hinge,2,[pol(a+d*.105,4.77+.39*(1-d*d),.24) for d in (-1,-.5,0,.5,1)],.057)
