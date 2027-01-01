# My Boy · budget de rendu du Phénix

Référence 6881768 et deux états du développement V119. Lecture du master dans le jeu Classique, sans automatisation des contacts. Les gestes sont proposés et expirent normalement. Les mesures proviennent des appels requestAnimationFrame pendant le morceau. Aucune capture image par image ne sert à mesurer la fluidité.

Chromium 156.0.8078.79, Linux x86-64, ANGLE (Mesa, llvmpipe (LLVM 19.1.7 256 bits), OpenGL 4.5). Viewport tactile simulé de 480 × 270 pixels CSS, DPR 1, horizon stable, Éclat 85, cache du service worker désactivé. Les profils Éco et Standard partagent le LOD compact. La résolution du rendu 3D est indiquée dans le tableau.

Les intervalles correspondent à deux retours successifs de la fonction de jeu. Ils incluent les retards de planification du navigateur sans imposer de lecture synchrone des pixels. Les appels et triangles comptent les commandes soumises sur le canevas WebGL du niveau, toutes passes et instances comprises. Le HUD 2D et les autres canevas n’entrent pas dans ces compteurs. Le pic mémoire est le tas JavaScript utilisé mesuré par performance.memory, hors mémoire native et GPU. Le premier rendu est mesuré depuis le début de la navigation, avec décodage, chargement, navigation locale et pause automatisée de 600 ms.

| Version | Profil | Buffer | Frames | Avec notes | FPS moyens | Médiane ms | p95 ms | p99 ms | Max ms | Au temps s | Appels moy/max | Triangles moy/max | Tas Mio | 1re image s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| V118 | lite | 558×314 | 1066 | 1011 | 5.23 | 176.7 | 310.7 | 447.4 | 1068.7 | 2.1 | 23.6 / 29 | 111857.3 / 137659 | 64.6 | 10.1 |
| V118 | standard | 558×314 | 609 | 575 | 2.87 | 294.8 | 811.2 | 1285.5 | 1821.3 | 83.3 | 25.6 / 31 | 112895.9 / 137663 | 47.6 | 8.1 |
| V119 | lite | 558×314 | 1372 | 1225 | 6.29 | 115 | 401.4 | 721.7 | 2148.6 | 60.6 | 6.7 / 11 | 36019.2 / 75846 | 28 | 10.6 |
| V119 | standard | 558×314 | 1694 | 1570 | 8.31 | 111.2 | 202.4 | 303.3 | 495.5 | 60.1 | 9.8 / 14 | 41658.1 / 76498 | 22.2 | 8.8 |

## Chargements et ralentissements

Les transferts regroupent les URLs contenant myboy, master compris. Cette sélection exclut les modules partagés et les nouveaux modules portant un autre nom. La dernière colonne indique les trois intervalles les plus longs avec leur temps dans le master.

| Série | Transfert Mio | Fin du dernier chargement s | Après la 1re image | Intervalles ms @ s |
| --- | --- | --- | --- | --- |
| before lite | 16.4 | 8.2 | 0 | 1068.7 @ 2.1, 575.6 @ 71.9, 565.3 @ 149.9 |
| before standard | 16.4 | 5.9 | 0 | 1821.3 @ 83.3, 1503.3 @ 33, 1473 @ 51.4 |
| after lite | 8.2 | 8 | 0 | 2148.6 @ 60.6, 1852.3 @ 52.3, 1290.2 @ 86.1 |
| after standard | 8.2 | 6.4 | 0 | 495.5 @ 60.1, 453.5 @ 86.1, 407.4 @ 145.5 |

## Transitions

Temps de frame en millisecondes au voisinage des repères du master. Chaque cellule donne la médiane, le p95 et le pire intervalle dans les deux secondes de chaque côté du repère.

