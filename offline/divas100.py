"""Blender -b -t 3 -P offline/divas100.py — Caldeira. All coordinates in Y-up game rest space."""
import bpy,math,random,json,struct,os,runpy
from math import sin,cos,pi,sqrt,exp,tau
from mathutils import Vector
from pathlib import Path
base=Path(__file__).resolve().parents[1]
destination=Path(os.environ.get("RIFT_DIVAS_OUTPUT",str(base)))
(destination/'tracks'/'myboy').mkdir(parents=True,exist_ok=True)
(destination/'art').mkdir(parents=True,exist_ok=True)
def B(p):return (p[0],-p[2],p[1])
def sat(n):return max(0,min(n,1))
def mix(a,b,x):return a+(b-a)*x
def g(x):return exp(-x*x)
def line(p,i):
 i=max(0,min(i,len(p)-1.00001)); j=int(i);u=i-j
 return Vector(p[j]).lerp(Vector(p[j+1]),u)
def surf(n,m,fn,color,weight,wrap=True):
 start=len(V)
 for i in range(m):
  for j in range(n):
   u=i/(m-1);v=j/(n if wrap else n-1);pt=fn(u,v)
   V.append(pt);C.append(color(u,v) if callable(color) else color)
   w=weight(u,v,pt) if callable(weight) else weight
   if isinstance(w,str):w=(w,w,0)
   W.append((names.index(w[0]),names.index(w[1]),sat(w[2])))
   if i and (wrap or j<n-1):
    a=start+n*i+j;b=start+n*i+(j+1)%n
    F.extend([(a-n,b-n,b),(a-n,b,a)])
def orb(o,r,c,b,n=12,m=7):
 def fn(u,v):
  a=pi*(u-.5)*.995;t=tau*v
  return (o[0]+r[0]*cos(a)*sin(t),o[1]+r[1]*sin(a),o[2]+r[2]*cos(a)*cos(t))
 surf(n,m,fn,c,b)
def tube(p,r,c,b,n=6,squish=1):
 pts=list(map(Vector,p));tangent=None;verts=[]
 for i,pt in enumerate(pts):
  d=(pts[min(i+1,len(p)-1)]-pts[max(i-1,0)]).normalized()
  t=(tangent if tangent is not None else Vector((0,0,1)))
  if abs(t.dot(d))>.98:t=Vector((1,0,0))
  h=d.cross(t).normalized();tangent=h.cross(d)
  radius=r[i] if isinstance(r,list) else r
  verts.extend(pt+radius*(h*sin(j*tau/n)+tangent*cos(j*tau/n)*squish) for j in range(n))
 surf(n,len(p),lambda u,v:verts[round(u*(len(p)-1))*n+round(v*n)],c,b)
def hull(rows,c,b,n=24):
 def pt(u,v):
  y,w,d,z=line4(rows,u);a=tau*v
  return (w*sin(a),y,z+d*cos(a))
 surf(n,len(rows),pt,c,b)
def line4(rows,u):return rows[round((len(rows)-1)*u)]
def blend(a,b,y,w=1):
 return lambda u,v,p:(a,b,(p[1]-y)/w)
def color(hex):
 return tuple(((hex>>k)&255) for k in (16,8,0))
def bone(name,parent,p):
 names.append(name);bones.append([name,names.index(parent) if parent else -1,*p])
