"""Additional editable performances for the V105 Blender cast.
Called by offline/divas100.py after constructing the rig. Y up in game.
"""
from math import sin,cos,pi
import bpy
from mathutils import Vector

def ramp(t,a,b):
 u=max(0,min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)

def acting(ob,rig,who,V,faces,names):
 lipY=[7.674,7.617,7.651][who]
 eyeX=[.535,.53,.465][who]
 keys=[ob.shape_key_add(name=n) for n in ('Arrondi','Lèvre supérieure','Lèvre inférieure','Commissures','Joues','Paupières','Sourcils','Regard')]
 for i in faces:
  x,y,z=V[i]
  if z<.45:continue
  dx=abs(x)-eyeX
  dy=y-8.48
  f=ramp(z,.45,.86)
  lid=f*(1-ramp(abs(dx),.18,.34))*(1-ramp(abs(dy),.091,.23))
  brow=f*(1-ramp(abs(dx),.23,.41))*ramp(dy,.08,.24)*(1-ramp(dy,.4,.56))
  corner=f*ramp(abs(x),.15,.35)*(1-ramp(abs(x),.42,.62))*(1-ramp(abs(y-lipY),.025,.18))
  lip=f*(1-ramp(abs(x),.26,.54))*(1-ramp(abs(y-lipY),.044,.24))
  upper=ramp(y-lipY,-.05,.05)
  side=-1 if x<0 else 1
  cheek=f*(1-ramp(abs(dx),.13,.37))*(1-ramp(abs(dy+.36),.02,.29))
  for key,(a,b,c) in zip(keys,[
      (-.36*lip*x,0,.065*lip),(0,.035*lip*upper,0),(0,-.042*lip*(1-upper),0),
      (.061*corner*side,.042*corner,-.043*corner),(0,.055*cheek,.034*cheek),
      (0,-lid*(dy*.85+.039-.044*dx),.024*lid),(-brow*side*.04,brow*(.084-.235*dx),0),(.04*lid,-.02*lid,.008*lid)]):
   key.data[i].co+=Vector((a,-c,b))
 # One editable oblique revolution. The game retimes turns between attacks.
 previous=rig.animation_data.action
 action=bpy.data.actions.new(rig.name+' — Moulinet')
 action.use_fake_user=True
 rig.animation_data.action=action
 sign=-1 if who==1 else 1
 for frame in range(0,61,3):
  a=sign*2*pi*frame/60
  for name,k in [('spine',.22),('sternum',.26),('neck',.26),('head',.26)]:
   pb=rig.pose.bones[name]
   pb.rotation_mode='XYZ'
   pb.rotation_euler=(k*(.51+.84*cos(a)),k*.91*sin(a),k*.31*sin(a+.25))
   pb.keyframe_insert(data_path='rotation_euler',frame=frame+1)
  for j in range(12):
   for k in range(5):
    q=a-sign*(.18+.15*k+.055*(j%4))
    pb=rig.pose.bones['veil%d%d'%(j,k)]
    pb.rotation_mode='XYZ'
    pb.rotation_euler=(.39*cos(q),-.51*sin(q),.09*cos(q))
    pb.keyframe_insert(data_path='rotation_euler',frame=frame+1)
 rig.animation_data.action=previous