| Repère s | before lite | before standard | after lite | after standard |
| --- | --- | --- | --- | --- |
| 32.71 | 150.6 / 253.2 / 540.3 | 305.8 / 1503.3 / 1503.3 | 97.7 / 288.7 / 392.5 | 91.6 / 131.8 / 141.9 |
| 42.7 | 156.4 / 246.4 / 368.3 | 568.4 / 888.4 / 888.4 | 193 / 954.5 / 954.5 | 101.2 / 144.5 / 325.8 |
| 65.08 | 201.7 / 358 / 358 | 268.1 / 1285.5 / 1285.5 | 237.6 / 756 / 756 | 110.8 / 169.6 / 234.5 |
| 75.85 | 202.7 / 447.4 / 447.4 | 452 / 916.5 / 916.5 | 576.3 / 1232.3 / 1232.3 | 109.4 / 138.7 / 139.8 |
| 97.47 | 171.1 / 318.5 / 340.4 | 342.1 / 510 / 510 | 190.4 / 583.9 / 583.9 | 142.7 / 215.6 / 258.5 |
| 108.21 | 218.6 / 318.7 / 318.7 | 419.3 / 1034.6 / 1034.6 | 137.2 / 431.1 / 526.5 | 118.5 / 155.2 / 171.7 |
| 119.04 | 179 / 233.2 / 235 | 325.7 / 556.7 / 556.7 | 112.8 / 270.4 / 367.1 | 108 / 149.6 / 340.8 |
| 129.82 | 190.9 / 443.9 / 443.9 | 458.3 / 624.3 / 624.3 | 135.6 / 310.9 / 342.8 | 148.7 / 218.5 / 288.4 |
| 140.43 | 216.4 / 398.1 / 398.1 | 476.5 / 902.3 / 902.3 | 336.8 / 860.2 / 860.2 | 168.1 / 271 / 276.6 |
| 145.45 | 214.5 / 481.5 / 481.5 | 215.9 / 820.3 / 820.3 | 245.4 / 592.5 / 592.5 | 148.2 / 316.6 / 407.4 |
| 162.14 | 167.2 / 278.5 / 282.6 | 212.4 / 442 / 442 | 168.9 / 271.3 / 308.3 | 183.6 / 254.8 / 354.6 |
| 172.97 | 189.3 / 307.9 / 320.4 | 200.1 / 527.8 / 527.8 | 115 / 364.9 / 421 | 114.2 / 167.3 / 238.9 |
| 189.13 | 145.4 / 202 / 291.9 | 293.7 / 766.7 / 766.7 | 77.6 / 136.9 / 268.4 | 126.9 / 141.5 / 155.4 |
| 198.03 | 240.9 / 449.4 / 449.4 | 282.5 / 501 / 501 | 55.9 / 125.4 / 179.6 | 80.7 / 122.9 / 140.9 |

## Variantes

Le test Playwright de développement échantillonne une frappe dans le passage le plus dense de chaque variante. Il appelle le rendu du jeu avec sa partition puis le jugement de Session.press au centre de la cible. Chaque variante combine un des quatre niveaux ou Voyage, une des six configurations Duo, Quad, Flow Solo et une main, et le format complet ou court. La caméra et l’Éclat (20, 85 ou 100) varient en alternance. Ce contrôle ponctuel ne simule pas 240 parties complètes.

| Profil | Fenêtre | Mouvement réduit CSS | Tests | Frappes au centre réussies | Erreurs WebGL |
| --- | --- | --- | --- | --- | --- |
| lite | 390×844 | non | 60 | 60 | 0 |
| standard | 640×360 | non | 60 | 60 | 0 |
| ultra | 480×270 | non | 60 | 60 | 0 |
| auto | 360×740 | oui | 60 | 60 | 0 |

## Installation locale et fonctionnement hors ligne

Premier diagnostic sous forte charge, la V118 a indiqué « Connexion trop lente » pendant que la nouvelle version attendait son activation. La vérification finale du cache limite Mesa à un thread. Les contrôles précédents ont aussi révélé une pochette absente du cache initial et une course entre activation du service worker et mise en cache du master en aperçu autonome. Le service worker précharge désormais la pochette. L’aperçu attend la prise de contrôle du service worker avant le premier téléchargement local.

