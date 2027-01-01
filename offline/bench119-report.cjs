// node offline/bench119-report.cjs /workspace/Phoenix/metrics > docs/perf119.md
const {readFileSync}=require('node:fs');
const path=require('node:path');
const dir=process.argv[2];
const read=name=>JSON.parse(readFileSync(path.join(dir,name+'.json')));
const n=x=>Math.round(x*10)/10;
const fmt=(x,k)=>n(x[k]);
const profiles=['lite','standard'];
const reports=['before','after'].flatMap(label=>profiles.map(profile=>({...read(label+'-'+profile),label})));
const log=console.log;
const row=a=>log('| '+a.join(' | ')+' |');
const table=h=>{row(h);row(h.map(()=>'---'))};
log('# My Boy · budget de rendu du Phénix\n');
log('Référence 6881768 et deux états du développement V119. Lecture du master dans le jeu Classique, sans automatisation des contacts. Les gestes sont proposés et expirent normalement. Les mesures proviennent des appels requestAnimationFrame pendant le morceau. Aucune capture image par image ne sert à mesurer la fluidité.\n');
log('Chromium '+reports[0].version+', Linux x86-64, '+reports[0].renderer+'. Viewport tactile simulé de 480 × 270 pixels CSS, DPR 1, horizon stable, Éclat 85, cache du service worker désactivé. Les profils Éco et Standard partagent le LOD compact. La résolution du rendu 3D est indiquée dans le tableau.\n');
log('Les intervalles correspondent à deux retours successifs de la fonction de jeu. Ils incluent les retards de planification du navigateur sans imposer de lecture synchrone des pixels. Les appels et triangles comptent les commandes soumises sur le canevas WebGL du niveau, toutes passes et instances comprises. Le HUD 2D et les autres canevas n’entrent pas dans ces compteurs. Le pic mémoire est le tas JavaScript utilisé mesuré par performance.memory, hors mémoire native et GPU. Le premier rendu est mesuré depuis le début de la navigation, avec décodage, chargement, navigation locale et pause automatisée de 600 ms.\n');
table(['Version','Profil','Buffer','Frames','Avec notes','FPS moyens','Médiane ms','p95 ms','p99 ms','Max ms','Au temps s','Appels moy/max','Triangles moy/max','Tas Mio','1re image s']);
for(const r of reports){
 const t=r.total;
 row([r.label==='before'?'V118':'V119',r.profile,r.buffer.join('×'),t.frames,t.withNotes,t.fps,t.median,t.p95,t.p99,t.worst,n(t.worstAt),n(t.callsMean)+' / '+t.callsMax,n(t.trianglesMean)+' / '+t.trianglesMax,n(t.heapMB),n(r.firstFrameMs/1000)]);
}

log('\n## Chargements et ralentissements\n');
log('Les transferts regroupent les URLs contenant myboy, master compris. Cette sélection exclut les modules partagés et les nouveaux modules portant un autre nom. La dernière colonne indique les trois intervalles les plus longs avec leur temps dans le master.\n');
table(['Série','Transfert Mio','Fin du dernier chargement s','Après la 1re image','Intervalles ms @ s']);
for(const r of reports){
 const ends=r.fetches.map(i=>i[1]+i[3]);
 row([r.label+' '+r.profile,n(r.fetches.reduce((s,i)=>s+i[2],0)/1048576),n(Math.max(...ends)/1000),ends.filter(t=>t>r.firstFrameMs).length,r.slowest.slice(0,3).map(i=>n(i.dt)+' @ '+n(i.t)).join(', ')]);
}
log('\n## Transitions\n');
log('Temps de frame en millisecondes au voisinage des repères du master. Chaque cellule donne la médiane, le p95 et le pire intervalle dans les deux secondes de chaque côté du repère.\n');
table(['Repère s',...reports.map(r=>r.label+' '+r.profile)]);
for(let i=0;i<reports[0].ranges.length;i++)row([reports[0].ranges[i].at,...reports.map(r=>['median','p95','worst'].map(k=>fmt(r.ranges[i],k)).join(' / '))]);

