# All axes described in local Y-up space, Z towards the player.
def joint(name,ctrl,parent=None,org=Z,d=Z,r=Z,s=U,start=Z):
    j=pivot(name,ctrl,org,[(0,Z,start,U),(1,d,r,s)],parent)
    a=j.animation_data.action
    a.name=ctrl+' · '+j.name
    for curve in a.fcurves:
        for pt in curve.keyframe_points:pt.interpolation='LINEAR'
    return j
def pol(a,r,z=0):
    return Vector((r*cos(a),r*sin(a),z))
def profile(name,j,m,rows,loop=False):
    n=len(rows[0])
    faces=[(a*n+b,a*n+(b+1)%n,(a+1)*n+(b+1)%n,(a+1)*n+b)
           for a in range(len(rows)-1) for b in range(n if loop else n-1)]
    mesh(name,[p for row in rows for p in row],faces,m,j)
def lathe(j,m,rings,n=28):
    profile('Gorge',j,m,[[pol(i*tau/n,r,z) for i in range(n)] for r,z in rings],True)
def wire(j,m,pts,w,name='Bolt • filet'):
    rows=[]
    for i,p in enumerate(pts):
        axis=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
        u=axis.cross(Vector((0,0,1))).normalized()
        if u.length<.05:u=axis.orthogonal().normalized()
        v=axis.cross(u)
        rows.append([p+w*(cos(k*tau/3)*u+sin(k*tau/3)*v) for k in range(3)])
    profile(name,j,m,rows,True)
def leaf(j,m,a,r,z,R,Z,w,curve=.25,bend=.24,name='Lame'):
    row=[]
    for t,b in [(0,.04),(.24,.74),(.6,1),(.85,.65),(1,.01)]:
        h=a+t*curve
        p=pol(h,r+t*(R-r),z+t*(Z-z)+bend*sin(t*pi))
        v=pol(h+pi/2,w*b)
        d=Vector((0,0,.4*w*b))
        row.append([p+v,p+d,p-v,p-d])
    profile(name,j,m,row,True)
    wire(j,5,[s[1] for s in row],w*.061)
    return row
def eye():
    x=joint('Regard horizontal','gazeX',r=(0,.39,0),start=(0,-.39,0))
    return joint('Regard vertical','gazeY',x,r=(-.24,0,0),start=(.24,0,0))
