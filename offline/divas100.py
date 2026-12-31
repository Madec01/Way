"""Blender -b -t 3 -P offline/divas100.py — Caldeira. All coordinates in Y-up game rest space."""
import bpy,math,random,json,struct
from math import sin,cos,pi,sqrt,exp,tau
from mathutils import Vector
from pathlib import Path
base=Path(__file__).resolve().parents[1]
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
 bone('root',None,(0,0,0));bone('spine','root',(0,2.1,0));bone('sternum','spine',(0,4.35,0));bone('neck','sternum',(0,5.95,0));bone('head','neck',(0,7.44,-.15));bone('jaw','head',(0,7.99,.23));bone('gaze','head',(0,8.48,1))
 for s in [-1,1]:
  bone('clav'+str(s),'sternum',(s*.55,5.73,0))
 for j in range(12):
  a=pi if not j else (-1 if j%2 else 1)*(.78+(j//2)*.415)
  for k in range(5):bone('veil%d%d'%(j,k),'head' if k==0 else 'veil%d%d'%(j,k-1),(1.43*sin(a),9.21-1.54*k,1.58*cos(a)-.17))
 def w(u,v,p):
  x,y,z=p
  if y<3.7:return ('root','spine',(y-1.6)/1.9)
  if y<5.4 and abs(x)<1.6:return ('spine','sternum',(y-3.7)/1.7)
  return ('sternum','clav'+str(1 if x>0 else -1),(abs(x)-1.4)/1.12)
 hull([(0,2.65,1.58,0),(1.6,2.48,1.25,0),(3.4,1.95,1.21,.1),(4.5,2.56,1.49,.18),(5.15,2.73,1.34,.1),(5.65,2.83,1.16,0),(5.88,2.31,.98,0),(6.1,1.18,.79,0),(6.22,.7,.62,0)],0x272535,w)
 hull([(5.19,1.93,1.07,.15),(5.85,1.56,1,.04),(6.18,1.14,.86,0),(6.5,.79,.71,-.1),(6.98,.68,.67,-.16),(7.7,.74,.72,-.19),(8.2,.9,.9,-.15)],skin,lambda u,v,p:('sternum','neck',(p[1]-5.8)/.85) if p[1]<6.7 else ('neck','head',(p[1]-6.7)/1))
 for y,r in [(6.33,.945),(6.47,.868),(6.62,.798)]:
  hull([(y-.07,r,.79,-.08),(y,r+.02,.8,-.08),(y+.05,r,.77,-.08)],metal if y!=6.47 else 0x211c28,'neck')
 for s in (-1,1):
  cl='clav'+str(s)
  # Cuirass collapses into three individual basalt roots
  def arm(u,v):
   a=tau*v; r=(.74+.28*u+.17*sin(u*6))
   return (s*(3.46-.88*u)+r*sin(a),.04+5.46*u,r*cos(a)-.11*u)
  surf(12,10,arm,0x241e29,blend('root',cl,.64,3.8))
  for j in range(4):
   x=3.12-j*.137
   tube([(s*(x-.623),2.1+j*.591,.59),(s*x,2.52+j*.58,.878),(s*(x+.819),2.37+j*.57,.49)],[.016,.138,.045],metal if j%2 else 0x574755,blend('root',cl,.64,3.8))
  tube([(s*.55,6.16,.71),(s*1.12,6.04,.8),(s*1.63,5.91,.73)],[.01,.058,.013],skin,w)
  for j in range(3):
   y=5.39-.35*j
   path=[(s*1.14,y+.46,.67),(s*2.26,y+.59,1.02),(s*(3.25+j*.17),y+.32,.94),(s*(3.88+j*.12+.37*who),y+.42+.29*who,.42)]
   tube(path,[.07,.39,.33,.007],0x383344 if j%2 else 0x4c434a,cl,7,.6)
   tube([(x,y+.17,z+.2) for x,y,z in path],[.02,.08,.066,.002],metal,cl)
   for k in range(2):
    x=2.58+.46*k
    orb((s*x,y+.26-k*.13,1.24),(.078,)*3,metal,cl,7,5)
  for k in range(5):
   path=[(0,4.83-k*.53,1.72-.11*k),(s*.66,5.01-k*.52,1.67-.095*k),(s*1.38,5.52-k*.51,1.36-.08*k),(s*1.76,5.69-k*.45,1.03)]
   tube(path,[.1,.084,.05,.024],metal if k in (0,3) else 0x514758,w)
  for k in range(5-who):
   x=1.94+k*.26
   tube([(s*x,5.81,.06),(s*(x+.13),6.04,.02),(s*(x+.38),6.67-.11*k+.33*who,-.22)],[.16,.13,.001],metal,cl)
 orb((0,5.21,1.49),(.22,.38,.16),0xd25229,'sternum')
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
def hair():
 rng=random.Random(434+who);rnd=rng.random
 hairc=[0x191829,0x80291b,0x171421][who]
 strand=[0x383044,0xc35322,0x393e58][who]
 streak=[0xb96e48,0xffab5b,0xffe6ce][who]
 dark=[0x111221,0x561b1b,0x120e1c][who]
 def cap(u,v):
  a=tau*v;f=sat((cos(a)+.21)/1.21)**.72
  t=mix(-1.25+1.87*f+.08*sin(4*a),1.565,u)
  return (1.349*cos(t)*sin(a),8.52+1.71*sin(t),1.62*cos(t)*cos(a)-.15)
 surf(26 if lite else 48,10,cap,hairc,'head')
 # individual ornaments and hair clasps
 orb((0,9.949,-.054),(.519,.23,.595),hairc,'head')
 for s in (-1,1):
  for j in range(who+1):
   tube([(0,9.09-.098*j,1.255),(s*.424,9.206-.076*j,1.174),(s*.899,9.416-.05*j,.865),(s*1.25,9.494,.18)],[.018,.021,.032,.048],metal,'head')
  for j in range(4):
   x=s*(.092+j*.097)
   orb((x,9.102-.098*who+j*.023,1.265-j*.018),(.021,.049,.023),metal,'head',5,4)
 tube([(0,8.843-.097*who,1.29),(0,9.033-.097*who,1.28),(0,9.229,1.21)],[.002,.087,.006],metal,'head',5)
 def fall(side,u):
  h=max(0,min(4.0,(u-.21)*5.5))
  if u<.24:return ('head','veil%d0'%side,sat((u-.14)/.1))
  k=min(3,int(h))
  return ('veil%d%d'%(side,k),'veil%d%d'%(side,k+1),h-k)
 count=34 if lite else 72
 for i in range(count):
  a=.758+4.755*(i+rnd()*.65)/count
  side=1 if sin(a)<0 else 2
  distance=abs(a-pi)
  side=0 if distance<.29 else (side+2*min(4,round((pi-distance-.78)/.415)))
  curl=rnd()*tau;h=7.6+3.0*rnd();amp=.08+.12*rnd()+(.10 if who==1 else 0)
  thick=(.305 if lite else .226)*(.69+.57*rnd())
  thin=(i%5==1 or i%9==0)
  if thin:thick*=.48;h+=1.3
  n=23 if lite else 42
  p=[];rr=[]
  for j in range(n):
   u=j/(n-1);start=sat(u/.266);q=1+u*(.65+.025*sin(curl))
   r=q*(1.42+.18*sin(curl)+.13*sin(10*u+curl))*sin(start*1.57+.08)
   x=r*sin(a)+amp*sin(u*(24 if who==1 else 12)+curl)*u**.7
   y=10.19+.049*sin(curl)-1.29*start**1.564-max(0,u-.266)*h
   z=r*1.144*cos(a)-.17-.23*sin(17*u+curl)*u
   if cos(a)<-.35:z-=.4*u
   if cos(a)>.28:z+=.83*sat((u-.27)*4)
   p.append((x,y,z))
   rr.append(max(.005,thick*(1-u**1.95)*(.66+.39*sin(start*1.57))))
  # Two crossing satin hair cards per lock. Fine flyaways are cut from
  # their interpolated ribbon coordinates by the runtime hair material.
  for layer in range(2):
   start=len(V)
   def card(u,v):
    x,y,z=p[round(u*(n-1))]
    theta=a+layer*1.41+.34*sin(curl+u*6)
    d=(v-.5)*thick*(4.4-layer*1.1)*(.46+.54*sat(u*5))*(1-u**3.4)
    return (x+cos(theta)*d,y+sin(u*8+curl)*d*.14,z-sin(theta)*d)
   surf(2,n,card,[hairc,dark,strand,hairc,dark,hairc][i%6],lambda u,v,p:fall(side,u),False)
   for k in range(n*2): fibers[start+k]=(k%2,k//2/(n-1),i)
 for s in (-1,1):
  side=1 if s<0 else 2
  for i in range(5 if not lite else 3):
   path=[(s*.165,10.06,-.12),(s*.307,10.21,.38),(s*.48,9.948,.925),(s*(.688+i*.097),9.44,.975-i*.059),(s*(1.031+i*.082),8.85,.678-i*.072),(s*1.15,8.29,.54-i*.029),(s*1.096,7.88,.591),(s*.98,7.38,.872),(s*1.047,6.91,1.083),(s*1.37,6.35,1.257),(s*1.56,5.75,1.53),(s*1.381,5.05,1.74),(s*1.32,4.52,1.741),(s*1.57,3.8,1.67)]
   n=24 if lite else 42; p=[]; rr=[]
   for j in range(n):
    u=j/(n-1);x,y,z=line(path,u*(len(path)-1));y-=u*i*.257
    braid=who==2 and i<3
    x+=s*u*(.115*sin(i*tau/3+u*34) if braid else .095*i+.11*sin(i+u*19))
    z+=u*(.128*cos(i*tau/3+u*34) if braid else .049*i+.111*cos(i+u*13))
    p.append((x,y,z));rr.append(.003+(.097 if braid else [.073,.048,.161,.081,.013][i])*(1-u**4))
   tube(p,rr,[hairc,strand,dark,hairc,streak][i],lambda u,v,p:fall(side,u),5)
   if i==0:
    tube([(x,y,z+d) for (x,y,z),d in zip(p,rr)],[.001+d*.113 for d in rr],streak,lambda u,v,p:fall(side,u),3)
def arch():
 if who!=0:return
 # Four secondary ribbons animated with a sculpted wind shape.
 for i in range(7 if not lite else 4):
  n=26 if not lite else 18; m=5
  rest=[];raised=[];width=[]
  for j in range(n):
   u=j/(n-1)
   rest.append((1.17+2.5*u+.16*sin(13*u+i),9.19-7*u,-.09-3.63*u+.27*sin(i+u*5)))
   raised.append((1.17+u*(2.08+.21*i)+.21*sin(i+7*u),9.19+1.23*sin(u*4+i*.06)-1.351*u-.136*i*u,-.09+u*(3.25+.306*i)+.27*sin(i+u*5)))
   width.append((.124-i*.016)*(1-u**1.7)+.003)
  first=len(V)
  tube(rest,width,[0x171421,0x44333b,0x171421,0x1d1926,0x1f1821,0x59352e,0xd3874a][i],'head',m)
  for j in range(n):
   for k in range(m):wind[first+j*m+k]=Vector(raised[j])-Vector(rest[j])
def geometry():
 global V,C,W,F,bones,names,skin,metal,wind,fibers,faces
 fibers={};faces={}
 wind={}
 V=[];C=[];W=[];F=[];bones=[];names=[]
 skin=[0xe5b197,0x854936,0xe8b6a1][who];metal=[0xd58d5b,0xeeaa52,0xc6d8e9][who]
 body();face();hair();arch()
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
 data=bpy.data.armatures.new(title);rig=bpy.data.objects.new(title+' / RIG',data);sc.collection.objects.link(rig)
 bpy.context.view_layer.objects.active=rig;rig.select_set(True);ob.parent=rig;rig.location.x=[-8,8,0][who]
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
  if poly.vertices[0] in faces:poly.material_index=1
 ob.shape_key_add(name='Basis')
 key=ob.shape_key_add(name='Voix')
 for i,(x,y,z) in enumerate(V):
  if W[i][0]=='head' and z>.58:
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
def motion(name,p,y,r,b,w,s):
 if name=='spine':return (b*.38,y*.22,r*.22)
 if name=='sternum':return (b*.62,y*.18,r*.16)
 if name=='neck':return (p*.44,y*.25,r*.27)
 if name=='head':return (p*.56,y*.35,r*.35)
 if name.startswith('clav'):return (0,0,(1 if name=='clav1' else -1)*b*.43)
 if name.startswith('veil'):
  j=int(name[4:-1]); k=int(name[-1])
  return (w*[.78,.65,.31,.14,.08][k]*(-1 if j in (1,2,3,4) else 1),0,s*(0 if not j else -1 if j%2 else 1)*.25)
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
 out=base/'tracks'/'myboy'/('divas100lite' if lite else 'divas100')
 actors=[];cards=[];uvcounts=[]
 with out.with_suffix('.bin').open('wb') as f:
  for who,title in enumerate(['Ohra','Roux','Cendre']):
   geometry()
   if not lite:model()
   uvcounts.append(len(faces))
   cards.append(len(fibers))
   actors.append([len(V),len(F),len(wind)])
   for p,c,(a,b,w) in zip(V,C,W):
    x,y,z=p;j=g((abs(x)-.54)/.24)*g((y-8.1)/.22) if names[a]=='head' and z>.58 else 0
    f.write(struct.pack('<hhhBBBBBBB',*(round(v*2048) for v in p),*color(c),a,b,round(w*255),round(j*255)))
   for face3 in F:f.write(struct.pack('<HHH',*face3))
   for i,q in wind.items():f.write(struct.pack('<Hhhh',i,*(round(v*2048) for v in q)))
   for idx,(u,v,i) in fibers.items():f.write(struct.pack('<HBBB',idx,u,round(255*v),i))
   for idx,(u,v) in faces.items():f.write(struct.pack('<HHH',idx,round(sat(u)*65535),round(sat(v)*65535)))
 out.with_suffix('.json').write_text(json.dumps(dict(bones=bones,actors=actors,cards=cards,portraits=portraits,uvcounts=uvcounts,clips=clips,waves=waves),separators=(',',':')))
 print(out,actors)
sc.frame_set(5)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'art'/'divas100.blend'),compress=True)
