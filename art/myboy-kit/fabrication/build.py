"""RIFT My Boy · workshop, Blender 4.3.2. Execute via blender -b -P build.py."""
import bpy,sys,math,random,os
from pathlib import Path
base=Path(__file__).parent.resolve()
sys.path.insert(0,str(base))
from mathutils import Vector as Vec, Quaternion as Quat, Matrix
from model import *
from math import sin,cos,tau,pi,sqrt,exp
from collections import defaultdict
out=base/'out'; out.mkdir(exist_ok=True)
names=['Ohra','Roux','Cendre']
def sat(x):return max(0.,min(1.,x))
def sm(a,b,x):
 q=sat((x-a)/(b-a));return q*q*(3-2*q)
def color(x):
 if type(x)!=int:return np.asarray(x)
 return np.array([((x>>n&255)/255.)**2.2 for n in (16,8,0)])
def mix(a,b,x):return a+(b-a)*x
def B(v):return Vec((v[0]*.1,-v[2]*.1,(v[1]+8.2)*.1))
def trans(v):return Vec((v[0],-v[2],v[1]))
def joint(k,h='head'):return Vec(p[sk['joints'][sk['bones'][k][h]]].mean(0))
def mat(label,metal,rough):
 m=bpy.data.materials.new(label);m.use_nodes=True
 tree=m.node_tree;P=tree.nodes.get('Principled BSDF');P.inputs['Roughness'].default_value=rough;P.inputs['Metallic'].default_value=metal
 col=tree.nodes.new('ShaderNodeVertexColor');col.layer_name='Pigment';col.location=(-420,250);tree.links.new(col.outputs['Color'],P.inputs['Base Color'])
 return m
class Part:
 def __init__(s,name):
  s.name=name;s.verts=[];s.f=[];s.c=[];s.w=[];s.mat=[];s.shapes={}
 def pt(s,xyz,c,w):
  idx=len(s.verts);s.verts.append(tuple(xyz));s.w.append({w:1} if type(w)==str else w);s.c.append(color(c));return idx
 def face(s,f,m=0):s.f.append(f);s.mat.append(m)
 def finish(s):
  mesh=bpy.data.meshes.new(s.name)
  mesh.from_pydata([B(v)for v in s.verts],[],s.f);mesh.update()
  obj=bpy.data.objects.new(s.name,mesh);bpy.context.collection.objects.link(obj)
  for m in materials:mesh.materials.append(m)
  mesh.polygons.foreach_set('use_smooth',[True]*len(s.f));mesh.polygons.foreach_set('material_index',s.mat)
  vc=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
  a=np.ones((len(s.verts),4),np.float32);a[:,:3]=np.clip(s.c,0,1);vc.data.foreach_set('color',a.ravel())
  vs={}
  for n,ws in enumerate(s.w):
   for j,val in ws.items():
    if val<.00001:continue
    if j not in vs:vs[j]=obj.vertex_groups.new(name=j)
    vs[j].add([n],float(val),'REPLACE')
  mod=obj.modifiers.new('Ossature','ARMATURE');mod.object=rig;obj.parent=rig
  if s.shapes:
   obj.shape_key_add(name='Basis')
   for k,v in s.shapes.items():
    key=obj.shape_key_add(name=k)
    for n,val in v.items():key.data[n].co+=trans(val)*.1
  return obj
 def tube(s,path,r,c,w,m=0,N=8,flat=1,axis=(0,0,1),shading=0):
  a=len(s.verts);path=list(map(Vec,path));old=Vec(axis)
  for n,v in enumerate(path):
   tangent=(path[min(len(path)-1,n+1)]-path[max(0,n-1)]).normalized()
   if abs(old.dot(tangent))>.97:old=tangent.orthogonal()
   x=tangent.cross(old).normalized();old=x.cross(tangent).normalized()
   radius=r[n] if isinstance(r,list) else r
   for j in range(N):
    theta=tau*j/N
    rgb=color(c(n,j)if callable(c)else c)
    if shading:rgb=rgb*(1+shading*(.45*cos(theta*2)+.55*sin(theta*3)))
    k=s.pt(v+float(radius)*(x*cos(theta)+old*flat*sin(theta)),rgb,w[n] if isinstance(w,list) else w)
    l=k+1 if j<N-1 else k+1-N
    if n:s.face((k-N,k,l,l-N),m)
 def globe(s,o,r,c,w,m=0,N=12,K=8):
  for k in range(K):
   a=pi*(k/(K-1)-.5)*.999
   for n in range(N):
    b=tau*n/N
    idx=s.pt((o[0]+r[0]*cos(a)*sin(b),o[1]+r[1]*sin(a),o[2]+r[2]*cos(a)*cos(b)),c,w)
    l=idx+1 if n<N-1 else idx+1-N
    if k:s.face((idx-N,l-N,l,idx),m)
 def cut(s,pt,w,h,d,c,b,m=1,N=6):
  x,y,z=pt;a=len(s.verts)
  s.pt((x,y,z+d),c,b);s.pt((x,y,z-d),c,b)
  for j in range(N):
   t=tau*j/N
   s.pt((x+w*sin(t),y+h*cos(t),z),color(c)*(.63+.36*cos(t)),b)
   l=a+2+j;u=a+2+(j+1)%N
   s.face((a,u,l),m);s.face((a+1,l,u),m)
