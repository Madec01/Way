from pathlib import Path
import math,json,statistics as st,csv
a=Path('.')
dest=Path('../way/docs/city79')
names={'wide':'3D · paysage','light':'3D allégée · portrait','adaptive':'Adaptatif · portrait'}
windows=[(0,160),(18,27),(65,76),(85,94),(118,126),(127,136)]
def p(v,q):
 return sorted(v)[math.ceil(len(v)*q)-1]
r=[]
for mode in names:
 for v,path in [('77',a),('étude',a/'first'),('79',a)]:
  f=path/f"play{'77' if v=='77' else '79'}{mode}.json"
  obj=json.loads(f.read_text())
  rows=obj['rows']
  print(v,mode,round(rows[0][0],2),round(rows[-1][0],2),len(rows))
  assert rows[-1][0]>=147.45 and rows[0][0]<6 and all(s[9]==177 for s in rows)
  raw=dest/('draft'+mode+'.json' if v=='étude' else f.name)
  raw.write_text(json.dumps(obj,ensure_ascii=False,indent=1))
  for lo,hi in windows:
   ss=[s for s in rows[1:] if lo<=s[0]<hi]
   if not ss:continue
   t,dt,cpu,tri,draw,w,h,mem,comp,n=list(zip(*ss))
   r.append([mode,v,lo,hi,len(t),round(1000/st.mean(dt),2),round(st.median(dt)),round(p(dt,.95)),round(p(dt,.99)),round(st.median(cpu),1),round(p(cpu,.95)),*[round(sum(f>d for f in dt)*100/len(dt),1) for d in [16.67,33.33]],round(max(dt)),round(t[dt.index(max(dt))],2),round(st.mean(tri)),max(tri),round(st.mean(draw),1),max(draw),round(max(mem)/1e6,1),round(max(comp),2),round(obj['meta'][0]),' / '.join(dict.fromkeys(f'{x}×{y}' for x,y in zip(w,h)))])
with open(dest/'mesures.csv','w') as f:
 out=csv.writer(f,lineterminator='\n')
 out.writerow(['profil','version','début s','fin borne s','n','FPS','p50 ms','p95 ms','p99 ms','CPU soumission médiane ms','p95 soumission ms','%>16.67','%>33.33','pire ms','à s','triangles moy','max tri','draws moy','max draws','tas JS max Mo','appel compile max ms','prêt ms','pixels internes'])
 out.writerows(r)
with open(dest/'mesures.md','w') as f:
 print("""# Temps de rendu • Boss 1
Chromium 156 sous Linux x86-64, ANGLE Vulkan SwiftShader sur CPU, Xeon Platinum 8573C, quatre processeurs, sans GPU physique exposé. **Fluidité Android sur appareil réel non vérifiée**.

Trois navigateurs isolés lancés ensemble pour chaque version avec la suite de tests Node en parallèle. Ils se partagent la machine. Aucune capture pendant les mesures. Boss 1 complet, MP3 décodé en Web Audio, Normal Quad (177 gestes), caméra douce et réaction normale. Départ tactile sans intervention ultérieure. Le profil courant 568 × 320 désactive le déclassement par paceFrame, le profil compact 320 × 568 le préactive, le troisième laisse le jeu décider en 320 × 568. La résolution interne reste adaptative. [Harnais](real.cjs) et [détail par fenêtre, seuils et mémoire](mesures.csv). Ligne globale jusqu’au dernier appel, première mesure sans intervalle exclue.

Profil | Version | Images/s | p50 / p95 / p99 ms | Rendu médian ms | Triangles moyens | Appels moyens | Pixels internes
---|---|---:|---|---:|---:|---:|---""",file=f)
 for row in r:
  if row[2]:continue
  print(names[row[0]],row[1],row[5],'/'.join(map(str,row[6:9])),row[9],row[15],row[17],row[-1],sep=' | ',file=f)
 print("""
Les fichiers play*.json et draft*.json consignent dans l’ordre temps maître, intervalle, durée JS de render y compris attente du pilote, triangles, appels de dessin, largeur, hauteur, tas JS estimé, durée maximale d’appel compilation/liaison et nombre de gestes. Les durées GPU, mémoire du pilote, compilation asynchrone et thermiques restent inconnues. Fenêtres autour des deux drops, du pont, de l’entrée au cœur et du passage. Trop peu d’images par fenêtre pour extrapoler à un écran 60 Hz.

La première étude soumettait même des modules noyés dans le brouillard. Reprise avec silhouettes simplifiées à distance, élimination des groupes avant pose et retrait d’un socle en double. Les changements de complexité sont mesurables. Le coût exact de chaque primitive ne l’est pas ici. L’objectif de 16,67 ms reste hors d’atteinte sur cette machine logicielle.""",file=f)
