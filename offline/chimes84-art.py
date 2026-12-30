# Two mirrored nautilus harps. Hinged nacre tongues, a ribbed sound box,
# and a fan of hammer spines. One set of pivots per register.
exec((root/'offline/iris83-forms.py').read_text())
asset('lyre')
body=joint('Soufflet','breath',d=(-.24,.14,.12),r=(0,-.12,.044))
def shell(a,h=0,z=0):
    return pol(a,3+h,z+.31*sin(3*a))-Vector((3,0,0))
for h,m,w in [(0,1,.21),(.18,5,.048),(-.16,7,.035),(.34,4,.023)]:
    rows=[]
    for i in range(39):
        a=-.64+i*.054
        r=w*(.04+sin(i*pi/38)**.58)
        rows.append([shell(a,h+r*cos(j*tau/6),r*sin(j*tau/6)) for j in range(6)])
    profile('Caisse en spirale',body,m,rows,True)
for i in range(7):
    a=.07+i*.184
    p=shell(a,0,.14)
    j=joint('Langue de nacre','key'+str(i),body,p,r=(.17,-.41,.4),s=(1.34,1.34,1.34))
    for k in range(3):
        length=(1.4-i*.074)*(1-k*.19)
        rows=[]
        for t,b in [(0,.26),(.17,.81),(.44,1),(.8,.44),(1,.012)]:
            v=a+pi+.38-t*.39+k*.21
            q=p+pol(v,length*t,.26*sin(pi*t)+.06*k)
            u=pol(v+pi/2,b*(.117-k*.023))
            z=Vector((0,0,.12*b))
            rows.append([q+u,q+z,q-u,q-z])
        profile('Plectre',j,[3,7,5][k],rows,True)
        wire(j,8 if not k else 4,[row[1] for row in rows],.023)
    wire(j,9,[p,rows[2][1],shell(a+.22,0,.19)],.016,'Corde')
    pin=joint('Épine','beat'+str(i),body,p,r=(-.24,.5,-.35),s=(1.45,1.45,1.45))
    rows=[]
    for t,b in [(0,.7),(.26,1),(.71,.4),(1,.01)]:
        v=a+.54*t
        q=p+pol(v,t*(.68+.21*cos(i*3)),.19*sin(t*pi))
        u=pol(v+pi/2,.14*b)
        z=Vector((0,0,.14*b))
        rows.append([q+u,q+z,q-u,q-z])
    profile('Marteau',pin,2,rows,True)
    wire(pin,5,[row[1] for row in rows],.032)
    for k in [-1,1]:
        wire(body,5,[shell(a+k*.09,.02),p+Vector((0,0,.22)),shell(a,.18)],.052,'Ligature')
for i in range(5):
    a=-.085-i*.091
    j=joint('Anche','low'+str(i),body,shell(a),r=(0,-.32,-.13),s=(1.55,1.55,1.55))
    wire(j,5,[shell(a-.001,-t*(.86-.12*i),.32*sin(pi*t)) for t in (0,.25,.5,.75,1)],.069,'Bourdon')