def arc(part,center,rad,high,width,c,b,m=1,n=36):
 x,y,z=center
 part.tube([(x+rad*sin(t),y,z+high*cos(t)) for t in np.linspace(0,tau,n+1)],width,c,b,m,7,axis=(0,1,0))
def bodyrig():
 global rig,weights
 bones=sk['bones']
 keep=[k for k in bones if k.startswith(('spine','neck','upper','lower','pelvis','wrist','clavicle','shoulder','foot','finger','metacarpal'))or k in ['root','head','jaw']]
 def parent(k):
  while k and k not in keep:k=bones[k]['parent']
  return k
 weights=[defaultdict(float)for _ in range(len(p))]
 for b,entries in wt.items():
  name=parent(b)
  if b.startswith(('oris','jaw','temporalis','tongue','special')) and name=='jaw':name='head'
  if not name:name='head'
  for k,v in entries:weights[k][name]+=v
 for k in range(13380):
  if p[k,1]>5.67 and all(z!='head' for z in weights[k]) and 'jaw' in weights[k]:weights[k]['head']+=weights[k].pop('jaw')
  if not weights[k]:weights[k]={'head':1}
  if len(weights[k])>4:
   arr=sorted(weights[k].items(),key=lambda z:-z[1])[:4];weights[k]={b:v/sum(x[1] for x in arr)for b,v in arr}
 data=bpy.data.armatures.new(names[i]+' • ossature');rig=bpy.data.objects.new(names[i],data);bpy.context.collection.objects.link(rig)
 bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 for k in keep:
  b=data.edit_bones.new(k);b.head=B(joint(k));b.tail=B(joint(k,'tail'))
  if b.length<.0001:b.tail=b.head+Vec((0,.01,0))
 for k in keep:
  b=data.edit_bones[k];prev=parent(bones[k]['parent'])
  if prev:b.parent=data.edit_bones[prev]
 for j,path in enumerate(guides):
  prev=data.edit_bones['head']
  for k in range(NB):
   b=data.edit_bones.new(lock(j,k));b.head=B(path[k]);b.tail=B(path[k+1]);b.parent=prev;prev=b
 bpy.ops.object.mode_set(mode='OBJECT')
 for b in rig.pose.bones:b.rotation_mode='QUATERNION'
