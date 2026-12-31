"""Original My Boy stage choreography. Timing from the game's beat grid."""
from math import sin,cos,pi,tau,sqrt
import bisect,json
from pathlib import Path
from mathutils import Quaternion as Quat,Vector as Vec
from build import sm,trans
beats=json.loads((Path(__file__).parent/'beats.json').read_text())
def beat(t):
 j=max(0,min(len(beats)-2,bisect.bisect_right(beats,t*1000)-1))
 return j+(t*1000-beats[j])/(beats[j+1]-beats[j])
def band(t,a,b,c,d):return sm(a,b,t)*sm(d,c,t)
def choreo(t,i):
 b=beat(t)
 # Position of the camera and presence of the singer limit the amplitude.
 intensity=sm([7.7,43.35,69.65][i],[10.61,45.,71.6][i],t)*sm(197,189,t)
 close=max(band(t,9,10,20,22),band(t,137,139,151,154),band(t,171,173,177,179) if i==0 else 0)
 big=band(b,252,258,319.2,321)
 echo=band(b,256,258,278,287)
 # Opening strut, alternating punches, step-touch, side lunge and a held V.
 hero=band(b,256+8*i,258+8*i,262+8*i,264+8*i)
 unison=band(b,277,286,319,320)
 power=intensity*(1-.79*close)*(.57+.36*big+.13*hero+.14*band(b,432,446,475,481))
 phrase=b-[0,1.3,2.4][i]*echo
 phase=phrase*pi/2
 sway=cos(phase-.18)
 bounce=.5+.5*cos(2*phase-.45)
 push=sin(phase-.34)
 drive=power*(.5+.5*cos(phase*2+.7))
 turn=band(b,287,289,301,303)
 finish=band(b,309,312,316,319.8)
 return dict(beat=b,phase=phase,power=power,wide=big,hero=hero,echo=echo,unison=unison,slide=power*sway,bounce=bounce*power,drive=drive,push=push,turn=turn,finish=finish)
def step(t,i,motion,rest,angles,rot,w):
 v=motion;phase=v['phase'];p=v['power'];b=v['beat'];big=v['wide'];fin=v['finish']
 move=1-.6*w;slide=v['slide']*move
 twist=v['turn']*sin(phase*.5)
 groove=1-.86*fin
 slide*=groove
 # Feet below are independent targets, pelvis translates above the planted heel.
 dr=trans((slide*(.072+.035*big),-p*(.048+.036*big)-v['bounce']*.043-.03*fin,-.043*p+.022*p*sin(phase)))
 rot['root']=angles(-.039*p,-.064*slide,-.172*p*v['push']*groove)
 for s in (-1,1):
  suf='.L' if s==1 else '.R'
  hip='upperleg01'+suf;knee='lowerleg01'+suf;ankle='foot'+suf
  H,K,F=rest[hip],rest[knee],rest[ankle]
  h=rest['root']+dr+rot['root']@(H-rest['root'])
  # Step out during the unloaded half, hold through contact and return on next transfer.
  off=(phase/pi*2+(-2 if s>0 else 0))%8
  pulse=band(off,.04,.57,.60,1.16)+band(off,3.99,4.52,4.55,5.1)
  travel=band(off,.04,1.16,3.99,5.1)
  stride=big*(1-fin)*(.86+.14*cos(pi*b/16))
  # Outside group dance the same mechanism makes a shorter toe pick-up.
  toe=(.25+.75*big)*(1-fin)*p*move
  reach=trans((s*(.035+.104*stride)*travel,toe*.094*pulse,travel*(.035+.084*stride)))
  f=F+reach*p*move
  ray=f-h;A=(K-H).length;B=(F-K).length;d=min(A+B-1e-6,ray.length)
  axis=ray.normalized();bend=trans((s*.28,0,1));bend=(bend-axis*axis.dot(bend)).normalized()
  along=(A*A-B*B+d*d)/(2*d)
  k=h+axis*along+bend*sqrt(max(0,A*A-along*along))
  U=(K-H).rotation_difference(k-h);L=(F-K).rotation_difference(f-k)
  rot[hip]=rot['root'].inverted()@U
  rot[knee]=U.inverted()@L
  rot[ankle]=L.inverted()@angles(-.16*toe*pulse,0,0)
 # Torso, shoulder and hip isolations; body leads the head.
 chest=(.27*slide+.12*twist)*move
 for k,f in enumerate((.1,.14,.23,.30,.23)):
  key='spine0'+str(5-k)
  rot[key]=angles((.142*v['bounce']+.16*fin-.13*v['hero'])*f,chest*f,(.45*p*v['push']*groove+.42*twist)*move*f)@rot[key]
 rot['head']=angles(-.055*v['bounce'],.065*slide,-.16*p*v['push']*move)@rot['head']
 # Four authored 8-count phrases. Leave space for the hair on guitar hits.
 for s in (-1,1):
  suf='.L' if s>0 else '.R'

  phase=v['phase']
  a=(phase*2/pi+(4 if s==1 else 0))%8
  hit=band(a,.1,1.05,1.64,2.74);cross=band(a,2.38,3.14,3.73,5.16)
  jab=band(a,4.09,4.76,5.06,5.9)
  sky=band(a,4.92,5.84,6.52,7.99)
  wave=band(b,278,281,287.3,289)+band(b,302,304,308,310)
  swing=band(b,287,289,302,304)
  echo=v['echo'];hero=v['hero']
  pump=sm(-.27,.95,s*sin(phase-.32))
  forward=.18+.49*pump+.62*jab
  out=.175+.32*(1-pump)+.64*hit
  elbow=.16+.72*(1-pump)+.31*cross
  high=.45*sky+.34*hit
  forward=forward*(1-.68*fin)+.36*cross*big+.27*hero
  out+=.16*echo+.34*swing+.25*wave
  high+=.72*hero*hit+.56*sky*big+1.16*wave*hit+1.54*fin
  elbow+=.33*cross*big-.31*swing-.57*fin
  dip=big*(band(b,264,265,267,269)+band(b,288,290,293,295)+band(b,299,300.5,302.3,304)+band(b,307.1,308.7,309.4,310.8))
  forward*=1-.88*dip
  out*=1-.58*dip
  high*=1-.94*dip
  elbow*=1-.91*dip
  reach=(out+high)*p*(1-.87*w)
  eff=p*(1-.78*w)
  # Release the shoulders before the accent, turn wrists after the elbow.
  def mix(k,q,f):rot[k+suf]=rot[k+suf].slerp(q,f)
  mix('clavicle',angles(-.04*p,s*.19*reach,-s*.18*forward),big)
  arm=angles(-forward*(1-.6*fin),s*(-.49+reach),s*.12*cos(phase))
  fore=angles(-max(-.23,elbow),s*(.11+.43*sky+.32*hit-.2*fin),s*.16*cross)
  blend=max(0,min(1,eff*(1.33+.27*big)))
  mix('upperarm01',arm,blend)
  mix('lowerarm01',fore,blend)
  mix('wrist',angles(-.22+.33*cos(phase-.44)*s,s*(.22*sky-.28*hit),s*.29),blend)
  for n in range(2,6):
   for j in (1,2,3):
    curl=.19+.84*jab+.35*cross+.42*hit
    if n in (3,4):curl+=.7*fin
    mix('finger%d-%d'%(n,j),angles(-.76*curl,-s*.57*curl),blend)
 return dr