def body():
 bone('root',None,(0,0,0));bone('pelvis','root',(0,.85,0))
 bone('spine','pelvis',(0,2.1,0));bone('sternum','spine',(0,4.35,0));bone('neck','sternum',(0,5.95,0));bone('head','neck',(0,7.44,-.15));bone('jaw','head',(0,7.99,.23));bone('gaze','head',(0,8.48,1))
 for s in [-1,1]:
  bone('clav'+str(s),'sternum',(s*.55,5.73,0))
  bone('scapula'+str(s),'clav'+str(s),(s*1.63,5.27,-.55))
 for j in range(12):
  a=pi if not j else (-1 if j%2 else 1)*(.78+(j//2)*.415)
  for k in range(5):bone('veil%d%d'%(j,k),'head' if k==0 else 'veil%d%d'%(j,k-1),(1.43*sin(a),8.35-1.38*k,1.58*cos(a)-.17))
 def w(u,v,p):
  x,y,z=p
  if y<3.7:return ('pelvis','spine',(y-1.6)/1.9)
  if y<5.4 and abs(x)<1.6:return ('spine','sternum',(y-3.7)/1.7)
  return ('sternum','clav'+str(1 if x>0 else -1),(abs(x)-1.4)/1.12)
 leather=[0x302235,0x52242a,0x38435c][who];coal=0x211c2c
 # Curved high-waist corsets. Profiles are closed at the foot of the cliff.
 n=14 if lite else 26
 def bodice(u,v):
  y,wid,deep,z=line4(rows,u);a=tau*v
  ribs=.17*g((abs(sin(a))-.44)/.28)*g((y-4.62)/.54)
  return (wid*sin(a),y,z+cos(a)*(deep+ribs))
 rows=[(-1.6,2.37,1.5,-.4),(.2,2.33,1.4,-.23),(1.7,1.84,1.08,-.09),(2.6,1.56,1.03,0),(3.8,1.87,1.21,.12),(4.44,2.16,1.37,.15),(4.82,2.12,1.28,.13),(5.19,2.11,1.11,.1),(5.52,2.19,1,0),(5.83,1.81,.9,0),(6,1.19,.74,0)]
 surf(n,len(rows),bodice,leather,w)
 hull([(5.17,1.22,.84,.16),(5.74,1.81,1.01,0),(6,1.25,.84,-.03),(6.25,.91,.72,-.09),(6.65,.68,.61,-.12),(7.13,.64,.65,-.16),(7.7,.74,.72,-.19),(8.2,.9,.9,-.15)],skin,lambda u,v,p:('sternum','neck',(p[1]-5.8)/.85) if p[1]<6.7 else ('neck','head',(p[1]-6.7)/1),n)
 hull([(6.23,.99,.81,-.085),(6.31,.95,.805,-.085),(6.38,.898,.77,-.085)],metal,'neck',n)
 hull([(2.19,1.75,1.15,-.04),(2.42,1.71,1.15,-.03),(2.49,1.68,1.11,-.03)],metal,w,n)
 for s in (-1,1):
  cl='clav'+str(s);scap='scapula'+str(s)
  orb((s*1.52,5.38,-.55),(.78,.68,.53),leather,scap,7 if lite else 11,5)
  tube([(s*.50,5.97,.78),(s*1.04,5.9,.8),(s*1.56,5.85,.61),(s*1.97,5.71,.31)],[.016,.052,.045,.02],skin,w)
  # Distinct collars, inlays and edging at the attachment of the sleeve.
  tube([(s*.76,5.96,.14),(s*1.43,5.86,.13),(s*2.08,5.61,.14)],[.38,.42,.53],skin,w,7)
  if who==0:
   for j in range(3):
    tube([(s*.13,5.21,1.31),(s*(.33+.21*j),5.46,1.15),(s*(.55+.21*j),5.64,1.03)],[.012,.045,.009],metal,'sternum',4)
  if who==1:
   tube([(1.68*s,5.97,.46),(1.92*s,5.59,.78),(1.79*s,5.07,1.09),(1.53*s,4.73,1.22),(1.26*s,4.26,1.24)],[.17,.23,.19,.12,.02],0x8e4523,w,5)
  if who==2:
   for j in range(3):
    x=.28+j*.21
    tube([(s*x,4.89,1.58),(s*x,4.24,1.69),(s*x*.81,3.54,1.32),(s*x*.76,3.16-.24*j,1.23)],[.026,.061,.041,.002],0xb0cbdf,w,5)
  # Distinct insignia and tailoring seams.
  path=[(.04*s,4.72,1.62),(.56*s,4.98,1.57),(1.14*s,5.27,1.14),(s*1.7,5.7,.64),(s*2.08,5.81,.16)]
  tube(path,[.07,.089,.092,.11,.08],metal,w,5)
  for j in range(2 if lite else 4):
   k=.26*j
   path=[(s*(.14+k),2.45,1.13-.12*k),(s*(.28+k),3.72,1.38-.2*k),(s*(.55+k),4.54,1.69-.35*k),(s*(1.16+k*.53),5.24,1.11-.27*k),(s*(1.65+k*.4),5.66,.68-.3*k)]
   tube(path,[.029,.043,.039,.037,.08],metal if j==0 else 0x695565,w,4)
  tube([(s*1.78,5.7,-.94),(s*.9,4.81,-1.23),(s*.48,3.98,-1.11),(0,3.51,-1.1)],[.09,.06,.04,.01],metal,w,4)
  arm(s,cl,leather,coal)
  # A sloping volcanic pedestal carried into a split skirt of basalt.
  for j in range(3 if lite else 5):
   a=(j+.24)*pi/(3 if lite else 5)
   x,z=s*2.02*sin(a),1.35*cos(a)
   tube([(x*1.6,-7,z*1.6-.42),(x*1.12,-.14,z*1.2-.24),(x,.66,z),(x*.81,1.94+.28*cos(j),z*.75)],[1.81,1.1,.72,.07],0x343043 if j%2 else 0x232236,'root',5)
 orb((0,4.98,1.53),(.213,.36,.15),[0xe75425,0xffac45,0xabe7f8][who],'sternum',8,5)
 # Each bank has a different silhouette even with the hair hidden.
 if who==0:
  for j in range(5):
   x=.47+j*.152
   tube([(x,9.21+.047*j,1.21-.11*j),(x+.065,9.53,1.13-.087*j),(x+.16,9.99+.49*sin(j*.91),.81-.062*j)],[.062,.126,.003],0x31243b,'head',5)
  for s in (-1,1):
   tube([(s*.97,8.91,.78),(s*1.06,8.62,.65),(s*.995,8.43,.68)],[.009,.028,.001],0xff6929,'head',3)
 elif who==2:
  for s in (-1,1):
   for j in range(3):
    x=1.47+j*.27
    tube([(s*x,4.72,-.71),(s*(x+.47),5.43,-.82),(s*(x+.76),7.52-j*.35,-.84)],[.13,.26,.004],0x91a3ba if j==0 else 0x393d57,'clav'+str(s),5)

def arm(s,cl,leather,coal):
 side=str(s);up='upper'+side;fore='fore'+side;palm='palm'+side;rock='ledge'+side
 shoulder=Vector((s*2.21,5.49,0));elbow=Vector((s*3.48,2.9,-.13));wrist=Vector((s*3.2,2.51,2.76))
 bone(up,cl,shoulder);bone(fore,up,elbow);bone(palm,fore,wrist);bone(rock,'root',(0,0,0))
 n=7 if lite else 12
 def sleeve(u,v,p):
  if u<.27:return cl,up,u/.27
  if u<.73:return up,fore,(u-.32)/.37
  return fore,palm,(u-.88)/.12
 def ler(a,b,q):return a.lerp(b,q)
 path=[shoulder+Vector((-s*.42,.12,0)),shoulder,ler(shoulder,elbow,.23),ler(shoulder,elbow,.53),ler(shoulder,elbow,.83),elbow,ler(elbow,wrist,.18),ler(elbow,wrist,.41),ler(elbow,wrist,.72),wrist]
 orb(shoulder,(.84,.69,.74),skin,cl,n,5)
 tube(path,[.62,.72,.713,.62,.47,.44,.55,.49,.35,.30],skin,sleeve,n)
 def cuff(start,end,at,r,mat,b):
  tube([ler(start,end,at+d) for d in (-.053,-.04,.04,.053)],[r-.056,r,r,r-.056],mat,b,n)
 cuff(shoulder,elbow,.345,.739,metal,up)
 cuff(elbow,wrist,.78,.404,metal,fore)
 if not lite:
  cuff(elbow,wrist,.67,.462,leather,fore)
  cuff(shoulder,elbow,.47,.696,coal,up)
 if who==1 and s==1:
  for j in range(4):
   tube([(1.47,6.01-j*.16,-.28),(2.21,6.25-j*.185,.08),(2.87+j*.07,5.96-.19*j,.19),(3.51+.23*j,6.08-.21*j,.05)],[.04,.335,.319,.002],metal if j%2 else 0x944c2d,cl,n,.85)
 # Flattened palm resting on the ledge. Each digit has three articulated links.
 def knuckle(u,v):
  a=tau*v
  z,width,height,y=line4([(2.63,.285,.23,2.51),(2.94,.39,.244,2.451),(3.27,.484,.212,2.411),(3.54,.452,.157,2.403),(3.625,.4,.116,2.401)],u)
  return (s*3.2+width*sin(a),y+height*cos(a),z)
 surf(n,5,knuckle,skin,palm)
 for k in range(5):
  x=s*(2.907+.208*(k-1));y=2.40;z=3.48
  if k:
   r=[0,.114,.116,.106,.091][k]
   length=[0,.835,.92,.79,.641][k]
   a=Vector((x,y,z));b=a+Vector((s*.026,-.074,.34*length));c=b+Vector((s*.042,-.13,.36*length));d=c+Vector((s*.014,-.121,.30*length))
  else:
   r=.138
   a=Vector((s*2.93,2.429,2.95));b=Vector((s*2.70,2.369,3.18));c=Vector((s*2.52,2.225,3.41));d=Vector((s*2.411,2.014,3.515))
  j0,j1,j2=['phalanx'+side+'.'+str(k)+'.'+str(j) for j in range(3)]
  bone(j0,palm,a);bone(j1,j0,b);bone(j2,j1,c)
  def digit(u,v,p):return (j0,j1,u*3.1-.18) if u<.36 else (j1,j2,u*4-.91)
  tube([a,b,c,ler(c,d,.73),ler(c,d,.91),d],[r,r*.964,r*.88,r*.84,r*.64,.034],skin,digit,5 if lite else 7)
  if not lite:orb(ler(c,d,.60)+Vector((0,.082,.021)),(r*.65,.026,r*.72),0x6a3641 if who!=2 else 0xbcbdce,j2,6,4)
 # Upper edge follows the four curled fingertips and leaves the thumb free.
 def shelf(u,v):
  a=tau*v
  y,wid,dep,z=line4([(-7,1.96,2.52,2.22),(.19,1.43,1.19,2.36),(1.81,.93,1.07,2.62),(2.19,.63,.94,2.715),(2.19,0,0,2.71)],u)
  cut=(1-sat(u/.75))
  r=1+(.09+.26*cut)*sin(a*4.3+u*2)*cos(3*a)
  return (3.2*s+wid*r*sin(a)+s*.88*cut,y+.48*cut*sin(a*4),z+dep*r*cos(a))
 surf(10,5,shelf,lambda u,v:[0x493643,0x221f2d,0x272633,0x181824][round(v*10+u*6)%4],rock)
 for k in (-1,1):
  tube([(s*3.2+.49*k,2.148,3.37),(s*3.2+.654*k,1.59,3.51),(s*3.2+.71*k,.45,3.296)],[.01,.04,.004],metal,rock,4)

portraits=['bald-female-head','african-woman-head','east-asian-woman-head']
def face():
 # Original CC0 Mint busts. Keep UV seams through Blender's decimation,
 # fit to the existing neck and distribute the lower lip onto the jaw.
 path=base/'art'/'portraits102'/(portraits[who]+'.glb')
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(path))
 obj=bpy.context.object
 mesh=obj.data
 import bmesh
 bm=bmesh.new();bm.from_mesh(mesh)
 for v in bm.verts:
  x,z,y=v.co
  if y<-.48 or (y<-.26 and z>-.24):
   v.select=True
  else:v.select=False
 bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.select],context='VERTS')
 bm.to_mesh(mesh);bm.free()
 mod=obj.modifiers.new('RIFT mobile','DECIMATE');mod.ratio=.345 if lite else .825
 bpy.ops.object.modifier_apply(modifier=mod.name)
 mesh=obj.data
 table={}
 eye=[150,157,141][who];mouth=[221,233,214][who]
 for tri in mesh.loop_triangles:
  ids=[]
  for l in tri.loops:
   i=mesh.loops[l].vertex_index
   u,v=mesh.uv_layers.active.data[l].uv
   k=(i,round(u,5),round(v,5))
   if k not in table:
    idx=len(V); table[k]=idx
    x,z,y=mesh.vertices[i].co
    px=190-y*190
    x*= [2.67,2.52,2.45][who]
    z=-z*2.52-[.306,.254,.241][who]
    y=8.48+(eye-px)*(.01135 if px>eye else .0108)
    jaw=sat((px-mouth+1.6)/4.3)*sat((z-.21)/.52)*sat((.55-abs(x))/.235+sat((px-mouth-11)/13))
    V.append((x,y,z));C.append(0xffffff)
    W.append((names.index('head'),names.index('jaw'),jaw))
    faces[idx]=(u,v)
   ids.append(table[k])
  F.append(tuple(ids))
 bpy.data.objects.remove(obj,do_unlink=True)
