"""From the repository root, pass the directory containing capture.cjs frames."""
import json,sys,math,subprocess,shutil
from pathlib import Path
src=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]
rows=['# Défilement mesuré en jeu','', 'Chromium 156, ANGLE Mesa llvmpipe 22.3.6 ou version fournie par le journal brut, 4 CPU partagés. Deux lectures en parallèle. Le coût inclut la concurrence des captures et des autres tâches sur la machine. Un même profil et une même taille sont comparés, avec une charge externe variable. Le temps de rendu CPU mesure la soumission des commandes et non leur exécution GPU. Les compteurs de mémoire couvrent le tas JavaScript. Les dimensions internes sont celles de la dernière image. Les deux valeurs de profil représentent le paysage 568 × 320 et le portrait 320 × 568 forcé en qualité adaptative basse. L’horloge est celle du master décodé. Le précompte est exclu des quantiles.','','| Morceau | Profil | Version | Dernier échantillon s | Images | Méd. ms | p95 | p99 | Max ms | >33,3 ms | Pic ±1 s par repère (ms) | Appels max | Triangles max | Tas max Mo | CPU méd. ms | Prêt ms | Fin px |','|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']
for tr,drops in [('boss1',[22.49,70.94,122.15,131.6])]:
    for prof in ['wide','light']:
        for v in [90,91]:
            name=f'play{tr}{v}{prof}.json'
            shutil.copyfile(src/name,out/name)
            a=json.loads((out/name).read_text())
            assert not a['errors'], a['errors']
            r=[x for x in a['rows'] if 0<=x[0]<=147.45352]
            def q(i,p):
                return round(sorted(x[i] for x in r)[math.ceil(len(r)*p)-1],1)
            peaks=[round(max((x[1] for x in r if abs(x[0]-t)<1),default=0),1) for t in drops]
            data=[tr,prof,f'[V{v}]({name})',round(r[-1][0],2),len(r),q(1,.5),q(1,.95),q(1,.99),q(1,1),sum(x[1]>33.333 for x in r),peaks,q(4,1),round(q(3,1)),round(q(7,1)/1e6,1),q(2,.5),round(a['meta'][0]),str(r[-1][5])+'×'+str(r[-1][6])]
            rows.append('| '+' | '.join(map(str,data))+' |')
(out/'perf.md').write_text(('\n'.join(rows)+'\n').replace('22.3.6 ou version fournie par le journal brut','LLVM 19.1.7'))
with (out/'perf.md').open('a') as report:
    report.write("""
Les pics par repère suivent 22,49, 70,94, 122,15 et 131,6 s. Dans les deux versions les images à plus de 33,3 ms sont majoritaires. Cette machine ne valide donc ni 30 ni 60 images/s. Le profil de charge du système varie entre les deux séries. Aucune extrapolation à un téléphone ne peut en être tirée. Les lectures avec les trois exports V91 sont celles retenues. Une première tentative en cours d’export, où le chargement du pont avait échoué en paysage, a été écartée. La colonne Prêt correspond au temps entre la navigation et la disponibilité du bouton, introduction comprise.

| Version | Profil | Pic de soumission de compilation ou liaison ms | Plus longue image à (s) | Ressources 3D V91 (octets) |
|---|---|---:|---:|---:|
""")
    for v in [90,91]:
        for prof in ['wide','light']:
            data=json.loads((out/f'playboss1{v}{prof}.json').read_text())
            sizes=[a[2] for a in data['assets'] if a[0].endswith('91.bin')]
            if v==91:assert len(sizes)==3 and min(sizes)>0
            samples=[r for r in data['rows'] if 0<=r[0]<=147.453515]
            report.write(f"| {v} | {prof} | {max(r[8] for r in samples):.2f} | {max(samples,key=lambda r:r[1])[0]:.2f} | {sum(sizes)} |\n")
