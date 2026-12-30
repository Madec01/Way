"""From the repository root, pass the directory containing capture.cjs frames."""
import json,sys,math,subprocess,shutil
from pathlib import Path
src=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]
def compare(track,times,starts):
    frames=[]
    for t in times:
        i=next(i*20+t-a for i,a in enumerate(starts) if a<=t<a+20)
        frames += [str(src/f'88{track}beforewide{i}.jpg'),str(src/f'89{track}moviewide{t*8}.jpg')]
    subprocess.run(['montage',*frames,'-tile','2x','-background','#171423','-geometry','568x320+2+2',str(out/(track+'.jpg'))],check=True)
compare('boss1',[20,40,70,100,125],[14,35,63,93,115])
compare('attraction2',[40,52,70,107,151],[39,65,90,137])
for tr in ['attraction2','boss1']:
    indexes=[2,4,6,7,10,11] if tr=='attraction2' else [2,3,6,9,11,13]
    subprocess.run(['montage',*[str(src/f'89{tr}denselight{i}.jpg') for i in indexes],'-tile','3x','-geometry','320x568+1+1',str(out/(tr+'-portrait.jpg'))],check=True)
rows=['# Défilement mesuré en jeu','', 'Chromium 156, ANGLE Mesa llvmpipe 22.3.6 ou version fournie par le journal brut, 4 CPU partagés. Quatre lectures en parallèle. Le coût inclut la concurrence des captures et des autres tâches sur la machine. Un même profil et une même taille sont comparés, avec une charge externe variable. Le temps de rendu CPU mesure la soumission des commandes et non leur exécution GPU. Les compteurs de mémoire couvrent le tas JavaScript. Les dimensions internes sont celles de la dernière image. Les deux valeurs de profil représentent le paysage 568 × 320 et le portrait 320 × 568 forcé en qualité adaptative basse. L’horloge est celle du master décodé. Le précompte est exclu des quantiles.','','| Morceau | Profil | Version | Fin s | Images | Méd. ms | p95 | p99 | >33,3 ms | Pic ±1 s par drop (ms) | Appels max | Triangles max | Tas max Mo | CPU méd. ms | Prêt ms | Fin px |','|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']
for tr,drops in [('boss1',[22.49,122.15]),('attraction2',[56.076,103.864,147.968])]:
    for prof in ['wide','light']:
        for v in [88,89]:
            name=f'play{tr}{v}{prof}.json'
            shutil.copyfile(src/name,out/name)
            a=json.loads((out/name).read_text())
            assert not a['errors'], a['errors']
            r=[x for x in a['rows'] if x[0]>=0]
            def q(i,p):
                return round(sorted(x[i] for x in r)[math.ceil(len(r)*p)-1],1)
            peaks=[round(max((x[1] for x in r if abs(x[0]-t)<1),default=0),1) for t in drops]
            data=[tr,prof,f'[V{v}]({name})',round(r[-1][0],2),len(r),q(1,.5),q(1,.95),q(1,.99),sum(x[1]>33.333 for x in r),peaks,q(4,1),round(q(3,1)),round(q(7,1)/1e6,1),q(2,.5),round(a['meta'][0]),str(r[-1][5])+'×'+str(r[-1][6])]
            rows.append('| '+' | '.join(map(str,data))+' |')
(out/'perf.md').write_text(('\n'.join(rows)+'\n').replace('22.3.6 ou version fournie par le journal brut','LLVM 19.1.7'))