def surface():
 part=Part(name+' · Peau et scène')
 facegroups=groups['body'];skin=color([0xe5a788,0x985139,0xecc0a5][i])
 lip=color([0x80132e,0x670e20,0x612343][i])
 eye=p[np.unique(groups['helper-l-eye'])].mean(0)
 lipY=[6.096,6.132,6.066][i]
 for k,(x,y,z) in enumerate(p[:13380]):
  a=abs(x);c=skin
  if y>5.47 and z>.72:
   dx=a-eye[0];dy=y-eye[1]
   red=exp(-((a-.42)/.24)**2-((y-eye[1]+.28)/.17)**2)
   c=mix(c,color(0xc03340),red*.32)
   shadow=exp(-(dx/.254)**2-((dy-.064)/.118)**2)
   c=mix(c,color(0x230f26),min(.96,shadow*1.65))
   c=mix(c,color(0x62142c),exp(-((a-.035)/.104)**2-((y-6.355)/.075)**2)*.14)
   if abs(y-lipY)<.18 and a<.35:
    t=((y-lipY-.024*(a/.28)**2)/(.091 if i!=1 else .114))**2+(a/.292)**2
    c=mix(c,lip*(1.14-.35*sat((y-lipY)*22)),sm(1.47,.74,t))
    if z<1.225 and a<.245:c=color(0x300b1d)
   if a<.7 and z>1. and abs(dy)<.12:c=mix(c,color(0x120c19),sm(.065,.044,abs(dy-.014))*sm(.245,.16,abs(dx))*.85)
  if 524<=k<=710 or 7268<=k<=7433:c=color(0x270b1a)
  if y<5.13 and (a<2.1 or y<-2.9):c=color(leather)
  elif y<1.9 and a>3.64:c=color(0x231925)
  elif y<4.2 and a>2.32 and i==2:c=color(0x221f36)
  # Pigment at the follicles underneath the moving strands.
  hairline=7.21-.49*sm(.36,.79,abs(x))-.88*sm(.51,-.39,z)
  if y>hairline-.09:c=mix(c,color([0x211425,0x55201b,0x49405a][i]),sm(hairline-.09,hairline+.025,y))
  part.pt((x,y,z),c,weights[k])
 for f in facegroups:part.face(f)
 # Four independent facial controls, with corresponding eyelash deformation.
 for key,d in [('Sing',delta('mouth-open')*.68),('Round',delta('mouth-pursing')*.40),('Blink',delta('eye-left-closure')+delta('eye-right-closure')),('Fierce',delta('eyebrows-left-down')+delta('eyebrows-right-down'))]:
  part.shapes[key]={k:d[k] for k in np.nonzero(np.linalg.norm(d[:13380],axis=1)>.0001)[0]}
 for side in (-1,1):
  x,y,z=eye;x*=side
  part.globe((x,y,z),(.155,.149,.158),0xffead8,'head',0,24,16)
  part.globe((x,y,z+.145),(.077,.078,.018),0x24101c,'head',0,20,10)
  part.globe((x,y,z+.154),(.061,.062,.015),gem,'head',0,20,10)
  part.globe((x,y,z+.161),(.032,.036,.014),0x170e1c,'head')
  part.globe((x-.017,y+.028,z+.175),(.014,.014,.006),0xfffbde,'head')
  # Fitted drawn brows on the actual forehead.
  face=p[:13380]
  def forehead(a,h):
   idx=np.where((abs(face[:,0]-a)<.085)&(abs(face[:,1]-h)<.055)&(face[:,2]>.73))[0]
   if len(idx):
    dist=(face[idx,0]-a)**2+(face[idx,1]-h)**2
    return np.average(face[idx,2],weights=1/(.0002+dist))+.023
   return 1.24
  line=[]
  for t in np.linspace(0,1,13):
   a=x+side*(-.152+.382*t);h=y+.142+.089*sin(t*2.52)+(.021 if i==1 else 0)
   line.append((a,h,forehead(a,h)))
  part.tube(line,[.008+.032*sin(pi*(.17+.83*t))*(1-.35*t)for t in np.linspace(0,1,13)],0x251221,'head',0,7,.6)
  # Upper liner, outer wing and lashes attached to lid shape keys.
  beg=len(part.verts)
  line=[]
  for t in np.linspace(-1,1.48,17):
   dy=.056*(1-t*t)+.014*t if t<1 else .014+.114*(t-1)
   line.append((x+side*.141*t,y+dy,z+.027+sqrt(max(.001,.153**2-(.141*t)**2-dy**2))-.041*max(0,t-1)))
  part.tube(line,[.003+.013*sin(pi*n/16)**.6 for n in range(17)],0x1b0c1e,'head',0,6)
  for n in range(8,14):
   a,b,c=line[n];part.tube([line[n],(a+.029*side,b+.026,c+.031)],[.008,.0008],0x241222,'head',0,4)
  for k in range(beg,len(part.verts)):
   a,b,c=part.verts[k];part.shapes['Blink'][k]=(0,-.116*sat(1-((a-x)/.153)**2),0)
 # Upper teeth sit just behind the lip seam.
 for k in range(-3,3):
  a=(k+.5)*.046
  part.globe((a,lipY-.013+.19*a*a,[1.315,1.37,1.274][i]-1.56*a*a),(.025,.038,.023),0xf0cdba,'head',0,8,6)
 return part.finish()
