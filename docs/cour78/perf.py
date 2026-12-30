from pathlib import Path
import math,json,statistics as st,csv
a=Path('../app78')
dest=Path('docs/cour78')
names={'wide':'3D · paysage','light':'3D allégée · portrait','adaptive':'Adaptatif · portrait'}
windows=[(0,249)]+[(t-3,t+3) for t in (63.658,104.904,134.66,183.658,194.248,223.808)]+[(227.6,241),(241,248)]
def p(v,q):
 return sorted(v)[math.ceil(len(v)*q)-1]
r=[]
for mode in names:
 for v in ['76','78']:
  obj=json.loads((a/f'play{v}{mode}.json').read_text())
  rows=obj['rows']
  print(v,mode,rows[0][0],rows[-1][0],len(rows))
  assert rows[-1][0]>=247.75 and rows[0][0]<5 and all(s[9]==347 for s in rows)
  raw=dest/f'play{v}{mode}.json'
  raw.write_text(json.dumps(obj,ensure_ascii=False,indent=1))
  for lo,hi in windows:
   ss=[s for s in rows[1:] if lo<=s[0]<hi]
   if not ss:continue
   t,dt,cpu,tri,draw,w,h,mem,comp,n=list(zip(*ss))
   r.append([mode,v,lo,hi,len(t),round(1000/st.mean(dt),2),round(st.median(dt)),round(p(dt,.95)),round(p(dt,.99)),round(st.median(cpu),1),round(p(cpu,.95)),sum(f>50 for f in dt),round(st.mean(tri)),max(tri),round(st.mean(draw),1),max(draw),round(max(mem)/1e6,1),round(max(comp),2),round(obj['meta'][0]),' / '.join(dict.fromkeys(f'{x}×{y}' for x,y in zip(w,h)))])
with open(dest/'mesures.csv','w') as f:
 out=csv.writer(f)
 out.writerow(['profil','version','début s','fin s','n','FPS','p50 ms','p95 ms','p99 ms','CPU soumission médiane ms','p95 soumission ms','>50ms','triangles moy','max tri','draws moy','max draws','tas JS max Mo','appel compile max ms','prêt ms','pixels internes'])
 out.writerows(r)
with open(dest/'mesures.md','w') as f:
 print('''# Lectures intégrales

Chromium 156 sous Linux x86-64, ANGLE Vulkan SwiftShader, Xeon Platinum 8573C, quota de quatre processeurs, sans périphérique GPU exposé. **Fluidité Android sur appareil réel non vérifiée**.

Pour chaque version, trois navigateurs isolés sont lancés ensemble sur la même machine. Les trois profils se disputent donc le processeur. Les vidéos sont produites séparément. V76 puis V78. Même master MP3 décodé en Web Audio, même page et session Normal Duo (347 gestes), caméra douce et éclat 85, sans intervention pendant la partie pour un scénario reproductible. Chaque partition se termine malgré les gestes manqués. L’instrumentation locale en mémoire chronomètre la fonction render dans rift.js. Le profil 3D courant suspend le déclassement par paceFrame, le profil allégé le préactive, le troisième laisse le jeu décider. La régulation interne de résolution reste active. Voir real.cjs.

Les millisecondes p50, p95 et p99 séparent les appels de rendu consécutifs, première image exclue. La durée de soumission JS englobe les blocages du pilote, ce n’est ni un compteur matériel CPU ni un temps GPU. Temps GPU indisponible. Le maximum de compileShader/linkProgram borne les appels côté JavaScript, sans le coût différé du pilote. Le délai de disponibilité est mesuré depuis la navigation jusqu’au bouton actif. Le tas JS de performance.memory est approximatif, hors mémoire native et GPU. Les sommes de triangles incluent les instances. Les appels et triangles comptent les passes du fond WebGL, hors Canvas 2D. Les fenêtres sont affectées selon le temps musical de fin d’intervalle. Les faibles effectifs rendent les centiles locaux fragiles.

Détail dans [mesures.csv](mesures.csv). Dans chaque fichier play*.json, les colonnes de rows suivent cet ordre : temps du master, intervalle, durée JS, triangles, appels, largeur, hauteur, tas JS en octets, maximum cumulé de compilation, nombre de gestes. Les premières lignes peuvent précéder le zéro du master. Les durées de chargement des scripts et des assets sont dans assets.
''',file=f)
 for lo,hi in windows:
  print(f'\n## {lo:.3f} à {hi:.3f} s\n\n| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|',file=f)
  for line in r:
   if line[2]!=lo:continue
   print('| '+' | '.join(str(x) for x in [names[line[0]],line[1],*line[4:10],line[11],line[12],line[14],line[16],line[-1]])+' |',file=f)
