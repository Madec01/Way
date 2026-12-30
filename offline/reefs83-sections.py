"""Orthographic projections and y=0 sections of the actual browser poses."""
import json,subprocess
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection,LineCollection
from matplotlib.patches import Circle
import numpy as np

stage = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {poseRig} from './rig.js';
import {motion,ballet,passages} from './cosmos-motion.js';
import fs from 'node:fs';
const read=f=>JSON.parse(fs.readFileSync('tracks/attraction2/'+f+'.json'));
const score=read('tides'), models=read('reefs83');
const result=[];
for(const [name,...times] of passages)for(const [index,t] of times.entries()){
  const m=ballet(motion(score,t),844/390).models.filter(x=>x.name===name)[index];
  result.push({...m,t,pose:[...poseRig(models[name].rigs,m.channels)]});
}
console.log(JSON.stringify(result));
"""]))
out=Path('docs/cosmos83/reefs')
file=Path('tracks/attraction2/reefs83')
models=json.loads(file.with_suffix('.json').read_text())
raw=file.with_suffix('.bin').read_bytes()
metrics=json.loads((out/'bounds.json').read_text())
palette=np.array(['#271e47','#3a3272','#7740b8','#ac76ed','#ee89c6','#dc9e51','#f9dba3','#e1c7d9','#ffe9b6','#91b9ec'])
fig,axes=plt.subplots(2,4,figsize=(15,10.6),facecolor='#100e24')
fig.subplots_adjust(left=.025,right=.975,hspace=.32,wspace=.06,bottom=.087,top=.858)
fig.text(.032,.931,'ATTRACTION 2     /     Les huit traversées',fontsize=24,color='#f4ddbc')
fig.text(.032,.891,'Projection sur XY et coupe horizontale au passage du regard (y = 0).   Les pointillés indiquent le rayon libre garanti.',fontsize=12,color='#beb3df')
for ax,m,measurement in zip(axes.flat,stage,metrics['crossings']):
    info=models[m['name']]
    v=np.ndarray((info['count'],12),np.uint8,raw,info['start'])
    xyz=v[:,:6].copy().view('<i2')*.001
    mat=np.array(m['pose']).reshape(-1,3,4)[v[:,10]]
    pos=(mat[:,:,:3]@xyz[:,:,None]).squeeze(2)+mat[:,:,3]
    assert m['yaw']==0
    pos=pos*m['scale']*[m['mirror'],1,1]+[m['x'],m['y'],0]
    faces=np.frombuffer(raw,'<u2',info['length'],info['start']+12*info['count']).reshape(-1,3)
    tri=pos[faces]
    order=tri[:,:,2].mean(1).argsort()
    colors=palette[v[faces[:,0],9]]
    ax.add_collection(PolyCollection(tri[order,:,:2],facecolors=colors[order],edgecolors='#271e47',linewidths=.095))
    ax.add_patch(Circle((0,0),measurement['guard'],fill=False,edgecolor='#76dcdf',linestyle='--',linewidth=.9))
    ax.plot([-.4,.4],[0,0],color='white',lw=.8)
    ax.plot([0,0],[-.4,.4],color='white',lw=.8)
    segments=[]
    for f in tri[(tri[:,:,1].min(1)<=0)&(tri[:,:,1].max(1)>0)]:
        line=[]
        for a,b in zip(f,np.roll(f,1,axis=0)):
            if (a[1]>0)!=(b[1]>0):
                p=a+(b-a)*a[1]/(a[1]-b[1])
                line.append([p[0],p[2]-11.4])
        segments.append(line)
    ax.add_collection(LineCollection(segments,colors='#e3bdea',linewidths=1))
    ax.plot([0,0],[-13.55,-9.25],lw=1,color='#76dcdf')
    ax.plot([-8.5,8.5],[-11.4,-11.4],lw=.4,color='#5b5383')
    title={'rosette':'Rosace','breach':'Faille','calyx':'Corolle'}[m['name']]
    ax.set_title(f"{title}   ·   {m['t']} s",color='#f4ddbc',fontsize=14)
    ax.text(0,-15.1,'Garde ≥ %.2f u'%(np.floor(100*measurement['guard'])/100),color='#90e1e6',fontsize=11,ha='center')
    ax.set(xlim=(-9,9),ylim=(-15.5,9),aspect='equal')
    ax.axis('off')
fig.text(.032,.031,'Maillages exportés • détail complet • vue orthographique sans éclairage • unité du décor • échelle commune à chaque coupe',fontsize=10,color='#beb3df')
fig.savefig(out/'sections.png',dpi=134)