styles=['long-wavy-hairstyle','long-curly-hairstyle','long-straight-hairstyle-with-middle-part']
def hair():
 # Mint separates each lock into its own connected island. Classify the
 # lengths once per island so a curl never splits across two spring chains.
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(base/'art'/'hair103'/(styles[who]+'.glb')))
 obj=next(o for o in bpy.context.selected_objects if o.name.startswith('Hair'))
 for o in list(bpy.context.selected_objects):
  if o!=obj:bpy.data.objects.remove(o,do_unlink=True)
 bpy.context.view_layer.objects.active=obj
 # Thin out whole locks for distant/mobile rendering before reducing
 # longitudinal resolution. Protect the scalp and the delicate hairline.
 if lite:
  import bmesh
  bm=bmesh.new();bm.from_mesh(obj.data)
  seen=set();remove=[]
  for root in bm.verts:
   if root in seen:continue
   lock=set();q=[root]
   while q:
    v=q.pop()
    if v in seen:continue
    seen.add(v);lock.add(v);q.extend(e.other_vert(v) for e in v.link_edges)
   if len(lock)<500 and root.index%13<5 and min(v.co.z for v in lock)<-.08:
    remove.extend(lock)
  bmesh.ops.delete(bm,geom=remove,context='VERTS')
  bm.to_mesh(obj.data);bm.free()
 mod=obj.modifiers.new('Fibre mobile','DECIMATE')
 mod.ratio=(8950 if lite else 27000)/len(obj.data.polygons)
 bpy.ops.object.modifier_apply(modifier=mod.name)
 mesh=obj.data
 links={v.index:set() for v in mesh.vertices}
 for edge in mesh.edges:
  i,j=edge.vertices;links[i].add(j);links[j].add(i)
 chain={}
 while links:
  q=[next(iter(links))];lock=[]
  while q:
   i=q.pop()
   if i in links:lock.append(i);q.extend(links.pop(i))
  middle=[mesh.vertices[i].co for i in lock if -.16<mesh.vertices[i].co.z<-.03]
  pts=middle or [mesh.vertices[i].co for i in lock]
  x,z,y=sum(pts,Vector())/len(pts)
  side=1 if x<0 else 2
  if z<-.015:j=side+(2 if len(lock)%3 else 0)
  elif z<.045:j=side+4
  elif abs(x)<.03:j=0
  else:j=side+(6 if abs(x)>.074 else 8)
  for i in lock:chain[i]=j
 table={}
 for tri in mesh.loop_triangles:
  ids=[]
  for l in tri.loops:
   i=mesh.loops[l].vertex_index
   u,v=mesh.uv_layers.active.data[l].uv
   k=(i,round(u,5),round(v,5))
   if k not in table:
    idx=len(V);table[k]=idx
    x,z,y=mesh.vertices[i].co
    x*=15.4;z=-z*16.8-.06;y=8.58+y*16.7
    j=chain[i]
    lower=sat((7.77-y)/2.1)
    if 0<j<=4:z+=lower*1.35
    else:z-=lower*.57
    x*=1+lower*.19
    V.append((x,y,z));C.append(0xffffff)
    h=max(-1,min(3.999,(7.65-y)/1.38))
    level=math.floor(h)
    bone=lambda n:names.index('head' if n<0 else 'veil%d%d'%(j,n))
    W.append((bone(level),bone(level+1),h-level))
    fibers[idx]=(u,v)
    if who==0 and lower>0:
     wind[idx]=Vector((x*.26,.48+.17*sin(j),-.22))*lower
   ids.append(table[k])
  F.append(tuple(ids))
 bpy.data.objects.remove(obj,do_unlink=True)
 for s in (-1,1):
  for j in range(who+1):
   tube([(0,9.09-.098*j,1.255),(s*.424,9.206-.076*j,1.174),(s*.899,9.416-.05*j,.865),(s*1.25,9.494,.18)],[.018,.021,.032,.048],metal,'head')
  for j in range(4):
   x=s*(.092+j*.097)
   orb((x,9.102-.098*who+j*.023,1.265-j*.018),(.021,.049,.023),metal,'head',5,4)
 tube([(0,8.843-.097*who,1.29),(0,9.033-.097*who,1.28),(0,9.229,1.21)],[.002,.087,.006],metal,'head',5)
