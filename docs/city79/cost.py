import json,statistics as st
out='../way/docs/city79/mesures.md'
with open(out,'a') as log:
 print("""
## Coût du dessin des groupes articulés

Seconde expérience courte, un navigateur à la fois, sans la suite Node. Instrumentation de [cost.cjs](cost.cjs) sur sept passages à 568 × 320. Deux images avec soumission des lots de modèles et deux avec appels neutralisés, en ordre alterné à ±40 ms. Les transformations CPU, le ciel, les gestes et le reste de la chaîne sont toujours calculés. Lecture bloquante d’un pixel pour finir le travail envoyé. Les colonnes JSON donnent instant, soumission activée, durée de soumission JS, temps total jusqu’à lecture, triangles, appels et erreur WebGL. Ce test inclut les attentes du navigateur, sans isoler finement les composantes du GPU.

Référence | Médiane sans dessin articulé | Médiane complète | Différence des médianes
---|---:|---:|---:""",file=log)
 for ver in [77,79]:
  a=json.load(open(f'cost{ver}.json'))
  assert len(a)==28 and all(q[-1]==0 for q in a)
  x,y=[st.median(v[3] for v in a if v[1]==active) for active in (False,True)]
  print(f'[V{ver}](cost{ver}.json) | {x:.1f} ms | {y:.1f} ms | {y-x:.1f} ms',file=log)