Deux arbres de fichiers servis successivement à la même adresse permettent de tester le mécanisme de mise à jour. Le score et les deux calibrations sont des valeurs témoins. Le lancement sur cache vide utilise ensuite un nouveau profil navigateur. Les comparaisons après recherche temporelle échantillonnent neuf pixels à chacun des huit repères.

- Version ouverte · V118
- Ressources des chanteuses en cache avant mise à jour · 10
- Démarrage retardé · `{"build":"Version ouverte · V118","dialog":"RIFT Connexion trop lente · V118Installation… Étape 3 sur 3 Continuer avec la version actuelle","open":false,"waiting":"installed"}`
- Nouvelle ouverture après mise à jour retardée
- Version ouverte · V119
- Score et calibrations conservés · `["87123","15","-10"]`
- Ressources des chanteuses après mise à jour · 0
- Version ouverte · V119
- Bibliothèque · `["Boss 1","Attraction 2","Final Battle Drop","My Boy","Robotic Dance Battle"]`
- Partie sur cache vide, score au toucher · 871
- Version ouverte · V119
- Démarrage du jeu hors ligne
- Partie hors ligne avec pause et reprise · My Boy
- Aperçu hors ligne, répétabilité des huit recherches · `{"maxDelta":0,"distinct":8,"error":0}`
- Pause et reprise de l’aperçu
- Ressources locales de l’aperçu autonome · `["/tracks/myboy/cover.webp","/tracks/myboy/poster.jpg","/tracks/myboy/music.mp3","/tracks/myboy/sync.json","/tracks/myboy/basalt.webp","/tracks/myboy/melt.webp","/tracks/myboy/embers.webp","/tracks/myboy/basin119.bin","/tracks/myboy/phoenix-lite.bin","/tracks/myboy/strata119-lite.bin"]`
- Aperçu direct Standard à froid puis rechargement hors ligne
- Deux libérations successives · `{"before":{"geometries":21,"textures":16},"after":{"geometries":0,"textures":0},"children":0}`
- Aucune requête résiduelle ni erreur de script ou de shader
- Nombre de chargements My Boy en erreur · 0
- Nombre d’erreurs JavaScript ou WebGL relevées dans ce contrôle · 0

## Limites

La lecture Éco du nouveau décor a précédé la mise à jour de release.js et affiche encore V118. Ses requêtes vers phoenix-lite.bin et strata119-lite.bin identifient le nouveau rendu. La lecture Standard a utilisé les nouveaux modèles. Les deux mesures ont précédé les dernières retouches visuelles, dont celles de myboy-world.js, horizon119.js, flight119.js et myth119.js. Les mesures sont indicatives. Les lectures en concurrence avec d’autres rendus, particulièrement le nouveau profil Éco, ont connu de longs retards.

Rendu logiciel dans une machine partagée. Les deux séries ne sont pas isolées des autres tâches CPU. Ces chiffres ne prédisent ni les performances GPU ni la latence tactile sur téléphone. Aucun Android physique disponible. Objectifs à vérifier sur appareil, 16,7 ms par image à 60 Hz et 33,3 ms à 30 Hz. Les objets préchargés ne nécessitent pas de téléchargement à chaque événement. Le rapport JSON détaille les demandes de ressources effectuées par le navigateur et les huit intervalles les plus longs.

## Reproduire

Depuis le dépôt, servir séparément la référence Git et la version nouvelle avec deux serveurs HTTP locaux. Exécuter séquentiellement dans un environnement Playwright avec Chromium, écran X11 et accélération Mesa logicielle.

```sh
export DISPLAY=:117 LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=3
mkdir -p /tmp/metrics
node offline/bench119.cjs http://localhost:4818/ /tmp/metrics/before
node offline/bench119.cjs http://localhost:4798/ /tmp/metrics/after
node offline/verify119-variants.cjs http://localhost:4798/ /tmp/metrics/matrix.json
LP_NUM_THREADS=1 node offline/verify119.cjs /tmp/way118 /tmp/metrics/upgrade.json
node offline/verify119.cjs https://madec01.github.io/Way/ /tmp/metrics/live.json
```
