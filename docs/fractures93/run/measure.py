from pathlib import Path
import statistics,json,math
base=Path(__file__).resolve().parents[1]
summary=['# Cadence mesurée','',
'Chromium 156 sous Linux, ANGLE et Mesa llvmpipe. Rendu logiciel sur machine partagée de quatre cœurs. Les deux vues jouent simultanément avec le MP3 et les notes en mode Doux. Mesure finale V93 sans encodage, tests ni capture de film simultanés. Ces valeurs ne mesurent ni le GPU Android ni le seul surcoût des modèles.','',
'Le paysage maintient le rendu de référence, le portrait simule une dégradation de budget par cinq appels initiaux de paceFrame. Les entrées sont simulées. Les intervalles entre débuts de rendu sont mesurés après le compte à rebours. Fenêtres de 2 s avant à 4 s après chaque accent. Le tas JS ne comprend pas les ressources graphiques.','',
'|Version|Vue|Instant|Images|i/s|médiane ms|p95 ms|p99 ms|max ms|>16,7 ms|>33,3 ms|triangles médians|appels médians|JS médian ms|tas JS max Mio|',
'|---|---|---|'+'---:|'*12]
for profile in ['wide','light']:
 for v in [92,93]:
    j=json.loads((base/f'playboss1{v}{profile}.json').read_text())
    assert not j['errors'] and j['rows'][-1][0]>146 and j['score'][2]>0
    for t in (0,22.49,70.94,122.15,131.6):
        rows=[r for r in j['rows'] if 0<=r[0]<=147.46 and (not t or t-2<=r[0]<t+4)]
        dt=sorted(r[1] for r in rows)
        med=lambda i:round(statistics.median(r[i] for r in rows),2)
        data=[v,profile,t or 'Tout',len(dt),round(1000/statistics.mean(dt),2),med(1),*[round(dt[math.ceil(q*len(dt))-1],1) for q in [.95,.99,1]],*[sum(x>b for x in dt) for b in (16.7,33.3)],med(3),med(4),med(2),round(max(r[7] for r in rows)/1048576,1)]
        summary.append('| '+' | '.join(str(x) for x in data)+' |')
(base/'mesures.md').write_text('\n'.join(summary)+'\n')
