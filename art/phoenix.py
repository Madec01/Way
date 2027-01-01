"""Blender 4.3.2 • blender -b -t 3 -P art/phoenix.py. No external resources.
World sketch coordinates are X right / Y up / Z toward the camera. Units metres.
Rigid feather groups articulate independently about their sockets. A single
skin per character keeps the entire bird in one draw, including all veins.
"""
import bpy as b, os, json, struct, random
from mathutils import Vector as V, Euler, Matrix
from math import *
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D=pi/180
black=0x171323;slate=0x393049;carbon=0x291e34;burgundy=0x641d2f;wine=0x9e2531
ember=0xe34b18;flame=0xff9525;gold=0xffce58;light=0xffed96
def mix(a,c,u):
 return sum(round((a>>k&255)*(1-u)+(c>>k&255)*u)<<k for k in (0,8,16))
def clamp(a):return min(1,max(0,a))
def S(a,b,x):
 q=clamp((x-a)/(b-a));return q*q*(3-2*q)
def xyz(p):return (p[0],-p[2],p[1])
class Rig:
 def __init__(self,name):
  self.name=name;self.bones={}; self.p=[];self.f=[];self.bone('root',None,(0,0,0))
 def bone(self,key,parent,pos):
  self.bones[key]=(parent,V(pos));self.cur=key;return key
 def vert(self,p,c,heat=0):
  i=len(self.p);self.p.append((V(p),c,heat,self.cur));return i
 def strip(self,rows):
  for row,nxt in zip(rows,rows[1:]):
   for j in range(len(row)):
    a=row[j-1];d=row[j];e=nxt[j];f=nxt[j-1]
    self.f.extend([(a,d,e),(e,f,a)])
 def oval(self,p,r,c,heat=0,n=12,rot=0):
  p=V(p);m=Matrix.Rotation(rot,3,'Z')
  n=min(n,8) if lite else n
  self.strip([[self.vert(p+m@V((r[0]*cos(a)*cos(z),r[1]*cos(a)*sin(z),r[2]*sin(a))),mix(black,c,.78+.22*cos(a)*sin(z)) if not heat else c,heat) for z in [2*pi*k/n for k in range(n)]] for a in [pi*(i/(n//2)-.5)*.995 for i in range(n//2+1)]])
 def pipe(self,pts,rs,c,h=0,n=6):
  rows=[];pts=list(map(V,pts))
  for i,p in enumerate(pts):
   axis=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
   x=axis.cross(V((0,0,1)) if abs(axis.z)<.94 else V((0,1,0))).normalized()
   y=axis.cross(x)
   rows.append([self.vert(p+rs[i]*(x*cos(z)+y*sin(z)),c if type(c)==int else c[i],h) for z in [k*2*pi/n for k in range(n)]])
  self.strip(rows)
 def feather(self,a,e,w,curve,base=carbon,tip=ember,normal=(0,0,1),vein=True):
  a,e,cv=map(V,[a,e,curve])
  vec=e-a
  lateral=V(normal).cross(vec).normalized()
  front=vec.cross(lateral).normalized()
  def mid(q):return a+vec*q+cv*sin(pi*q)
  rows=[];path=[]
  for q,width in ([(0,.16),(.38,1),(.72,.72),(.998,.01)] if lite else [(0,.12),(.23,.82),(.45,1),(.65,.86),(.72,.67),(.73,.82),(.86,.43),(1,.008)]):
   center=mid(q);c=mix(base,tip,q**2.5)
   ww=width*w
   path.append(center+front*(ww*.3+.004))
   rows.append([self.vert(center+lateral*(ww*x)+front*(y*ww),color,heat) for x,y,color,heat in [
    (-.89,0,mix(c,tip,.45),.23),(-.07,-.19,c,.06),(.96,0,c,.08),(.20,.24,c,.08),(-.08,.3,mix(c,tip,.28),.09)]])
  self.strip(rows)
  if vein:
   self.pipe(path,[w*(.04+sin(k*pi/(len(path)-1))*.047) for k in range(len(path))],gold,.88,3)
   if not lite or self.name=='Plume':
    for q in [.29,.52,.70]:
     self.pipe([mid(q)+front*w*.23,mid(q+.12)+lateral*w*.36+front*w*.21,mid(q+.20)+lateral*w*.52+front*w*.08],[w*.047,w*.03,.004],flame,.76,3)
def wing(r,s,parent,player=False):
 side='R' if s>0 else 'L'
 joint=lambda x,y,z:(x*s,y,z)
 base=joint(3.35,-.65,.3) if player else joint(.67,0,0)
 if player:
  r.cur=parent
  r.pipe([joint(2.64,-6,1.3),joint(3.47,-2,.69),base,joint(3.5,-.35,.24)],[.32,.42,.33,.2],carbon,0,9)
  for j in range(5):
   a=joint(3.11+.42*j,-5.7+.91*j,1.1-.12*j)
   r.feather(a,joint(3.5+.27*j,-.4+.35*j,.28),.41,joint(-.27,.1,.22),carbon,flame,vein=True)
  r.feather(joint(2.53,-6,1.64),joint(3.44,-.16,.5),.39,joint(.19,.12,.19),black,gold,vein=True)
 r.bone(side+'Shoulder',parent,base)
 elbow=joint(3.94,1.35,.04)
 wrist=joint(6.23,1.80,-.13)
 r.pipe([base,elbow],[.27 if player else .64,.43],carbon,0,9)
 r.bone(side+'Elbow',side+'Shoulder',elbow)
 r.pipe([elbow,wrist],[.43,.25],slate,0,8)
 r.oval(elbow,(.48,.46,.49),burgundy)
 r.pipe([joint(3.75,1.28,.14),joint(4.14,1.38,.13)],[.51,.49],gold,.36,9)
 r.bone(side+'Wrist',side+'Elbow',wrist)
 r.pipe([wrist,joint(8.15,2.1,-.38)],[.265,.07],burgundy)
 for i in range(10):
  f=i/9; root=joint(7.5-2.85*f,2.04-.5*f,-.2)
  end=joint(10.3-5.73*f**1.8,3.8-6.45*f,-.95-1.6*f)
  r.bone(side+'Primary'+str(i),side+'Wrist' if i<6 else side+'Elbow',root)
  r.feather(root,end,.44+.16*f,joint(.12,-.46,.13),black,flame if i%3==0 else ember,vein=True)
  if i%2==0:
   r.feather(root,joint(10.55-5.65*f**1.8,3.62-6.45*f,-1.34-1.6*f),.23,joint(.11,-.62,.08),wine,flame,vein=False)
 if not player:
  r.cur=side+'Shoulder'
  for i in range(7):
   f=i/6
   r.feather(joint(3.9-2.9*f,1.30-1.1*f,-.25),joint(4.14-2.87*f,-2.61+.84*f,-2.44+.92*f),.46,joint(.25,.04,.16),carbon,ember,vein=i%2==0)
 for i in range(8 if player else 14):
  f=i/13
  a=joint(7.14-f*6.37,1.99-f*f*1.98,.33)
  r.bone(side+'Covert'+str(i),side+('Wrist' if i<3 else 'Elbow' if i<7 else 'Shoulder'),a)
  r.feather(a,joint(9.46-8.33*f,2.31-3.34*sin(f*1.86),.05),.41,joint(.15,-.34,.33),burgundy,ember,vein=i%2==0)
  if not lite:
   r.feather((a[0],a[1],a[2]-.56),joint(9.46-8.33*f,2.31-3.34*sin(f*1.86),-1.3),.40,joint(.15,-.38,-.3),slate,flame,(0,0,-1),vein=i%2==0)
  # A swept golden spar overhanging the front and back edges of the arm.
  if not lite or i%2==0:
   r.feather((a[0],a[1]+.13,-.04),joint(8.41-6.57*f,2.52-2.15*f*f,-.84),.31,joint(.03,.24,-.26),wine,gold,(0,1,0),vein=False)
  r.feather(a,joint(8.86-6.99*f,2.65-1.96*f*f,.32),.24,joint(.14,-.24,.25),carbon,gold,vein=False)
def mother():
 r=Rig('Mother')
 r.bone('Chest','root',(0,0,0))
 r.oval((0,-.55,-.34),(1.15,1.35,1.69),slate,0,20)
 r.pipe([(0,.1,.76),(0,-.63,1.34),(0,-1.67,.82)],[.54,.46,.04],burgundy,0,9)
 for s in [-1,1]:
  for i in range(5):
   q=i*.18
   r.feather((s*(q+.1),.2,1.1-q*.5),(s*(q+.12),-1.8+q,1.24-q*.52),.26,(s*.2,0,.37),carbon,gold,vein=i%2==0)
  # Mantle. Seen from behind the vaulted neck continues into a pair
  # of sweeping scapular fans, then into the golden split tail.
  for j in range(3 if lite else 5):
   q=j/(3 if lite else 5)
   r.feather((s*(.14+.7*q),.42,-1.2+q*.5),(s*(.24+q*.95),-2.6+q,-2.61+q*.65),.37,(.08*s,.14,-.38),slate,flame,(0,0,-1),vein=j%2==0)
  wing(r,s,'Chest')
  r.bone('Leg'+str(s),'Chest',(s*.55,-.93,-.33))
  r.pipe([(s*.55,-.93,-.33),(s*.82,-1.7,-.41),(s*.73,-2.4,.57)],[.47,.36,.19],carbon,0,8)
  for j in range(3):
   x=.73*s+(j-1)*.15
   r.bone('Claw'+str(s)+str(j),'Leg'+str(s),(x,-2.4,.56))
   r.pipe([(x,-2.35,.54),(x+(j-1)*.14,-2.41,1.2),(x+(j-1)*.17,-2.74,1.43),(x+(j-1)*.19,-3.04,1.2)],[.13,.14,.08,.008],[burgundy,ember,gold,light],.29,6)
 r.bone('Train','Chest',(0,-.66,-1.14))
 for i in range(-5,6):
  f=i/5
  p=(f*.61,-.94,-1.43)
  r.bone('Tail'+str(i),'Train',p)
  if not lite and i%2==0:
   r.feather((p[0],p[1]+.18,p[2]-.26),(f*3.04,-5.7+2.35*abs(f),-6.83+2.3*abs(f)),.43,(.37*f,.14,-.32),carbon,flame,(0,0,-1),vein=True)
  r.feather(p,(f*3.25,-5.7+2.35*abs(f),-6.53+2.3*abs(f)),.45,(.37*f,-.51,.16),burgundy,gold,vein=i%2==0)
 r.bone('Throat','Chest',(0,.1,.46))
 r.pipe([(0,.05,.33),(0,.66,.54),(0,1.12,.54)],[.89,.71,.47],burgundy,0,13)
 for j in range(-2,3):
  r.feather((j*.21,1,.047),(j*.48,-.41,-2.24),.32,(0,.24,-.25),burgundy,gold,(0,0,-1),j%2==0)
 r.bone('Nape','Throat',(0,.82,.57))
 r.pipe([(0,.69,.55),(0,1.34,.6),(0,1.74,1.12)],[.65,.51,.51],slate,0,11)
 for s in [-1,1]:
  for i in range(5):
   y=1.65-i*.26
   r.cur='Nape' if i<3 else 'Throat'
   r.feather((.26*s,y,.83),((.92+.11*i)*s,y-.61,-.63),.36,(.22*s,-.17,.23),burgundy,ember,vein=i%2==0)
 r.feather((0,2.06,.54),(0,.03,-.52),.41,(0,.12,-.36),carbon,gold,(0,0,-1))
 r.bone('Voice','Nape',(0,1,.71))
 r.oval((0,1.01,1.04),(.43,.58,.29),ember,.34)
 r.bone('Skull','Nape',(0,1.57,.96))
 r.oval((0,1.89,1.27),(.84,.80,.99),burgundy,0,18)
 r.oval((0,2.2,1.28),(.78,.56,.81),slate,0,14)
 for s in [-1,1]:
  r.cur='Skull'
  r.feather((.1*s,2.31,.84),(s*.88,1.42,.12),.37,(s*.08,.14,-.13),slate,ember,(0,0,-1))
  r.oval((s*.48,1.97,1.97),(.362,.26,.18),black,0,14,.32*s)
  r.oval((s*.47,1.985,2.075),(.273,.155,.13),gold,1,14,.32*s)
  r.bone('Gaze'+str(s),'Skull',(s*.47,1.985,2.08))
  r.oval((s*.433,1.985,2.19),(.072,.141,.04),black,0,10)
  r.oval((s*.471,2.046,2.235),(.032,.032,.018),light,1,8)
  r.bone('Lid'+str(s),'Skull',(s*.46,2.19,2.06))
  r.oval((s*.49,2.20,2.165),(.38,.206,.11),carbon,0,14,s*.34)
  r.cur='Skull'
  r.feather((s*.06,2.12,2.19),(s*1.24,2.73,1.07),.19,(s*.14,-.08,.34),carbon,gold)
  for j in range(3):
   r.feather((s*(.28+j*.15),1.85-j*.075,2.046-j*.09),(s*(1.17+.18*j),1.83-.25*j,.32),.22,(s*.14,-.12,.2),black,ember,vein=j==0)
 r.cur='Skull'
 r.pipe([(0,2.13,1.94),(0,2.02,2.34),(0,1.78,2.76),(0,1.48,2.91),(0,1.26,2.78)],[.28,.33,.239,.116,.008],[gold,gold,flame,ember,black],.18,10)
 r.bone('Bill','Skull',(0,1.65,1.76))
 r.pipe([(0,1.59,1.68),(0,1.53,2.17),(0,1.47,2.68)],[.25,.214,.04],[black,ember,gold],.18,9)
 for i in range(-4,5):
  f=i/4
  a=(f*.63,2.33-.3*abs(f),1.71)
  r.bone('Crest'+str(i),'Skull',a)
  r.feather(a,(1.72*f,4.42-1.62*abs(f)+.16*cos(i*2.43),-1.57+.64*abs(f)),.334,(.21*f,.61,.12),wine,flame)
  if i%2==0:r.feather((f*.38,2.06,2.1),(f*1.17,3.54-1.21*abs(f),-.2),.24,(f*.13,.43,.09),slate,gold)

 return r
def models():
 global lite
 old=lite
 m=mother()
 player=Rig('Wings')
 for s in [-1,1]:wing(player,s,'root',True)
 feather=Rig('Plume')
 feather.feather((0,0,0),(0,3,-.25),.55,(.39,.14,.12),wine,gold)
 eye=Rig('Eye')
 eye.oval((0,0,-.28),(1.28,.97,.45),black,0,24)
 eye.bone('Look','root',(0,0,0))
 eye.oval((0,0,0),(.72,.74,.38),flame,.8,20)
 eye.oval((0,0,.2),(.56,.59,.22),gold,1,18)
 for j in range(32):
  a=j*pi/16
  eye.pipe([(.21*cos(a),.21*sin(a),.41),(.49*cos(a),.49*sin(a),.34)],[.022,.008],ember,.64,3)
 eye.oval((0,0,.36),(.142,.511,.12),black,0,16)
 eye.oval((.17,.23,.47),(.074,.074,.025),light,1,8)
 for s in [-1,1]:
  eye.bone('Blink'+str(s),'root',(0,s*.92,.17))
  eye.oval((0,s*1.03,.47),(1.47,.72,.166),carbon,0,18)
  for j in range(-3,4):
   eye.feather((j*.26,s*.54,.64),(j*.54,s*1.7,.3),.27,(0,0,.13),black,ember,vein=j%2==0)
 bird=Rig('Ember')
 bird.oval((0,0,-.065),(.1,.1,.32),gold,1,6)
 for s in [-1,1]:
  a=bird.vert((0,.04,.12),light,1); d=bird.vert((s*.44,.2,.04),gold,1); f=bird.vert((0,0,-.75),ember,.74)
  g=bird.vert((s*.5,0,-.13),ember,.5); h=bird.vert((s, .46,-.18),flame,.82)
  bird.f.extend([(a,d,g),(a,g,f),(d,h,g)])
 lite=True
 shadow=mother()
 shadow.name='Simulacrum'
 lite=old
 # Separate cropped projection silhouette, one transparent layer.
 from mathutils.geometry import tessellate_polygon
 glider=Rig('Glider')
 half=[(0,-2.84),(.36,-2.45),(.55,-2.3),(.55,-2.01),(.40,-1.6),(.89,-1.18),(3.86,-1.64),(6.03,-1.55),(8.14,-1.85),(10.3,-2.73),
       (9.48,-1.32),(10.17,-1.64),(9.42,-.45),(9.86,-.61),(8.54,.46),(9.36,.21),(7.7,1.04),(8.29,.99),(6.48,1.73),(6.87,1.78),
       (5.16,2.07),(5.5,2.32),(3.99,2.31),(4.27,2.65),(2.83,2.42),(3.1,2.81),(1.85,2.42),(1.1,2.04),(.8,2.18),
       (3.17,4.68),(1.53,4.01),(2.2,5.67),(.91,4.68),(.84,6.1),(.41,5.71),(0,7.2)]
 ring=[V((x,0,y)) for x,y in half]+[V((-x,0,y)) for x,y in half[-2:0:-1]]
 for p in ring:glider.vert(p,black)
 glider.f.extend(tessellate_polygon([ring]))
 return [m,player,feather,eye,bird,shadow,glider]
def export(rigs):
 blobs=bytearray();header=[]
 for r in rigs:
  keys=list(r.bones)
  header.append(dict(name=r.name,bones=[[k,keys.index(p) if p else -1,*v] for k,(p,v) in r.bones.items()],points=len(r.p),faces=len(r.f),clips=r.compiled,check=getattr(r,"check",None)))
  for v,c,e,g in r.p:blobs.extend(struct.pack('<fffBBBBB',*v,(c>>16)&255,(c>>8)&255,c&255,int(e*255),keys.index(g)))
  for f in r.f:blobs.extend(struct.pack('<HHH',*f))
 data=json.dumps(header,separators=(',',':')).encode()
 with open(ROOT+'/tracks/myboy/phoenix'+('-lite' if lite else '')+'.bin','wb') as f:f.write(struct.pack('<I',len(data))+data+blobs)
 print([(r.name,len(r.p),len(r.f),len(r.bones)) for r in rigs])
# Author additive pose clips in Blender. Engine uses the same keyed F-curves,
# projected into game axes. Each clip starts and ends at exact keys.
def pose(r,name,t):
 hand={}
 def key(bone,x=0,y=0,z=0,tx=0,ty=0,tz=0,sz=1):
  if bone in r.bones:hand[bone]=[x*D,y*D,z*D,tx,ty,tz,sz-1]
 if name=='Blink':
  for s in (-1,1):
   key('Blink'+str(s),ty=-s*t*.55,tz=t*.26)
   key('Lid'+str(s),ty=-t*.221,tz=t*.18)
 if name=='Look':
  key('Look',tx=.462*t)
  for s in (-1,1):key('Gaze'+str(s),tx=.094*t)
 if name=='Sleep':
  key('Throat',14*t);key('Nape',13*t);key('Skull',8*t,11*t)
 if name=='Call':
  key('Bill',31*t);key('Skull',-8*t);key('Voice',sz=1+.22*t)
  key('Nape',-5*t,0,-4*t);key('Throat',-3*t)
 if name=='Breathe':
  key('Chest',-4*t,0,0,0,.115*t,0,1+.018*t)
  key('Nape',2*t);key('Train',4*t)
 if name=='Watch':
  key('Nape',0,14*t,-5*t);key('Skull',2*abs(t),26*t,7*t)
 if name=='Part':
  key('Throat',-7*t,49*t);key('Nape',0,47*t,10*t);key('Skull',7*t,47*t,-7*t)
 if name=='Gift':
  key('Chest',4*t,0,0,0,-.32*t,.26*t)
  key('Throat',19*t);key('Nape',11*t);key('Skull',-3*t,-6*t)
  for j in range(-4,5):key('Crest'+str(j),-10*t)
 if name=='Riff':
  for n,bone in enumerate(['Chest','Throat','Nape','Skull']):
   k=.36+n*.047
   a=-.70*S(0,k*.46,t)+1.70*S(k*.46,k,t)-1.22*S(k,k+.27,t)+.22*S(k+.27,1,t)
   key(bone,[9,15,12,10][n]*a,0,(-1)**n*4*a,ty=-.13*a if n==0 else 0)
  for j in range(-4,5):
   lag=abs(j)*.023
   key('Crest'+str(j),20*sin((t-lag)*2.5*pi)*sin(t*pi),6*sin(t*pi))
 if name=='Pull':
  key('Chest',-5*t,0,0,0,.4*t,.35*t)
  key('Throat',-12*t);key('Nape',8*t)
  for s in [-1,1]:
   key('Leg'+str(s),-29*t)
   for j in range(3):key('Claw'+str(s)+str(j),38*t)
   side='R' if s>0 else 'L'
   key(side+'Shoulder',0,-s*9*t,s*9*t)
   key(side+'Elbow',0,s*7*t,-s*11*t)
 if name=='Fold':
  for s in (-1,1):
   side='R' if s>0 else 'L'
   player=r.name=='Wings'
   key(side+'Shoulder',0,22*s*t,-(12 if player else 32)*s*t)
   key(side+'Elbow',0,23*s*t,-14*s*t)
   key(side+'Wrist',0,15*s*t,24*s*t)
   for j in range(10):key(side+'Primary'+str(j),-4*t,0,12*s*t*j/10)
 if name=='Beat':
  key('Chest',6*sin(t*2*pi),0,0,0,.34*cos(t*2*pi))
  key('Throat',-4*sin(t*2*pi));key('Train',-12*sin(t*2*pi))
  for s in (-1,1):
   side='R' if s>0 else 'L'
   key(side+'Shoulder',0,3*s*sin(t*tau),31*s*cos(t*tau))
   key(side+'Elbow',0,-4*s*sin(t*tau),13*s*cos((t-.18)*tau))
   key(side+'Wrist',0,0,8*s*cos((t-.24)*tau))
   for j in range(10):key(side+'Primary'+str(j),6*sin((t-j*.013)*tau),0,13*s*cos((t-.31-j*.012)*tau))
 if name=='Wind':
  for s in (-1,1):
   side='R' if s>0 else 'L'
   for j in range(14):key(side+'Covert'+str(j),8*sin(tau*(t-.055*j)),0,3*cos(tau*(t-.06*j)))
   for j in range(10):key(side+'Primary'+str(j),6*sin(tau*(t-.082*j)),0,3*cos(tau*(t-.087*j)))
  for j in range(-5,6):key('Tail'+str(j),9*sin(tau*(t-.06*j)),6*sin(tau*t))
  for j in range(-4,5):key('Crest'+str(j),9*cos(tau*(t-.06*j)),5*sin(tau*t))
 if name=='Glide':
  key('Chest',-29*t);key('Throat',12*t);key('Nape',12*t);key('Train',-11*t)
  for s in [-1,1]:key('Leg'+str(s),68*t)
 if name=='Dive':
  key('Chest',42*t);key('Skull',8*t)
  for s in [-1,1]:
   side='R' if s>0 else 'L'
   key(side+'Shoulder',0,s*32*t,s*15*t)
   key(side+'Wrist',0,s*26*t)
 if name=='Spiral':
  key('root',0,0,360*t)
  for s in [-1,1]:
   side='R' if s>0 else 'L'
   key(side+'Shoulder',15*sin(t*pi),0,36*sin(t*pi))
 if name=='Scatter':
  rng=random.Random(437)
  for bone in r.bones:
   side=1 if bone[0]=='R' else -1
   if 'Tail' in bone:at=rng.uniform(0,.15)
   elif 'Primary' in bone or 'Covert' in bone:at=rng.uniform(.09,.42)
   elif 'Crest' in bone:at=rng.uniform(.58,.68)
   else:continue
   f=S(at,at+.39,t)
   key(bone,rng.uniform(-160,160)*f,rng.uniform(-93,93)*f,rng.uniform(-307,307)*f,side*rng.uniform(2,13)*f,rng.uniform(6,20)*f,rng.uniform(-8,8)*f,1-.999*S(at+.13,min(at+.43,1),t))
  for s in [-1,1]:
   key(('R' if s>0 else 'L')+'Shoulder',sz=1-.999*S(.64,.83,t))
   key('Leg'+str(s),sz=1-.999*S(.37,.59,t))
  key('Chest',-8*t,0,-15*t,ty=4*t,sz=1-.999*S(.73,1,t))
 return hand
def clips(r):
 groups={}
 for name in ['Blink','Look','Sleep','Call','Breathe','Watch','Part','Gift','Riff','Pull','Fold','Beat','Wind','Glide','Dive','Spiral','Scatter']:
  if r.name=='Wings' and name not in ['Fold','Beat','Wind','Pull']:continue
  if r.name=='Simulacrum' and name not in ['Watch','Look','Blink','Breathe']:continue
  if r.name not in ['Wings','Eye','Mother','Simulacrum']:continue
  if r.name=='Eye' and name not in ['Blink','Look']:continue
  count={'Riff':24,'Beat':16,'Wind':12,'Scatter':24,'Spiral':8}.get(name,1)
  group=groups[name]=[count,{}]
  for i in range(count+1):
   for bone,values in pose(r,name,i/count).items():
    for k,v in enumerate(values):
     if abs(v)>1e-6:
      channels=group[1].setdefault(bone,{})
      channels.setdefault(k,[0]*(count+1))[i]=round(v,5)
 return groups
def scene(r):
 mesh=b.data.meshes.new(r.name)
 mesh.from_pydata([xyz(p) for p,*_ in r.p],[],r.f)
 mesh.update()
 ob=b.data.objects.new(r.name,mesh);b.context.scene.collection.objects.link(ob)
 colors=mesh.color_attributes.new(name='Fire',type='BYTE_COLOR',domain='POINT')
 for i,(_,c,h,k) in enumerate(r.p):colors.data[i].color_srgb=(((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255,h)
 mat=b.data.materials.new(r.name+'.Obsidian')
 mat.use_nodes=True
 nodes=mat.node_tree.nodes
 bs=nodes.get('Principled BSDF')
 attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Fire';attr.location=(-420,240)
 for dest in ['Base Color','Emission Color']:mat.node_tree.links.new(attr.outputs['Color'],bs.inputs[dest])
 mat.node_tree.links.new(attr.outputs['Alpha'],bs.inputs['Emission Strength'])
 bs.inputs['Metallic'].default_value=.44
 mesh.materials.append(mat)
 for p in mesh.polygons:p.use_smooth=True
 rig=b.data.armatures.new(r.name+'.Rig');act=b.data.objects.new(r.name+'.Rig',rig)
 b.context.scene.collection.objects.link(act);b.context.view_layer.objects.active=act
 b.ops.object.mode_set(mode='EDIT')
 for n,(p,v) in r.bones.items():
  bone=rig.edit_bones.new(n);bone.head=xyz(v);bone.tail=V(xyz(v))+V((0,.25,0))
  if p:bone.parent=rig.edit_bones[p]
 b.ops.object.mode_set(mode='OBJECT')
 rig.display_type='STICK';ob.parent=act
 groups={key:[] for key in r.bones}
 for j,(_,_,_,n) in enumerate(r.p):groups[n].append(j)
 for k,idx in groups.items():
  vg=ob.vertex_groups.new(name=k)
  if idx:vg.add(idx,1,'REPLACE')
 ob.modifiers.new('Armature','ARMATURE').object=act
 for bone in act.pose.bones:bone.rotation_mode='YZX'
 act.animation_data_create()
 r.compiled=clips(r)
 for name,(count,tracks) in r.compiled.items():
  action=b.data.actions.new(r.name+'_'+name)
  action.use_fake_user=True
  for k,channels in tracks.items():
   for channel,values in channels.items():
    field=['rotation_euler','location','scale'][channel//3]
    for index in ([0,1,2] if channel==6 else [[0,2,1][channel%3]]):
     fc=action.fcurves.new(data_path='pose.bones["'+k+'"].'+field,index=index,action_group=k)
     for i,v in enumerate(values):
      value=(v+1 if channel==6 else -v if channel in (2,5) else v)
      key=fc.keyframe_points.insert(1+120*i/count,value)
      key.interpolation='LINEAR'
     # Read back the exact Blender curves (including float32 rounding).
     # Scale is uniform and uses one channel on the GPU.
     if index==0 or channel!=6:
      sign=-1 if channel in (2,5) else 1
      tracks[k][channel]=[round(sign*(fc.evaluate(1+120*i/count)-(1 if channel==6 else 0)),5) for i in range(count+1)]
  if name=='Beat' or (r.name=='Eye' and name=='Blink'):act.animation_data.action=action
 if r.name=='Mother':
  b.context.scene.frame_set(46)
  deps=b.context.evaluated_depsgraph_get()
  view=ob.evaluated_get(deps)
  r.check=[]
  for group in ('Chest','RShoulder','RElbow','RWrist','RPrimary4','LPrimary8','Throat','Tail1'):
   index=groups[group][-1]
   p=view.data.vertices[index].co
   r.check.append([index,p.x,p.z,-p.y])
 return act

def build():
 global lite
 b.ops.wm.read_factory_settings(use_empty=True)
 for lite in (True,False):
  rigs=models()
  for i,r in enumerate(rigs):
   rig=scene(r);rig.location=(0 if not lite else -30,i*23,0)
  export(rigs)
 b.ops.object.camera_add(location=(6,-20,3));cam=b.context.object
 cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=30;b.context.scene.camera=cam
 b.ops.object.light_add(type='AREA',location=(1,-5,9));lamp=b.context.object;lamp.data.energy=1800;lamp.data.size=6
 b.context.scene.frame_end=121
 b.context.scene.frame_set(45)
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=ROOT+'/art/phoenix.blend',compress=True)
if __name__=='__main__':build()