def costume():
 q=Part(name+' · Parure')
 black=0x1b1524
 # Sculpted ribbed cuirass. Each row has its own width, front and back.
 rows=[(.36,1.63,1.43,-.93),(.58,1.59,1.42,-.8),(1.2,1.48,1.52,-.55),(1.83,1.32,1.54,-.38),(2.32,1.33,1.6,-.38),(2.83,1.41,1.63,-.44),(3.28,1.52,1.76,-.60),(3.60,1.57,1.79,-.66),(3.95,1.61,1.63,-.745),(4.33,1.7,1.30,-.79),(4.68,1.77,1.03,-.74),(4.86,1.62,.92,-.65),(5.09,1.08,.82,-.51),(5.29,.70,.79,-.37)]
 def shell(y,t,d=0):
  a,b=rows[0],rows[-1]
  for a,b in zip(rows,rows[1:]):
   if y<=b[0]:break
  _,w,f,r=mix(np.array(a),np.array(b),sat((y-a[0])/(b[0]-a[0])))
  return ((w+d)*sin(t),y,(f+r)*.5+((f-r)*.5+d)*cos(t))
 def spine(y):
  bones=['root','spine05','spine04','spine03','spine02','spine01']
  a=np.array([0,.6,1.35,2.38,3.54,4.2])
  n=min(4,max(0,int(np.searchsorted(a,y))-1))
  b=sm(a[n],a[n+1],y)
  return {bones[n]:1-b,bones[n+1]:b}
 def trim(v,w,c,m=1,d=.04):
  q.tube([shell(y,t,d)for y,t in v],w,c,[spine(y)for y,t in v],m,6,axis=(0,1,0))
 for n,(y,*_) in enumerate(rows):
  for j in range(48):
   a=tau*j/48;t=abs((a+pi)%tau-pi)
   c=leather if t<.69 else panel
   if i==1 and t<.43:c=panel
   k=q.pt(shell(y,a),color(c)*(.87+.25*cos(8*t)),spine(y))
   z=k+1 if j<47 else k-47
   if n:q.face((k-48,z-48,z,k),2)
 for y in [.51,1.21,1.45,2.95]:
  trim([(y+(.10 if y<2 else .48)*abs(sin(t)),t) for t in np.linspace(0,tau,49)],.029 if y>1 else .043,metal)
 for side in (-1,1):
  # Curved metal seams and layered fan of ribs.
  for n in range(3+i):
   trim([(1.47+.36*n+u*(1.55+.02*i),side*(.064+.71*u+.16*u*u))for u in np.linspace(0,1,14)],.026 if n else .049,metal)
  for n in range(2):
   trim([(1.36+3.46*u,side*(.87+.28*n-.25*sin(pi*u)))for u in np.linspace(0,1,24)],.039 if not n else .017,metal)
  for j in range(3):
   path=[(3.13+j*.245+t*(1.42-.058*j)+.18*sin(pi*t),side*(.025+t*(1.42-.16*j))) for t in np.linspace(0,1,27)]
   trim(path,[.015+(.037+j*.016)*sin(t*pi)**.65 for t in np.linspace(0,1,27)],metal)
  trim([(4.24+.77*t-.22*sin(pi*t),side*(.03+.70*t))for t in np.linspace(0,1,19)],.037,metal)
  for n in range(7):
   y=1.6+n*.18
   q.globe(shell(y,side*.12,.07),(.037,.037,.036),metal,spine(y),1,7,5)
   trim([(y,side*.12),(y+.17,-side*.12)],.019,panel,2,.08)
  # A split coat with long asymmetric tails and an edge of forged metal.
  for n in range(4):
   length=[2.6,1.8,3.38][i]+.61*n
   for k in range(12):
    u=k/11
    for j in range(6):
     t=.86+.535*n+.55*j/5+.14*u
     y=.97-u*length+.51*u*abs(j/5-.48)
     x=(1.74+.61*u+.09*cos(j*pi*.8))*sin(t)
     z=(1.31+1.12*u)*cos(t)-.64*u+.15
     v=q.pt((side*x,y,z),metal if j==0 else (panel if n%2 else leather),'root')
     if k and j:q.face((v-7,v-6,v,v-1),2)
  suf='.L' if side>0 else '.R'
  clav='shoulder01'+suf
  center=joint('upperarm01'+suf)
  # Pauldrons with diminishing overlapping scales.
  for tier in range([2,3,2][i]):
   o=center+Vec((side*(.13+.156*tier),.25-.15*tier,.015))
   a=[.75,.84,.72][i]-.068*tier
   for n in range(6):
    th=.02+n*.294
    for j in range(24):
     t=j*tau/24
     k=q.pt(o+Vec((side*a*cos(t)*sin(th),a*.67*cos(th)+side*.07*sin(t),a*.92*sin(t)*sin(th))),metal if n==5 else (panel if tier%2 else leather),clav)
     l=k+1 if j<23 else k-23
     if n:q.face((k-24,k,l,l-24),1 if n==5 else 2)
  # Different silhouettes. Ohra wears obsidian spines, Roux a sunburst,
  # Cendre a fan of narrow silver blades.
  count=[4,6,5][i]
  for n in range(count):
   a=n/(count-1)
   o=center+Vec((side*(.16+.42*a),.57-.19*a,.33-.73*a))
   d=Vec((side*(.38+.93*a),[.78,.53,1.16][i]*(1.1-.48*a),-.56*a))
   if i==1:d.y+=.49*sin(a*pi)
   q.tube([o,o+d*.22,o+d*.6,o+d],[.145,.128,.081,.005],lambda a,b:color(metal if b==1 or i==2 else panel)*(.69+.26*cos(b*2)),clav,1,5,.65)
  for n in range(6):
   t=n*pi/6
   q.globe(center+Vec((side*(.14+.59*cos(t)),.38+.26*sin(t),.67)),(.048,.048,.048),metal,clav,1,7,5)
  if i==2:
   for j in range(3):
    o=Vec((side*(.83+j*.21),4.4+j*.022,-.64-j*.14))
    v=Vec((side*(.51+.21*j),1.85-.24*j,-.34))
    q.tube([o,o+v*.45,o+v*.89,o+v],[.19,.23,.069,.004],metal if j!=1 else panel,'spine01',1,5,.5)
  if i==1:
   for n in range(3):
    rim=[(side*(.61+1.26*t),5.14-.36*t-(.4+.28*n)*sin(t*pi),.73+.44*sin(pi*t))for t in np.linspace(0,1,21)]
    q.tube(rim,.029,metal,'spine01',1,6)
    for dot in rim[2:-2:2]:q.globe(dot,(.048,.065,.048),gem,'spine01',1,7,5)
  # Joint-aware bracers and upper arm bands.
  for start,stop,r,r2,steps in [('upperarm01','lowerarm01',.565,.437,[.36,.41]),('lowerarm01','wrist',.48,.285,[.19,.25,.35,.74,.85,.925])]:
   u=joint(start+suf);v=joint(stop+suf);direction=(v-u).normalized()
   for n,t in enumerate(steps):
    radius=mix(r,r2,t)+.028
    o=u.lerp(v,t)
    q.tube([o+direction*x for x in (-.078,-.059,.045,.066)],[radius-.04,radius,radius,radius-.04],metal if n%3==0 else leather,(start if t<.5 else start.replace('01','02'))+suf,1 if n%3==0 else 2,16)
  # Knee-high armored boots with greaves.
  calf=joint('lowerleg01'+suf);foot=joint('foot'+suf)
  for n,t in enumerate([.033,.088,.43,.75,.9]):
   o=calf.lerp(foot,t)
   arc(q,o,[.553,.56,.502,.394,.337][n],[.62,.61,.6,.48,.405][n],.046 if n!=1 else .082,metal if n in [0,2,4] else panel,('lowerleg01' if t<.6 else 'lowerleg02')+suf,n%2+1,19)
  q.cut(calf+Vec((0,-.31,.51)),.386,.85,.117,metal,'lowerleg01'+suf)
  q.cut(calf+Vec((0,-.31,.62)),.239,.62,.103,panel,'lowerleg01'+suf)
  # Reinforced sole, full toe cap and vamp.
  for n,(h,w,d,off) in enumerate([(-8.27,.527,1.193,.679),(-8.18,.54,1.21,.679),(-8.137,.542,1.22,.679),(-7.921,.531,1.19,.67),(-7.81,.50,1.096,.64),(-7.69,.45,.82,.39),(-7.57,.428,.62,.18),(-7.22,.424,.523,.056)]):
   for j in range(24):
    t=j*tau/24
    k=q.pt((foot.x+.068*side+w*sin(t),h,foot.z+off+d*cos(t)),metal if n==2 else leather,'foot'+suf)
    l=k+1 if j<23 else k-23
    if n:q.face((k-24,l-24,l,k),1 if n==2 else 2)
  for n in range(3):
   q.tube([(foot.x+.066*side+.43*sin(t),-7.75+.135*n+.065*cos(t),foot.z+.41-.16*n+.83*cos(t)) for t in np.linspace(-1.3,1.3,14)],.031,metal,'foot'+suf,1,6)
  for k in range(5):
   a=(k+.5)/5
   q.globe(shell(.8+.34*a,side*(.33+1.17*a),.06),(.075,.075,.075),metal,spine(.8+.34*a),1,8,6)
  # Ear chains and crescents.
  o=Vec((.74*side,6.37,.405))
  q.tube([o,o+Vec((.08*side,-.12,.025)),o+Vec((.095*side,-.59,.05))],.018,metal,'head',1,5)
  q.cut(o+Vec((.095*side,-.53,.1)),.085,.225,.058,gem,'head',0)
 for y in (5.255,5.34,5.437):
  arc(q,(0,y,.19),.626,.619,.049,metal if y!=5.34 else leather,'neck01')
 for a in range(3):
  y=[.98,3.88,5.27][a];w=[.312,.26,.116][a];z=[1.49,1.789,.843][a];b=spine(y)if a!=2 else 'neck01'
  q.cut((0,y,z),w,.36 if not a else w*1.72,.092,metal,b)
  q.cut((0,y,z+.095),w*.67,w*1.13,.089,gem,b,0)
 # Brow chains and three distinct hair ornaments.
 for s in (-1,1):
  for n in range(2 if i!=1 else 1):
   path=[]
   for t in np.linspace(0,1,22):
    a=1.2*t
    path.append((s*.745*sin(a),7.045+.31*t+.068*n+.067*sin(pi*t),.423+.99*cos(a)))
   q.tube(path,.016+n*.006,metal,'head',1,6)
  for j in range([2,4,3][i]):
   a=.83+j*.16
   o=Vec((s*.799*sin(a),7.11+.095*j,.49+1.03*cos(a)))
   d=Vec((s*(.12+.128*j),[.43,.59,.65][i]-.059*j,-.06*j))
   q.tube([o,o+d*.36,o+d],[.057,.092,.002],metal,'head',1,5,.77)
 q.cut((0,7.085,1.45),.098,.177,.045,metal,'head')
 q.cut((0,7.071,1.506),.055,.099,.034,gem,'head',0)
 return q.finish()