def ravine():
 # Continuation of Ohra's locks into the basalt. Root vertices are attached
 # to the skull, tips to the bank. The electrical arc unfurls over the fissure.
 if who:return
 rows=37 if lite else 42
 steps=3
 count=7 if lite else 12
 def bank(x,y,z):return Vector((x*cos(.65)-z*sin(.65),y,z*cos(.65)+x*sin(.65)))
 for j in range(count):
  angle=tau*j/count
  light=j%3==0
  radius=(.017 if light else .053)*(.92+.14*cos(j))
  loose=[];flying=[];width=[]
  for k in range(rows):
   u=k/(rows-1)
   phase=angle+u*7
   root=Vector((.79+.31*sin(angle),9.54+.23*cos(angle),-.78+.12*cos(angle)))
   wave=Vector((.34*cos(phase),.25*sin(phase*1.6),.21*sin(phase*1.8)))*(.3+.7*u)
   # Leave a skylight over the summit. The shorter strands sweep the lower
   # corner of the frame while the longer ones form an elevated arch.
   crest=12.54-.17*sin(angle)-.08*(j%3)-.12*(cos(phase)**2)
   drift=(u-.72)*4
   over=bank(14.34*u,crest-3.52*drift**2/(1+drift**2),.28+.18*cos(angle)+.19*sin(u*7)+.12*sin(angle+4*u))
   rest=Vector((1.91+2.45*u+.29*sin(u*9),8.35-9*u,-1.34+.42*sin(phase)+.38*u))
   f=sat(u*5.7);f=f*f*(3-2*f)
   loose.append(root.lerp(rest,f)+wave)
   flying.append(root.lerp(over,f)+wave)
   width.append(radius*(.89+.15*sin(phase*3))*(1-u**3)+.002)
  start=len(V)
  def w(u,v,p):
   h=0 if p[1]>9 else sat((u-.04)/.28)
   return ('head','root',h*h*(3-2*h))
  tube(loose,width,0xffffff,w,steps)
  # Recompute section tangents in the open pose to avoid tangential collapse.
  last=len(F)
  tube(flying,width,0xffffff,w,steps)
  end=start+rows*steps
  for k in range(start,end):
   wind[k]=Vector(V[k+rows*steps])-Vector(V[k])
   fibers[k]=(.15+.07*(j%10)+.04*((k-start)%steps)/steps,.07+.86*((k-start)//steps)/(rows-1))
  del V[end:];del W[end:];del C[end:];del F[last:]

def geometry():
 global V,C,W,F,bones,names,skin,metal,wind,fibers,faces
 fibers={};faces={}
 wind={}
 V=[];C=[];W=[];F=[];bones=[];names=[]
 skin=[0xe5b197,0x854936,0xe8b6a1][who];metal=[0xd58d5b,0xeeaa52,0xc6d8e9][who]
 body();face();hair();ravine()
def model():
 geo=bpy.data.meshes.new(title);geo.from_pydata([B(p) for p in V],[],F);geo.update()
 ob=bpy.data.objects.new(title,geo);sc.collection.objects.link(ob)
 for tri in geo.polygons:tri.use_smooth=True
 attr=geo.color_attributes.new(name='Caldeira',type='BYTE_COLOR',domain='POINT')
 for i,c in enumerate(C):attr.data[i].color_srgb=tuple(x/255 for x in color(c))+(1,)
 mat=bpy.data.materials.new('Cuivre • '+title);mat.use_nodes=True;nt=mat.node_tree
 paint=nt.nodes.new('ShaderNodeVertexColor');paint.layer_name='Caldeira';paint.location=(-350,230)
 nt.links.new(paint.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
 geo.materials.append(mat)
 for lab,col,met,rough in [('Patine',metal,.73,.32),('Cuir',[0x302235,0x52242a,0x38435c][who],.01,.67),('Orgues',0x232236,.16,.74)]:
  item=bpy.data.materials.new(lab+' • '+title);item.use_nodes=True
  item.diffuse_color=tuple((v/255)**2.2 for v in color(col))+(1,)
  shader=item.node_tree.nodes.get('Principled BSDF')
  shader.inputs['Base Color'].default_value=item.diffuse_color
  shader.inputs['Metallic'].default_value=met
  shader.inputs['Roughness'].default_value=rough
  geo.materials.append(item)
 for poly in geo.polygons:
  col=C[poly.vertices[0]]
  if col==metal:poly.material_index=1
  if col in (0x302235,0x52242a,0x38435c):poly.material_index=2
  if col in (0x343043,0x232236):poly.material_index=3
 data=bpy.data.armatures.new(title);rig=bpy.data.objects.new(title+' / RIG',data);sc.collection.objects.link(rig)
 bpy.context.view_layer.objects.active=rig;rig.select_set(True);ob.parent=rig;rig.location=B([(-8,0,0),(8,1,-4),(-1,3,-14)][who]);rig.rotation_euler.z=[.65,-.75,.22][who]
 bpy.ops.object.mode_set(mode='EDIT')
 for name,parent,x,y,z in bones:
  joint=data.edit_bones.new(name);joint.head=B((x,y,z));joint.tail=(x,-z+.35,y)
  if parent!=-1:joint.parent=data.edit_bones[names[parent]]
 bpy.ops.object.mode_set(mode='OBJECT')
 mod=ob.modifiers.new('Réseau cinétique','ARMATURE');mod.object=rig
 groups=[ob.vertex_groups.new(name=n) for n in names]
 for i,(a,b,f) in enumerate(W):
  groups[a].add([i],1-f,'REPLACE')
  if f>0:groups[b].add([i],f,'REPLACE')
 uv=geo.uv_layers.new(name='Chevelure')
 for loop in geo.loops:
  if loop.vertex_index in faces:uv.data[loop.index].uv=faces[loop.vertex_index]
  if loop.vertex_index in fibers:uv.data[loop.index].uv=fibers[loop.vertex_index][:2]
 fmt=bpy.data.materials.new('Portrait '+title);fmt.use_nodes=True
 nt=fmt.node_tree;tex=nt.nodes.new('ShaderNodeTexImage')
 tex.image=bpy.data.images.load(str(base/'tracks'/'myboy'/(portraits[who]+'.webp')))
 tex.image.pack();nt.links.new(tex.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
 geo.materials.append(fmt)
 for poly in geo.polygons:
  if poly.vertices[0] in faces:poly.material_index=4
 hmat=bpy.data.materials.new('Cheveux '+title);hmat.use_nodes=True
 nt=hmat.node_tree;tex=nt.nodes.new('ShaderNodeTexImage')
 tex.image=bpy.data.images.load(str(base/'tracks'/'myboy'/(styles[who]+'.webp')))
 tex.image.pack();nt.links.new(tex.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
 geo.materials.append(hmat)
 for poly in geo.polygons:
  if poly.vertices[0] in fibers:poly.material_index=5
 ob.shape_key_add(name='Basis')
 key=ob.shape_key_add(name='Voix')
 for i,(x,y,z) in enumerate(V):
  if i in faces and z>.58:
   j=g((abs(x)-.54)/.24)*g((y-8.1)/.22)
   key.data[i].co.y-=.064*j;key.data[i].co.z+=.089*j
 if wind:
  windKey=ob.shape_key_add(name='Arche')
  for i,q in wind.items():windKey.data[i].co+=Vector(B(q))
  for f,k in [(1,0),(16,.21),(34,.83),(55,1),(102,0)]:
   windKey.value=k;windKey.keyframe_insert(data_path='value',frame=f)
 rig.animation_data_create()
 for lab,clip in clips.items():
  act=bpy.data.actions.new(title+' — '+lab);rig.animation_data.action=act;act.use_fake_user=True
  for point in clip:
   t,pitch,yaw,roll,body,whip,spread=point
   for name in names:
    pb=rig.pose.bones[name];pb.rotation_mode='XYZ'
    a,b,c=motion(name,pitch,yaw,roll,body,whip,spread)
    if name.startswith('veil'):
     w=waves[lab][round(60*(t+.25))][int(name[4:-1])*5+int(name[-1])]
     a,b,c=motion(name,pitch,yaw,roll,body,w,spread)
    pb.rotation_euler=(a,-c,b);pb.keyframe_insert(data_path='rotation_euler',frame=1+round(60*(t+.25)))
  act.pose_markers.new('Impact').frame=16
 rig.animation_data.action=bpy.data.actions[title+' — lash']
 runpy.run_path(str(base/'offline'/'acting105.py'))['acting'](ob,rig,who,V,faces,names)
def motion(name,p,y,r,b,w,s):
 if name.startswith('phalanx'):
  return (sat(.41+b)*[.06,.53,.41][int(name[-1])],0,0)
 if name.startswith('upper'):return (-b*.66,0,-r*.40)
 if name.startswith('fore'):return (-b*.5,0,-r*.1)
 if name.startswith('palm'):return (b*.16,0,r*.12)
 if name=='spine':return (b*.38,y*.22,r*.22)
 if name=='sternum':return (b*.62,y*.18,r*.16)
 if name=='neck':return (p*.44,y*.25,r*.27)
 if name=='head':return (p*.56,y*.35,r*.35)
 if name.startswith('clav'):return (0,0,(1 if name=='clav1' else -1)*b*.43)
 if name.startswith('veil'):
  j=int(name[4:-1]); k=int(name[-1])
  return (w*[.64,.54,.30,.15,.07][k]*(-.65 if j in (1,2,3,4) else 1),0,s*(0 if not j else -1 if j%2 else 1)*.25)
 if name=='jaw':return (max(0,-p)*.72,0,0)
 return (0,0,0)
# seconds relative to the impact, neck flexion, pan, roll, spine, whip, opening
z=[-.25,0,0,0,0,0,0]
def end(t):return [t,0,0,0,0,0,0]
clips={
 'lash':[z,[-.14,-.38,0,-.08,-.138,-.38,0],[0,.91,.11,.103,.351,.22,.11],[.094,.95,.12,.17,.354,.96,.29],[.176,.58,.04,.16,.28,1.33,.79],[.316,-.142,-.18,.05,.077,.889,.77],[.527,-.26,-.04,-.085,-.067,-.239,.57],end(.84)],
 'jab':[end(-.12),[-.072,-.16,0,.03,-.05,-.09,0],[0,.494,0,.035,.15,.051,.07],[.108,.163,.06,0,.055,.38,.31],[.218,-.076,.05,0,0,-.14,.11],end(.331)],
 'double':[z,[-.12,-.33,0,.03,-.11,-.19,0],[0,.76,0,.09,.26,.12,0],[.116,.245,.1,0,.055,.89,.51],[.23,-.072,.05,0,.078,.082,.18],[.331,.77,-.085,-.17,.23,.17,.27],[.45,.53,-.075,-.12,.132,.985,.59],end(.75)],
 'sweep':[z,[-.11,-.13,-.39,-.27,-.11,-.19,0],[0,.437,.02,.15,.19,.28,.36],[.21,.184,.491,.56,.11,.57,.53],[.395,-.25,.25,.27,-.078,.26,.67],end(.69)],
 'orbit':[z,[0,.36,0,0,.12,.22,.16],[.31,.1,.25,.53,.028,.33,.32],[.68,-.404,0,0,-.013,.219,.561],[1.0,0,-.36,-.48,.01,.34,.25],[1.34,.36,0,0,.12,.22,.16]],
 'rise':[[-.25,.28,.12,.095,.16,.025,.02],[0,.16,.08,.08,.07,.217,.13],[.64,-.25,-.28,-.175,-.04,.026,.148],end(1.62)],
 'cry':[end(-.25),[0,-.25,-.17,.05,-.09,-.061,.12],[.41,-.487,.038,-.18,-.147,.043,.423],[.78,-.443,.12,-.19,-.141,.053,.68],end(1.45)],
 'stop':[z,[0,.076,0,0,0,.42,.53],[.17,.076,0,0,0,.653,.23],[.392,.076,0,0,0,-.17,.15],end(.59)]}
# Follow-through of the neck and rib cage, then a late recovery of the hair.
clips['lash']=[z,[-.14,-.43,0,-.08,-.18,-.34,0],[0,.94,.11,.103,.525,.16,.11],[.07,1,.12,.17,.48,.8,.29],[.176,.48,.04,.16,.24,1.38,.79],[.31,-.42,-.18,.05,-.13,.91,.95],[.48,-.31,-.04,-.085,-.067,-.39,.57],[.655,.08,.04,.02,.03,.13,.1],end(.84)]
clips['jab']=[end(-.22),[-.123,-.31,0,.03,-.125,-.16,0],[0,.789,0,.065,.37,.11,.07],[.087,.686,.054,.072,.258,.64,.29],[.171,.231,.1,.036,.085,1.1,.56],[.3,-.294,.04,-.06,-.12,.33,.41],[.44,-.06,0,0,-.01,-.21,.2],end(.61)]
# Bake a damped travelling wave for each articulated lock. No integration at runtime.
def bake(clip):
 rows=[]; state=[[0.,0.] for j in range(60)]
 for frame in range(-15,round(60*clip[-1][0])+24):
  time=frame/60
  a=next((v for v in reversed(clip) if v[0]<=time),clip[0])
  b=next((v for v in clip if v[0]>time),clip[-1])
  u=sat((time-a[0])/max(.001,b[0]-a[0]))
  drive=mix(a[5],b[5],u*u*(3-2*u))
  for j in range(12):
   for k in range(5):
    idx=j*5+k;x,v=state[idx]
    goal=drive if not k else state[idx-1][0]
    freq=(36+7*cos(j*4.12)-2*k)/60
    v+=(goal-x)*freq*freq-1.24*freq*v
    state[idx]=[x+v,v]
  rows.append([round(x,4) for x,v in state])
 return rows
waves={name:bake(clip) for name,clip in clips.items()}
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.fps=60
for lite in (False,True):
 out=destination/'tracks'/'myboy'/('divas100lite' if lite else 'divas100')
 actors=[];cards=[];uvcounts=[]
 with out.with_suffix('.bin').open('wb') as f:
  for who,title in enumerate(['Ohra','Roux','Cendre']):
   geometry()
   assert len(V)<32768 and len(F)<(19000 if lite else 46000), (title,len(V),len(F))
   if not lite:model()
   uvcounts.append(len(faces))
   cards.append(len(fibers))
   actors.append([len(V),len(F),len(wind)])
   for i,(p,c,(a,b,w)) in enumerate(zip(V,C,W)):
    x,y,z=p;j=g((abs(x)-.54)/.24)*g((y-8.1)/.22) if i in faces and names[a]=='head' and z>.58 else 0
    f.write(struct.pack('<hhhBBBBBBB',*(round(v*2048) for v in p),*color(c),a,b,round(w*255),round(j*255)))
   for face3 in F:f.write(struct.pack('<HHH',*face3))
   for i,q in wind.items():f.write(struct.pack('<Hhhh',i,*(round(v*2048) for v in q)))
   for idx,(u,v) in fibers.items():f.write(struct.pack('<HHH',idx,round(sat(u)*65535),round(sat(v)*65535)))
   for idx,(u,v) in faces.items():f.write(struct.pack('<HHH',idx,round(sat(u)*65535),round(sat(v)*65535)))
 out.with_suffix('.json').write_text(json.dumps(dict(bones=bones,actors=actors,styles=styles,cards=cards,portraits=portraits,uvcounts=uvcounts,clips=clips,waves=waves),separators=(',',':')))
 print(out,actors)
sc.frame_set(5)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(destination/'art'/'divas105.blend'),compress=True)
