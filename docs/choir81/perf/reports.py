"""Generate timing evidence from Web Audio runs. Run next to real.cjs captures."""
from pathlib import Path
import math,json,csv
def q(vec,frac):
 return round(sorted(vec)[max(0,math.ceil(frac*len(vec))-1)],3)
def stats(rows):
 d=[r[1] for r in rows]
 def col(i):return [r[i] for r in rows]
 if not d:return ['–']*15
 return [len(rows),round(1000*len(rows)/sum(d),2),q(d,.5),q(d,.95),q(d,.99),round(max(d),2),round(rows[d.index(max(d))][0],3),q(col(2),.5),q(col(2),.95),q(col(3),.5),max(col(3)),q(col(4),.5),max(col(4)),round(max(col(7))/1048576,1),'/'.join(dict.fromkeys(str(r[5])+'×'+str(r[6])+('L' if r[10] else '') for r in rows))]
periods=[('Morceau',0,247.76),('Cour',183.658,247.76),('Grand chœur',193.82,200.3),('Pupitres',202,211),('Révélation',223.18,227.6),('Ibis',229.4,235.9),('Ailes',235.9,241),('Coda',241,247.76)]
output=[];controls={}
for tag,title in [('wide','courant'),('light','compact'),('adaptive','adaptatif')]:
 for edition in [80,81]:
  path=Path(f'play{edition}{tag}.json')
  if not path.exists():continue
  info=json.loads(path.read_text())
  rows=[r for r in info['rows'][1:] if r[1]>0]
  controls[path.name]={**{k:v for k,v in info.items() if k!='rows'},'changes':[[r[0],r[5],r[6],r[10]] for i,r in enumerate(rows) if not i or (r[5:7],r[10])!=(rows[i-1][5:7],rows[i-1][10])],'peakCompile':max(r[8] for r in rows),'played':rows[-1][-1],'last':rows[-1][0]}
  for stage,a,b in periods:
   output.append([edition,title,stage,a,b]+stats([r for r in rows if a<=r[0]<b]))
with open('mesures.csv','w') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['Version','Profil','Séquence','Début (s)','Fin (s)','n','FPS','p50 (ms)','p95 (ms)','p99 (ms)','Max (ms)','Instant pic (s)','Soumission p50 (ms)','Soumission p95 (ms)','Triangles p50','Triangles max','Appels p50','Appels max','Tas max (Mio)','Cibles']); w.writerows(output)
Path('lectures.json').write_text(json.dumps(controls,indent=2))
summary=[r for r in output if r[2] in ('Morceau','Cour')]
Path('table.md').write_text('| Version | Profil | Plage | FPS | p50 / p95 / p99 en ms | Triangles médians | Appels médians |\n|---|---|---|---:|---|---:|---:|\n'+'\n'.join(f'| V{r[0]} | {r[1]} | {r[2]} | {r[6]} | {r[7]} / {r[8]} / {r[9]} | {r[14]} | {r[16]} |' for r in summary))