NB=8
def lock(j,k):return 'Hair.%02d.%02d'%(j,k)
def roots():
 global guides,arcs
 arcs=[s*a for s in (-1,1)for a in [.985,1.249,1.508,1.79,2.095,2.396,2.685,2.991]]
 guides=[]
 for j,a in enumerate(arcs):
  sign=1 if a>0 else -1
  length=[4.81,4.35,5.25][i]*(.95+.063*sin(j*4.3)+.043*abs(a))
  # A single spline grows from the parting, rounds the temple and reaches the waist.
  path=[]
  for u in [0,.5,1.]:
   az=a
   end=1.365+.08*cos(a)
   start=.95-1.67*(j%8)/7
   v=Vec((sign*.025,cos(start),sin(start)))
   w=Vec((sin(az)*sin(end),cos(end),cos(az)*sin(end)))
   vec=v.lerp(w,u).normalized()
   path.append(Vec((vec.x*.924,6.795+vec.y*1.164,.415+vec.z*1.134)))
  for t in [.118,.268,.442,.628,.82,1.]:
   spread=sm(-.055,.56,t)
   ang=a+sign*.37*spread*exp(-((abs(a)-1.77)/.42)**2)
   front=sm(1.63,1.12,abs(a))
   x=(.94+spread*(.59+.12*i)+.18*t)*sin(ang)
   z=.41+(1.126+.45*spread)*cos(ang)+spread*(front*1.04-.38*(1-front))
   if i==1:x*=1+.22*t
   path.append(Vec((x,7.02-length*t,z)))
  guides.append(path)
