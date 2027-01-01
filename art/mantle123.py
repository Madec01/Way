"""Outer chambers, Blender 4.3.2 • blender -b -t 2 -P art/mantle123.py"""
import bpy,json,struct,random
from math import *
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.fps=100; S.frame_end=20256
# Z, axis X,Y, width, height, bank, angular span. Deep irregular cuts reveal the valley.
shells=[
 ('Larynx',42.7,[(14,0,-15,13,14,.3,1),(0,0,-15,12,13,.4,1),(-13,0,-16,11,11,.8,1),(-30,-1,-15,10,12,1.3,1),(-43,-1,-16,14,16,1.8,.72),(-58,0,-15,16,21,1.64,.52)]),
 ('Vallée',54.3,[(-56,8,-44,16,20,1.3,.32),(-72,-2,-42,15,12,1.8,.58),(-87,-12,-43,12,13,2.1,1),(-104,-11,-43,11,15,2.5,1),(-121,-4,-41,18,18,3,.84),(-145,6,-41,32,28,3.8,.58)]),
 ('Jabot',75.85,[(-124,6,-42,29,25,.2,.76),(-148,9,-40,32,29,.45,.95),(-166,3,-40,26,23,.71,1),(-190,9,-42,16,15,.88,1),(-201,6,-51,20,19,1.2,.72),(-225,5,-54,34,32,1.8,.54)]),
 ('Lac',108.21,[(-193,6,-52,25,28,.2,.62),(-219,6,-55,31,26,0,1),(-237,5,-60,23,26,.42,1),(-252,-3,-72,16,17,.94,1),(-278,1,-76,16,14,1.7,1),(-302,6,-72,15,15,2.2,1),(-322,-1,-71,14,17,2.8,1),(-350,0,-72,23,25,3,1)]),
 ('Sternum',162.14,[(-321,1,-73,20,19,-1,1),(-345,0,-72,24,25,-.6,1),(-369,0,-61,34,53,0,1),(-396,0,-64,30,50,.6,1),(-411,0,-65,2,2,.9,1)]),
 ('Corniche',172.97,[(-388,4,0,19,22,-.8,.4),(-421,6,9,18,21,-1,.49),(-436,5,10,16,17,-1.4,.74),(-442,5,11,9,10,-1.55,1),(-449,3,10,11,11,-1.68,1),(-463,3,10,19,17,-2,.53),(-496,0,11,17,19,-2.62,.35)]),
 ('Mâchoire',185.95,[(-490,0,11,20,21,0,.41),(-513,0,12,17,19,0,.74),(-528,0,11,16,16,-.6,.9),(-544,0,10,17,20,-1,.53),(-572,-3,9,27,17,-1.38,.29),(-604,-10,8,36,26,-1.56,.18)])]
def sculpt(name,impact,path,n,step):
 random.seed(impact)
 v=[];uv=[];fs=[];opened=[]
 for j in range((len(path)-1)*step+1):
  k=min(j//step,len(path)-2);f=j/step-k
  z,x,y,w,h,bank,span=[a+f*(b-a) for a,b in zip(path[k],path[k+1])]
  for i in range(n+1):
   a=bank+pi*span*(2*i/n-1)
   phase=(i%n)*2*pi/n
   r=1+.088*sin(phase*7+j*.41)+.046*sin(phase*11-j*.34)+.09*(random.random()-.5)
   dx=w*r*cos(a);dy=h*r*sin(a)
   def axes(xx,yy,zz):return (xx,-yy,zz) if name=='Larynx' else (xx,zz,yy)
   v.append(axes(x+dx,y+dy,-z+.6*sin(phase*5+j*.33)))
   # Flanks come apart along a lateral seam
   d=1+.38*cos(phase*2)**2
   opened.append(axes(x+dx*d,y+dy*d,-z+2*sin(phase)))
   uv.append((i*16/n,-z*.11))
   if j and i:
    p=len(v)-1;fs.append((p,p-1,p-n-2,p-n-1))
 m=bpy.data.meshes.new(name);m.from_pydata(v,[],fs);m.update()
 o=bpy.data.objects.new(name,m);S.collection.objects.link(o)
 m.materials.append(mat)
 U=m.uv_layers.new()
 for loop in m.loops:U.data[loop.index].uv=uv[loop.vertex_index]
 o.shape_key_add(name='Rest');a=o.shape_key_add(name='Expansion')
 for p,q in zip(a.data,opened):p.co=q
 for dt,val in [(-.55,0),(0,.32),(.74,1),(3,.24)]:
  a.value=val;a.keyframe_insert('value',frame=int((impact+dt)*100))
 m.calc_loop_triangles()
 data=bytearray(struct.pack('<IIf',len(v),len(m.loop_triangles)*3,impact))
 for p,q,u in zip(v,opened,uv):data+=struct.pack('<8f',p[0],p[2],-p[1],q[0],q[2],-q[1],*u)
 for t in m.loop_triangles:data+=struct.pack('<3H',*t.vertices)
 return data
mat=bpy.data.materials.new('Scorie vitreuse');mat.diffuse_color=(.08,.035,.12,1);mat.metallic=.6
for lite in (True,False):
 data=b''.join(sculpt(*s,22 if lite else 42,3 if lite else 6) for s in shells)
 (root/'tracks/myboy'/('mantle123'+('-lite' if lite else '')+'.bin')).write_bytes(data)
 if lite:
  for o in list(S.objects):bpy.data.objects.remove(o,do_unlink=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/mantle123.blend'),compress=True)
