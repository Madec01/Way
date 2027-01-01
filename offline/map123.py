"""node, Python and matplotlib. Axis is the actual camera path."""
import json,subprocess
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
r=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {route,acts} from './flight119.js';
console.log(JSON.stringify({acts,xyz:Array.from({length:2026},(_,i)=>route(i/10))}))
"""]))
colors=['#e89952','#9379d9','#49adbe']
times=[0,42.7,54.3,65.08,75.85,97.47,108.21,140.43,156.63,170,176.8,183.75,189.13,202.56]
kind=[0,2,0,1,0,1,0,1,0,2,0,2,2]
plt.rcParams.update({'text.color':'#fff4d8','font.size':10,'axes.facecolor':'#171421','axes.edgecolor':'#413947','xtick.color':'#bbabbc','ytick.color':'#bbabbc'})
fig,(ax,bx)=plt.subplots(2,1,figsize=(14,6),facecolor='#100f18',sharex=True)
ax.set_title('MY BOY    /    123       •       ALTITUDE ET VOLUMES DOMINANTS',loc='left',pad=19)
for i,col in enumerate(kind):
 for host in (ax,bx):host.axvspan(times[i],times[i+1],color=colors[col],alpha=.3)
for i,(t,end) in enumerate(zip(r['acts'],r['acts'][1:])):
 ax.text(t+1,19,['I  Gorge','II  Rupture','III  Prison','IV  Faille','V  Don','VI  Fuite','VII  Cendres'][i],fontsize=9)
 for host in (ax,bx):host.axvline(t,color='#fff4d8',lw=.8,alpha=.67)
for host,k in [(ax,1),(bx,0)]:
 host.plot([i/10 for i in range(len(r['xyz']))],[v[k] for v in r['xyz']],color='#ffdeae',lw=2)
 host.grid(alpha=.1)
 host.set_xlim(0,202.56)
 host.set_xticks(range(0,201,10))
ax.set_ylim(-85,32)
bx.set_title('DÉPORT LATÉRAL    /    X',loc='left',pad=12)
bx.set_xlabel('Temps du master (s)')
bx.legend(handles=[Patch(color=c,label=t) for c,t in zip(colors,['Conduit','Chambre','Percée / ciel'])],loc='upper right',ncol=3,facecolor='#100f18')
fig.tight_layout()
fig.savefig('docs/myboy/phoenix/123/vol.png',dpi=115)
