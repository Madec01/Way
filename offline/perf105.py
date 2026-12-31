"""Summarize actual frame intervals between WebGL submissions on Classic."""
from pathlib import Path
import math,json
root=Path(__file__).resolve().parents[1]/'docs/myboy/v105'
print("""# Relevés Chromium 156.0.8078.79

Linux, Xvfb et Mesa logiciel, Chromium tactile simulé 640 × 360, 1 thread llvmpipe par navigateur, Classique Normal Quad, horizon stable, master complet sans entrées. Chaque ligne des fichiers JSON contient le temps du morceau, performance.now en ms, triangles, appels et octets du tas JS Chromium. Les mesures de temps séparent deux soumissions WebGL. Elles incluent l'attente de rendu, le jeu et la contention CPU. Pas de chronomètre GPU, de mesure du processus complet ni d'Android connecté.

Les deux qualités tournaient en parallèle. Le serveur à quatre cœurs partageait sa charge avec des exports et des tests, surtout en V105. La traversée V105 a précédé le rééchantillonnage de la mèche en arche, les ultimes ajustements de cadrage et la libération mémoire au changement de titre. Ces passages établissent les volumes dessinés et la cadence observée, sans permettre d'attribuer le ralentissement à la seule scène. Les fenêtres couvrent ±2 s de master. Un tiret indique un échantillonnage insuffisant.

|Version|Qualité|Centre (s)|N|i/s|p50 ms|p95|p99|>33 ms|Triangles max.|Appels max.|JS Mio max.|
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|""")
for build,port in [(104,4805),(105,4798)]:
 for q in ['auto','lite']:
  f=str(port)+q+'.json'
  a=json.loads((root/f).read_text())
  for center in [None,32.71,75.85,108.21,162.14]:
   rows=[(r,r[1]-prior[1]) for prior,r in zip(a,a[1:]) if r[0]>0 and (center is None or abs(r[0]-center)<=2)]
   d=sorted(t for _,t in rows)
   stats=['–']*8
   if d:
    stats=[round(1000*len(d)/sum(d),2),*[round(d[math.ceil(k*len(d))-1],1) for k in [.5,.95,.99]],sum(x>33 for x in d),*[max(r[k] for r,_ in rows) for k in [2,3]],round(max(r[4] for r,_ in rows)/1048576,1)]
   print('|'.join(map(str,['',build,f'[{q}]({f})',center or 'Tout',len(d),*stats,''])))