def hair(lite=False):
 q=Part(name+' · Crinière');rng=random.Random(137+i);rand=rng.random
 dark=color([0x160f20,0x441323,0x27223e][i]);mid=color([0x45223c,0xa53018,0x9993ad][i]);hi=color([0xb63647,0xff9832,0xf3ebff][i])
 for j,(a,path) in enumerate(zip(arcs,guides)):
  tang=[(path[min(k+1,NB)]-path[max(0,k-1)])*(1 if k in (0,NB) else .5) for k in range(NB+1)]
  for l in range(7 if lite else 13):
   phase=tau*rand();phase2=rand()*tau
   length=6.54+1.51*rand()
   rad=(.148 if lite else .105)*(1 if l<4 else .18+.65*rand())
   amp=[.124,.186,.060][i]*(.63+.59*rand())
   offset=(rand()-.5)*.49
   freq=[9.4,23.5,6.45][i]*(.76+.41*rand())
   start=(rand()-.5)*.19
   nsteps=(26 if lite else 38)+(6 if i==1 else 0)
   level=rand()
   tip=mix(mid,hi,(.08+.91*rand())*(.44 if i==0 and l<6 else 1))
   points=[];sizes=[];ws=[];paints=[]
   inner=l in (1,3,6,9,12)
   top=(1.34+.87*rand()) if inner else 0.
   for n,u in enumerate(np.linspace(top,length,nsteps)):
    k=min(NB-1,int(u));h=u-k
    guide=path[k]*(1-h*h*(3-2*h))+path[k+1]*(h*h*(3-2*h))+tang[k]*(h*(1-h)**2)+tang[k+1]*(h*h*(h-1))
    t=(u-2)/6
    curve=t*freq+phase
    hairline=sm(.18,2.80,u)
    layer=sm(0,.85,t)
    curl=amp*(.325+.8*hairline)
    along=offset+curl*sin(curve)+(.142+.162*layer)*sin(phase2+3*t)*hairline
    outward=start+curl*cos(curve)+.15*layer*sin(phase+5*t)
    # Comb the front locks away from the face. The scalp has no rigid hair mesh.
    outer=(guide-Vec((0,6.795,.415))).normalized().lerp(Vec((sin(a),0,cos(a))),sm(1.15,2.3,u)).normalized()
    sideways=Vec((0,0,-1 if a>0 else 1)).lerp(Vec((cos(a),0,-sin(a))),sm(.48,2.3,u))
    point=guide+sideways*along*(.66+.34*hairline)+outer*(outward*(.42+.58*hairline)-.104*(1-sm(0,.8,u)))
    if not inner:
     point.y+=.096*sin(phase2+u*1.6)*sm(0,.92,u)*(1-sm(1.7,3.8,u))
    if inner:
     # Secondary follicles begin on the temples or nape, under the long locks.
     inner_base=Vec((.77*sin(a),6.79+.2*(2-top)-.36*(l==3),.4+.98*cos(a)))
     inner_base+=sideways*(offset*.66)
     point=inner_base.lerp(point,sm(top-.12,top+1.34,u))
    points.append(point)
    sizes.append(rad*(.64+.44*sm(0,.79,u))*(.92+.08*sin(curve))*max(.025,1-(max(0,u-2)/(length-2))**2.25))
    # Cubic skinning around segment centres. Only the follicle is fixed.
    d=defaultdict(float);v=sm(top,top+(1.86 if inner else .95),u)
    if v<1:d['head']=1-v
    x=u-.5;k=int(math.floor(x));h=x-k
    for b,f in [(k-1,(1-h)**3/6),(k,(4-6*h*h+3*h**3)/6),(k+1,(1+3*h+3*h*h-3*h**3)/6),(k+2,h**3/6)]:
     d[lock(j,min(NB-1,max(0,b)))]+=v*f
    top4=sorted(d.items(),key=lambda x:-x[1])[:4]
    ws.append({b:f/sum(v for _,v in top4) for b,f in top4})
    rgb=mix(dark,mid,min(1,.152+.28*level+sm(-.18,.64,t)*.63))
    paints.append(mix(rgb,tip,sm(.32,1,t))*(.62+level*.81))
   q.tube(points,sizes,lambda n,k:paints[n]*(1.24 if k==1 else .8),ws,3,4 if lite or l>5 else 5,.71,(0,1,0),.52)
 return q.finish()
