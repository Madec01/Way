from pathlib import Path
import statistics,json,math
base=Path(__file__).resolve().parents[1]
def med(rows,i):
    return round(statistics.median(r[i] for r in rows),2)
summary=['# Temps d’image mesurés', '',
'Chromium 156 sous Linux, ANGLE et Mesa llvmpipe. Les deux vues jouent simultanément avec le MP3 et les notes, sur la même machine virtuelle à quatre cœurs. Profils du banc V90 repris sans modification. Ce sont des rendus logiciels avec instrumentation. La charge système peut varier entre les deux séries. La mesure inclut le coût des autres tâches sur cette machine. Elle ne prédit pas la cadence sur GPU mobile.','',
'Le profil paysage maintient le rendu de référence, le portrait simule une dégradation de budget par cinq appels initiaux de paceFrame. Le mode auto reste sélectionné dans les préférences. Les entrées de jeu sont rejouées par le banc. Les intervalles sont mesurés entre débuts de rendu après le compte à rebours. La moyenne en images par seconde est calculée sur la somme des intervalles. Les fenêtres couvrent les 2 secondes avant et les 4 secondes après chaque drop.', '',
'| Version | Vue | Zone | Images | i/s | médiane ms | p95 ms | triangles médians | appels médians | JS médian ms |',
'|---|---|---|---:|---:|---:|---:|---:|---:|---:|']
for profile in ['wide','light']:
    for v in [90,92]:
        j=json.loads((base/f'playattraction2{v}{profile}.json').read_text())
        assert not j['errors'] and j['rows'][-1][0]>166 and j['score'][2]>0
        for t in (0,56.076,103.864,147.968):
            rows=[r for r in j['rows'] if 0<=r[0]<=166.1 and (not t or t-2<=r[0]<t+4)]
            dt=sorted(r[1] for r in rows)
            summary.append('| '+' | '.join(str(x) for x in [v,profile,t or 'Tout',len(dt),round(1000/statistics.mean(dt),2),med(rows,1),round(dt[math.ceil(.95*len(dt))-1],1),med(rows,3),med(rows,4),med(rows,2)])+' |')
(base/'mesures.md').write_text('\n'.join(summary)+'\n')
