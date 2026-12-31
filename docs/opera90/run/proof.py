"""From the repository root, pass the directory containing capture.cjs frames."""
import json,sys,math,subprocess,shutil
from pathlib import Path
src=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]
def panel(name,frames,cols=2,geometry='568x320'):
    subprocess.run(['montage',*[str(src/f'{v}attraction2{kind}{i}.jpg') for v,kind,i in frames],'-tile',f'{cols}x','-background','#171423','-geometry',geometry+'+2+2',str(out/(name+'.jpg'))],check=True)
panel('comparison',[(v,k,i) for i in [1,4,9,10,11,12,17,19,21,23,24,26] for v,k in [(89,'basewide'),(90,'checkswide')]])
panel('absence',[(90,k,j) for n,i in enumerate([1,4,9,19,24,27]) for k,j in [('emptywide',n),('checkswide',i)]])
panel('portrait',[(90,'denselight',i) for i in [0,5,9,10,11,15,17,19,21,23,24,26]],4,'320x568')
panel('sequence',[(90,'checkswide',i) for i in [0,4,5,6,7,9,10,11,12,15,17,18,19,20,21,23,24,25,26,27]])
for i in range(6):shutil.copyfile(src/f'90attraction2wallwide{i}.jpg',out/f'detail{i}.jpg')
rows=['# Défilement mesuré en jeu','', 'Chromium 156, ANGLE Mesa llvmpipe 22.3.6 ou version fournie par le journal brut, 4 CPU partagés. Deux lectures en parallèle. Le coût inclut la concurrence des captures et des autres tâches sur la machine. Un même profil et une même taille sont comparés, avec une charge externe variable. Le temps de rendu CPU mesure la soumission des commandes et non leur exécution GPU. Les compteurs de mémoire couvrent le tas JavaScript. Les dimensions internes sont celles de la dernière image. Les deux valeurs de profil représentent le paysage 568 × 320 et le portrait 320 × 568 forcé en qualité adaptative basse. L’horloge est celle du master décodé. Le précompte est exclu des quantiles.','','| Morceau | Profil | Version | Dernier échantillon s | Images | Méd. ms | p95 | p99 | Max ms | >33,3 ms | Pic ±1 s par drop (ms) | Appels max | Triangles max | Tas max Mo | CPU méd. ms | Prêt ms | Fin px |','|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']
for tr,drops in [('attraction2',[56.076,103.864,147.968])]:
    for prof in ['wide','light']:
        for v in [89,90]:
            name=f'play{tr}{v}{prof}.json'
            shutil.copyfile(src/name,out/name)
            a=json.loads((out/name).read_text())
            assert not a['errors'], a['errors']
            r=[x for x in a['rows'] if 0<=x[0]<=166.25352]
            def q(i,p):
                return round(sorted(x[i] for x in r)[math.ceil(len(r)*p)-1],1)
            peaks=[round(max((x[1] for x in r if abs(x[0]-t)<1),default=0),1) for t in drops]
            data=[tr,prof,f'[V{v}]({name})',round(r[-1][0],2),len(r),q(1,.5),q(1,.95),q(1,.99),q(1,1),sum(x[1]>33.333 for x in r),peaks,q(4,1),round(q(3,1)),round(q(7,1)/1e6,1),q(2,.5),round(a['meta'][0]),str(r[-1][5])+'×'+str(r[-1][6])]
            rows.append('| '+' | '.join(map(str,data))+' |')
(out/'perf.md').write_text(('\n'.join(rows)+'\n').replace('22.3.6 ou version fournie par le journal brut','LLVM 19.1.7'))