def init(idx,lite=False):
 global i,name,p,weights,materials,metal,panel,leather,gem,rig,mesh
 bpy.ops.wm.read_factory_settings(use_empty=True)
 i=idx;name=names[i];p=setup(i)
 metal=[0xf1ad58,0xffbc62,0xb6d8ff][i];panel=[0x752239,0x91331d,0x44496e][i];leather=[0x201624,0x291822,0x171729][i];gem=[0xff3246,0xff9827,0x4fe3ff][i]
 materials=[mat('Velours',.02,.53),mat('Orfèvrerie',.66,.25),mat('Cuir',.27,.39),mat('Soie',.12,.39)]
 roots();bodyrig();mesh=surface();costume();hair(lite)
def deliver(tag,save=True):
 if save:
  bpy.context.preferences.filepaths.save_version=0
  bpy.ops.wm.save_as_mainfile(filepath=str(out/(tag+'.blend')),compress=True)
 bpy.ops.export_scene.gltf(filepath=str(out/(tag+'.glb')),export_format='GLB',export_animations=True,export_animation_mode='ACTIVE_ACTIONS',export_yup=True,export_texcoords=False,export_all_influences=False,export_optimize_animation_size=True,export_frame_range=True)
if __name__=='__main__':
 for idx in range(3):
  init(idx)
  deliver(names[idx])