log('\n## Variantes\n');
const matrix=read('matrix');
log('Le test Playwright de développement échantillonne une frappe dans le passage le plus dense de chaque variante. Il appelle le rendu du jeu avec sa partition puis le jugement de Session.press au centre de la cible. Chaque variante combine un des quatre niveaux ou Voyage, une des six configurations Duo, Quad, Flow Solo et une main, et le format complet ou court. La caméra et l’Éclat (20, 85 ou 100) varient en alternance. Ce contrôle ponctuel ne simule pas 240 parties complètes.\n');
table(['Profil','Fenêtre','Mouvement réduit CSS','Tests','Frappes au centre réussies','Erreurs WebGL']);
for(const r of matrix.runs)row([r.profile,r.w+'×'+r.h,r.reduced?'oui':'non',r.results.length,r.results.filter(x=>x.value===1).length,r.results.filter(x=>x.glError!==0).length]);
if(require('node:fs').existsSync(path.join(dir,'upgrade.json'))){
 const upgrade=read('upgrade');
 log('\n## Installation locale et fonctionnement hors ligne\n');
 log('Premier diagnostic sous forte charge, la V118 a indiqué « Connexion trop lente » pendant que la nouvelle version attendait son activation. La vérification finale du cache limite Mesa à un thread. Les contrôles précédents ont aussi révélé une pochette absente du cache initial et une course entre activation du service worker et mise en cache du master en aperçu autonome. Le service worker précharge désormais la pochette. L’aperçu attend la prise de contrôle du service worker avant le premier téléchargement local.\n');
 log('Deux arbres de fichiers servis successivement à la même adresse permettent de tester le mécanisme de mise à jour. Le score et les deux calibrations sont des valeurs témoins. Le lancement sur cache vide utilise ensuite un nouveau profil navigateur. Les comparaisons après recherche temporelle échantillonnent neuf pixels à chacun des huit repères.\n');
 const translations={
  'Cold preview cached assets':'Ressources locales de l’aperçu autonome',
  'Delayed start':'Démarrage retardé',
  'Second launch to check for delayed upgrade':'Nouvelle ouverture après mise à jour retardée',
  'Offline game launch':'Démarrage du jeu hors ligne',
  'Archived cast cached':'Ressources des chanteuses en cache avant mise à jour',
  'Archived cast after upgrade':'Ressources des chanteuses après mise à jour',
  'Upgrade, best score and calibration':'Score et calibrations conservés',
  'Library':'Bibliothèque',
  'Cold game, touch score':'Partie sur cache vide, score au toucher',
  'Game, pause & resume':'Partie hors ligne avec pause et reprise',
  'Offline preview, eight seeks, repeated pixels':'Aperçu hors ligne, répétabilité des huit recherches',
  'Preview playback pause/resume':'Pause et reprise de l’aperçu',
  'Cold preview, standard, direct offline reload':'Aperçu direct Standard à froid puis rechargement hors ligne',
  'Unload called twice':'Deux libérations successives',
  'No retired assets requested, no script/shader errors':'Aucune requête résiduelle ni erreur de script ou de shader',
 };
 for(const [check,...args] of upgrade.checks){
   const metrics=args.map(x=>typeof x==='object'?'\x60'+JSON.stringify(x)+'\x60':x).join(' ');
   log('- '+(translations[check]??check)+(metrics?' · '+metrics:''));
 }
 log('- Nombre de chargements My Boy en erreur · '+upgrade.failed.length);
 log('- Nombre d’erreurs JavaScript ou WebGL relevées dans ce contrôle · '+upgrade.errors.length);
}
log('\n## Limites\n');
log('La lecture Éco du nouveau décor a précédé la mise à jour de release.js et affiche encore V118. Ses requêtes vers phoenix-lite.bin et strata119-lite.bin identifient le nouveau rendu. La lecture Standard a utilisé les nouveaux modèles. Les deux mesures ont précédé les dernières retouches visuelles, dont celles de myboy-world.js, horizon119.js, flight119.js et myth119.js. Les mesures sont indicatives. Les lectures en concurrence avec d’autres rendus, particulièrement le nouveau profil Éco, ont connu de longs retards.\n');
log('Rendu logiciel dans une machine partagée. Les deux séries ne sont pas isolées des autres tâches CPU. Ces chiffres ne prédisent ni les performances GPU ni la latence tactile sur téléphone. Aucun Android physique disponible. Objectifs à vérifier sur appareil, 16,7 ms par image à 60 Hz et 33,3 ms à 30 Hz. Les objets préchargés ne nécessitent pas de téléchargement à chaque événement. Le rapport JSON détaille les demandes de ressources effectuées par le navigateur et les huit intervalles les plus longs.\n');
log('## Reproduire\n');
log('Depuis le dépôt, servir séparément la référence Git et la version nouvelle avec deux serveurs HTTP locaux. Exécuter séquentiellement dans un environnement Playwright avec Chromium, écran X11 et accélération Mesa logicielle.\n');
log('```sh\nexport DISPLAY=:117 LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=3\nmkdir -p /tmp/metrics\nnode offline/bench119.cjs http://localhost:4818/ /tmp/metrics/before\nnode offline/bench119.cjs http://localhost:4798/ /tmp/metrics/after\nnode offline/verify119-variants.cjs http://localhost:4798/ /tmp/metrics/matrix.json\nLP_NUM_THREADS=1 node offline/verify119.cjs /tmp/way118 /tmp/metrics/upgrade.json\nnode offline/verify119.cjs https://madec01.github.io/Way/ /tmp/metrics/live.json\n```');
