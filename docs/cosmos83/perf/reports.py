"""Chronométrage Web Audio, à partir de real.cjs. Python 3.10+."""
from pathlib import Path
import math,json,csv

def q(vec,frac):
 return round(sorted(vec)[max(0,math.ceil(frac*len(vec))-1)],3)

def stats(rows):
 d=[r[1] for r in rows]
 def col(i):return [r[i] for r in rows]
 if not d:return ['–']*18
 def percent(threshold):return round(sum(x>threshold for x in d)*100/len(d),2)
 return [len(rows),round(1000*len(rows)/sum(d),2),q(d,.5),q(d,.95),q(d,.99),round(max(d),2),round(rows[d.index(max(d))][0],3),q(col(2),.5),q(col(2),.95),q(col(3),.5),max(col(3)),q(col(4),.5),max(col(4)),round(max(col(7))/1048576,1),'/'.join(dict.fromkeys(str(r[5])+'×'+str(r[6])+('L' if r[10] else '') if r[4] else '–' for r in rows)),percent(16.67),percent(33.33),sum(r[4]>0 for r in rows)]

periods=[('Morceau',0,166.25351474),('Nébuleuse',4,26),('Satellites',30,49),('Conjonction',54,61),('Baie',61,70),('Flanc',70,84),('Suspension',85,96),('Rupture',101,109),('Brèche',109,122),('Réconciliation',123,138),('Floraison',146,153.478),('Pétales',153.478,159),('Jardin',159,166.25351474)]
output=[];controls={}
for tag,title in [('wide','courant'),('light','allégé'),('adaptive','adaptatif')]:
 for edition in [82,83,'83b']:
  path=Path(f'garden83{tag}.json' if edition=='83b' else f'play{edition}{tag}.json')
  if not path.exists():continue
  info=json.loads(path.read_text())
  rows=[r for r in info['rows'][1:] if r[1]>0]
  assert not info['errors'] and rows[-1][0]>=166.25 and (rows[0][0]<159 if edition=='83b' else rows[0][0]<1)
  assert all(r[9]==265 for r in rows)
  if edition==83:assert not info['skipped']
  changes=[]
  for r in rows:
   state=r[5:7]+[r[10]]+r[12:]
   if not changes or changes[-1][1:]!=state:changes.append([r[0]]+state)
  controls[path.name]={**{k:v for k,v in info.items() if k!='rows'},'changes':changes,'peakCompile':max(r[8] for r in rows),'played':rows[-1][11],'last':rows[-1][0], 'wallDuration':sum(r[1] for r in rows)/1000,'masterDuration':rows[-1][0]-info['rows'][0][0]}
  for stage,a,b in (periods[-1:] if edition=='83b' else periods):
   output.append([edition,title,stage,a,b]+stats([r for r in rows if a<=r[0]<b]))
with open('mesures.csv','w') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['Version','Profil','Séquence','Début (s)','Fin (s)','n','FPS','p50 (ms)','p95 (ms)','p99 (ms)','Max (ms)','Instant pic (s)','Soumission p50 (ms)','Soumission p95 (ms)','Triangles p50','Triangles max','Appels p50','Appels max','Tas max (Mio)','Cibles','% > 16.67 ms','% > 33.33 ms','Images avec appels GL']); w.writerows(output)
Path('lectures.json').write_text(json.dumps(controls,indent=2))
summary=[r for r in output if r[2]=='Morceau']
print('| Version | Profil | FPS | p50 / p95 / p99 en ms | Triangles médians | Appels médians | > 33,33 ms |\n|---|---|---:|---|---:|---:|---:|\n'+'\n'.join(f'| V{r[0]} | {r[1]} | {r[6]} | {r[7]} / {r[8]} / {r[9]} | {r[14]} | {r[16]} | {r[21]} % |' for r in summary))
