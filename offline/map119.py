"""Plan de vol depuis la racine du dépôt. Python 3, matplotlib et Node 24."""
import json,subprocess
import matplotlib.pyplot as plt
from math import sin,cos,radians
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {route,keys,acts} from './flight119.js';
console.log(JSON.stringify({keys,acts,path:Array.from({length:5065},(_,i)=>[i/25,...route(i/25)])}));
"""]))
colors=['#e6b778','#fc7556','#ef9d4c','#bb9cfa','#ffd27b','#fff5d8','#df9071']
plt.rcParams.update({'text.color':'#fff4d8','font.size':10,'axes.facecolor':'#171421','axes.edgecolor':'#413947','xtick.color':'#bbabbc','ytick.color':'#bbabbc'})
fig,axs=plt.subplots(2,1,figsize=(17,8),facecolor='#100f18')
for j,ax in enumerate(axs):
 ax.set_title(['01    PLAN   /   +X latéral, distance selon −Z   •   flèches du regard','02    COUPE   /   altitude Y en fonction des secondes du master'][j],loc='left',pad=14,color='#ffe6bc')
 ax.set_xlim((-28,650) if not j else (-2,207))
 ax.set_ylim((-26,37) if not j else (-89,34))
 ax.grid(alpha=.1)
 for n,(a,b) in enumerate(zip(data['acts'],data['acts'][1:])):
  pts=[(-z,x) if not j else (t,y) for t,x,y,z,*_ in data['path'] if a-.04<=t<=b]
  ax.plot(*zip(*pts),lw=2.7,c=colors[n])
 for t,x,y,z,yaw,pitch in data['keys']:
  if not j:
   a=radians(yaw)
   ax.quiver(-z,x,cos(a),sin(a),color='#ffcf99',scale=68,width=.0016,alpha=.72)
  else: ax.scatter(t,y,s=10,c='#ffdfb1')
 if not j:
  for x,y,name in [(0,18,'Grotte'),(22,-17,'Cheminée'),(99,28,'Crête bifide'),(148,-20,'Prison'),(232,21,'Miroir'),(305,-18,'Vortex'),(359,19,'Cœur  /  caldeira'),(442,-16,'Nuages'),(531,16,'Nuée'),(601,-20,'Ombres')]:
   ax.text(x,y,name,ha='center')
 else:
  for t,name in [(32.71,'32,71   Rupture'),(42.7,'42,70   Rideau'),(75.85,'75,85   Entraves'),(86.67,'86,67   Dos'),(108.21,'108,21   Revers'),(137.4,'137,40   Cœur'),(162.14,'162,14   Envol'),(180.9,'180,90   Nuée'),(198.03,'198,03   Plume')]:
   ax.axvline(t,alpha=.3,ls=':',color='white')
   ax.text(t+1,28,name,rotation=90,va='top',fontsize=9)
fig.suptitle('RIFT     /     MY BOY      •      THE LAST PHOENIX                                         202,560 s     /     7 actes',fontsize=18)
fig.tight_layout(pad=2)
fig.savefig('docs/myboy/phoenix/flight.png',dpi=115)
with open('docs/myboy/phoenix/camera.csv','w') as f:
 f.write('master_s,X,Y,Z,azimut_deg,elevation_deg\n')
 for row in data['keys']:f.write(','.join(map(str,row))+'\n')
