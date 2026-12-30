# Attraction 2 · Contrôles techniques

## Données jouées et records

[Inventaire de départ](v82.json) · [Inventaire final](v83.json) · [Résultat des comparaisons](comparison.json)

Dans `rift.js`, `loadTrack()` vérifie le SHA-256 du MP3, le décode et appelle `generated()`. Pour ces trois titres et les cinq pages demandées, la route lit le cadre `voyage.rift.json` et le livre `voices.json`. Dans `boss1.js`, `instrumentalArrangement()` reprend les tableaux `notes` et `soloNotes` de la page, avec sa variante ou sa difficulté. Le jeu choisit ensuite le tableau selon Solo, appelle `Session` avec la main ou le zonage, applique `fitThumbs` et marque les résonances. Les anciens fichiers autonomes, archives, variantes, analyses, instruments, `performance.json`, `flow-lines.json` et les sources partagées restent dans l’inventaire. Les sept exports de décor figurent séparément dans la comparaison. Le contrôle échoue en cas d’ajout imprévu, retrait, renommage ou modification d’une partition.

Le master mesuré sur les octets porte le SHA-256 `534f0413bb523e3d3b63fc6d070c16793d99698a545afee877d75c81dbf5b75c`. La durée de jeu est de 166,25351473922902 s à 130,5767 BPM, pour un flux MP3 de 166,296 s.

[Sessions V82](sessions82.json) · [Sessions V83](sessions83.json) · [Banc de relecture](actual.cjs)

Un profil Chromium vierge par version, en 455 × 265, caméra fixe, animations réduites, décor léger. Les commandes de test sont exposées par le serveur local en mémoire. Les quinze structures chargées, les gestes dans leur ordre d’origine, les Flow et tous leurs points, les événements, les entrées de session adaptées aux mains et les jugements de fin sont sérialisés par JSON.stringify et condensés en SHA-256. Le banc compare les notes avant et après six rendus sans intervention du joueur, puis la partition après les sessions. Il ne soustrait aucun champ des notes. Il compare séparément les mutations normales consécutives aux entrées.

Les trois titres du menu ont chacun cinq pages, six combinaisons de contrôles et trois portées du pouce. Duo et Solo sont testés en deux zones et Quad. Les options gauche et droite imposent Solo. La relecture accélérée de chaque partition complète passe par les méthodes de Session avec pressions, déplacements et relâchements, décalages de −80, 0 et +136 ms et une omission tous les onze gestes. L’horloge d’énergie suit les événements et les retours sensoriels sont neutralisés pour cette comparaison. Chaque clé reçoit 123456, la valeur affichée est contrôlée, le rapport de partie écrit réellement le meilleur résultat et le stockage est relu après actualisation. Les trois portées partagent leur clé.

Les 270 sessions et les 90 records relus donnent une empreinte commune aux deux versions, `ab68e65c10ec5eaba133e9430760d29e0904ab0ae2df7abd511f972ead5ba639`. La comparaison porte notamment sur les résultats ci-dessous, obtenus avec deux zones et portée courte.

| Page | Duo | Solo | Score Duo | Score Solo |
|---|---:|---:|---:|---:|
| Accessible | 140 | 135 | 152 506 | 151 968 |
| Normal | 265 | 243 | 342 491 | 318 903 |
| Expert | 343 | 309 | 354 593 | 320 859 |
| RIFT | 476 | 426 | 495 186 | 450 315 |
| Voyage | 201 | 151 | 232 220 | 175 482 |

[Contrôle WebGL des pages](pages.json). Les 90 combinaisons d’Attraction sont aussi chargées avec le vrai moteur 3D de la première V83. Chaque cas est rendu au même instant en 320 × 568 courant puis en 568 × 320 compact. Le temps varie d’un cas à l’autre sur quinze points du morceau. Les deux valeurs de samples comptent les appels indexés. Les gestes restent identiques après les deux rendus et leur empreinte initiale correspond à la V82. Ce test n’injecte aucune entrée.

## Performances

Fluidité Android sur appareil réel non vérifiée. Le serveur Linux x86-64 dispose d’un quota de quatre cœurs Xeon Platinum 8573C et de 16 Gio. Chromium 156 sans fenêtre utilise ANGLE, Mesa llvmpipe LLVM 19.1.7, deux fils par moteur de rendu. C’est du rendu logiciel. Les trois navigateurs concurrents partagent le quota avec les autres travaux de la machine. Les valeurs sont sensibles à cette charge.

[Mesures par fenêtre](mesures.csv) · [Changements de qualité et chargement](lectures.json) · [Banc de jeu](real.cjs) · [Anomalie initiale](incident82.txt)

Les parties tournent dans le jeu, avec Web Audio, le master et les 265 gestes de Normal, Quad Duo, caméra douce. Les entrées horodatées sont injectées dans Session à chaque image disponible. Le banc de jeu n’enregistre aucune vidéo. Les captures sont produites dans d’autres processus. La V82 d’origine échouait en 3D et en panorama sur les percussions sans côté de caisse claire. Pour obtenir une mesure intégrale, le banc ignore uniquement l’appel de halo dont l’abscisse n’est pas finie en V82. Le champ `skipped` en donne le nombre. La candidate fonctionne sans cette protection.

Le profil courant est en 568 × 320 avec le passage au panorama désactivé. Les profils allégé et automatique sont en 320 × 568. Le premier amorce la détection de lenteur au lancement, le second laisse agir la régulation du jeu. Le budget interne de pixels reste adaptatif dans les trois cas. Les lectures avec allègement V82 utilisent un panorama 2D dès que le seuil est franchi. Le CSV indique le nombre d’images ayant émis des appels WebGL. Un tiret dénote leur absence et L le rendu compact.

| Version | Profil | FPS | p50 / p95 / p99 en ms | Triangles médians | Appels médians | > 33,33 ms |
|---|---|---:|---|---:|---:|---:|
| V82 | courant | 1,61 | 460,7 / 1114,4 / 7968,1 | 11101 | 5 | 100,0 % |
| V83 | courant | 2,89 | 275,6 / 795 / 1486,2 | 33642 | 13 | 99,83 % |
| V82 | allégé | 2,2 | 315,3 / 876,2 / 2007 | 0 | 0 | 98,79 % |
| V83 | allégé | 4,08 | 176,2 / 561,2 / 1074,9 | 19462 | 13 | 100,0 % |
| V82 | adaptatif | 2,19 | 372,4 / 866,5 / 1871,4 | 0 | 0 | 100,0 % |
| V83 | adaptatif | 4,2 | 192 / 513,3 / 886,9 | 19462 | 13 | 99,88 % |

**Les 60 FPS ne sont atteints sur aucun profil dans ces conditions.** Le temps mural entre la première et la dernière image atteint 225,7 à 226,5 s en V82 et 196,3 à 199,3 s en V83, pour 167,7 à 167,9 s de jeu avec le décompte. L’horloge Web Audio a progressé plus lentement que l’horloge murale sous cette charge. Ces lectures ne démontrent ni stabilité audio ni gain de performance reproductible. Les 1 102 entrées suivent les mêmes horodatages du morceau. Le nombre et l’instant des appels intermédiaires à tick dépendent de la cadence, ce qui donne des scores différents pendant ce test sous charge. L’identité des jugements à appels identiques est vérifiée séparément par les 270 relectures.

Le profil automatique V83 bascule en compact à 2,087 s. La 3D est présente sur les 834 images mesurées de ce profil et les 798 images allégées. En courant, la résolution diminue de 568 × 320 à 448 × 252 à 10,780 s. Sur 573 images, 572 émettent des appels WebGL. À 11,607 s le temps musical a avancé de 11,6 ms, sous le seuil de réutilisation de 14 ms de voyage.js. La V82 avait cessé d’émettre des appels WebGL en automatique dès 4,531 s.

Les FPS mesurent la fréquence des appels de rendu du jeu entre 0 et 166,2535 s. Chaque intervalle est affecté à son image d’arrivée. La colonne soumission contient le temps mural passé dans render(), y compris les blocages éventuels du pilote. Les triangles sont comptés après instanciation. Le pic mémoire est le tas JS accessible, sans estimation de la mémoire vidéo ou audio native. Les pics de compilation couvrent la soumission des shaders, sans attendre la fin d’une compilation différée.

Dans les fichiers `play*.json`, une ligne contient, dans l’ordre, le temps de jeu en secondes, l’intervalle entre deux débuts de rendu en ms, le temps de soumission en ms, les triangles, les appels WebGL, la largeur et la hauteur WebGL, le tas JS en octets, le maximum cumulé de compilation et liaison en ms, le nombre de notes, le drapeau compact, le nombre d’entrées injectées, le seuil de ralentissement franchi, le budget de pixels et le drapeau de réduction des effets 2D. Dans `lectures.json`, `changes` donne le temps, la largeur, la hauteur, le drapeau compact et les trois derniers paramètres. Les dimensions WebGL précédentes restent en mémoire quand le rendu passe sur le canevas 2D. `meta` indique le délai avant le lancement en ms depuis la navigation, le navigateur, le moteur, la caméra et la préférence graphique. Dans `assets`, la durée HTTP en ms précède la taille en octets. `wallDuration` et `masterDuration` incluent le décompte.

[Requêtes GPU V82](windows82.json) · [Requêtes GPU V83](windows83.json). Chaque fenêtre indépendante utilise le même moteur et les notes, sans son ni saisie, pendant au moins 1,8 s de temps mural à partir de 250 ms avant le drop, à 568 × 320. Les vecteurs donnent effectif, médiane, p95 et p99 en ms. Les requêtes EXT_disjoint_timer_query_webgl2 portent sur le travail WebGL exécuté par llvmpipe. Les faibles effectifs et la contention ne permettent pas d’en déduire une cadence sur téléphone.

[Relevé complémentaire V83](isolated83.json). Un seul navigateur de test et trois fenêtres d’au moins quatre secondes chacune, avec revue vidéo simultanée dans un autre processus. Les médianes de rendu logiciel fournies par les requêtes GPU sont 37,3, 30,7 et 48,1 ms dans l’ordre des drops. Les cadences moyennes sont de 8,99, 4,27 et 6,78 FPS. Certaines requêtes du premier passage n’ont pas produit de réponse exploitable avant la clôture du relevé. Un intervalle de 6,55 s au deuxième passage prolonge sa fenêtre au-delà des quatre secondes visées. Ces interruptions empêchent de conclure à une fluidité stable.

**Retouche du jardin.** Les trois traversées intégrales V83 emploient le placement précédant la dernière correction. Seule l’ordonnée des fleurs secondaires a changé. Elles descendent de sept unités entre 159 et 162 s pour dégager le partenaire. Le SHA-256 du script initial est `df9912d866236f663c7423d19bc72c87c451379e323d2f07c4b964ca14380df2`. Supprimer uniquement `-(name==='garden'?7*ease(t,159,162):0)` de la version finale restitue cette empreinte. La comparaison des relevés [avant](r83-initial.json) et [après](r83.json) donne les mêmes nombres de triangles et d’appels aux neuf instants testés. Seule l’image à 165,2 s change. Les lignes 83b du CSV désignent les mesures de la position livrée, après accès direct à 145 s avec le master sur chacun des trois profils, joués successivement. La fenêtre analysée commence à 159 s et va jusqu’à la fin. Les contrôles de ressources et de cache utilisent la position livrée. Sur la fenêtre du jardin corrigé, les profils courant, allégé et automatique mesurent respectivement 7,82, 17,42 et 12,69 FPS sur 61, 129 et 93 images, sous une charge différente des essais intégraux.

## Compatibilité

[Ressources V82](r82.json) · [Ressources V83](r83.json). Trois cycles de rendu Boss 1 → Attraction 2 → Final Battle Drop → Attraction 2 → My Work. Ce dernier est chargé directement depuis son archive v30 car le sélecteur n’expose que les trois autres titres. Chaque passage relève les créations moins suppressions, le résultat de getError(), les volumes dessinés et une empreinte de readPixels. Les essais de retour caméra et de reprise après changement de scène comparent les pixels au même instant. Le mode compact est déclenché séparément.

Les images WebGL de Boss 1, Final Battle Drop, My Work, du menu et du rendu générique d’Attraction sont identiques à celles de V82 à ces points de contrôle. Les compteurs de ressources restent constants sur les trois cycles. Au départ d’Attraction pour My Work, les compteurs passent de 34 à 1 buffer, de 30 à 0 VAO et de 8 à 4 programmes. Les réglages d’éclat à 20, 85 et 100 donnent trois images différentes. Revenir à 85 restitue la même image. La caméra douce donne aussi les mêmes pixels après les passages en fixe, stable et immersif.

| Instant | Triangles en 3D courante | Triangles en 3D allégée | Appels dans chaque profil |
|---|---:|---:|---:|
| 56,076 s | 47 722 | 22 600 | 16 |
| 103,864 s | 45 266 | 25 386 | 18 |
| 147,968 s | 57 548 | 29 910 | 18 |

[Modes](modes.json) · [Installation et mise à jour](pwa.json). Les essais de modes utilisent le navigateur, le moniteur de l’Atelier et les commandes de démarrage et pause. Ils contrôlent des portions de partie. Les essais de cache utilisent deux profils isolés. Le banc précalcule une valeur de record de 123456 et configure les deux niveaux d’éclat séparément. Il vérifie les empreintes des fichiers du cache, la réponse du service worker pendant une partie V82, l’activation après fermeture, puis le lancement hors ligne après chargement du morceau. Les deux installations ont vérifié chacune 144 entrées. Le navigateur a conservé le cache 82 actif pendant la partie, puis employé uniquement le 83 à la réouverture. Les vidéos de documentation restent hors cache.

Sans service worker, le menu, Zen et LIVE n’ont demandé aucun des sept fichiers visuels. L’Atelier a reçu le binaire de l’Œil avec un délai artificiel de 500 ms. Le banc redemande la pose à l’issue du chargement. Les recherches à 156, 56,076, 147,968 et 103,864 s ont déclenché des appels indexés. Le retour à 56,076 s a reproduit la même empreinte du moniteur. Le banc a ensuite testé une pause, une reprise en caméra stable, les démarrages de Chronofall et Flight sur Boss 1 puis le retour au menu. Ces essais automatiques courts ne constituent pas une partie complète de ces autres modes.

## Reproduire

Depuis ce dossier, définir V82 et V83 avec les chemins absolus des deux racines. Dépendances locales utilisées, Node 24, Playwright, Chromium dans /usr/bin, Mesa et Python 3. Démarrer les deux serveurs locaux dans deux terminaux.

```sh
python -m http.server 4582 --bind 127.0.0.1 --directory "$V82"
python -m http.server 4583 --bind 127.0.0.1 --directory "$V83"
```

Dans un troisième terminal, conserver les résultats hors des racines inventoriées ou dans ce dossier exclu de l’inventaire.

```sh
. ./mesa.sh
python manifest.py "$V82" v82.json
python manifest.py "$V83" v83.json v82.json
node actual.cjs "$V82" sessions82.json
CPU_ONLY=1 node actual.cjs "$V83" sessions83.json
node resources.cjs "$V82" r82.json
node resources.cjs "$V83" r83.json
node windows.cjs "$V82" windows82.json
node windows.cjs "$V83" windows83.json
node windows.cjs "$V83" isolated83.json 4000
PARALLEL=1 node real.cjs 82
PARALLEL=1 node real.cjs 83
GARDEN=1 node real.cjs 83
node pages.cjs "$V83" pages.json
node modes.cjs "$V83" modes.json
node worker.cjs "$V83" pwa.json "$V82"
python reports.py
python integrity.py "$V83" >comparison.json
```

L’option CPU_ONLY de la relecture candidate désactive l’accélération pour les contrôles de partition en décor léger. Les autres contrôles utilisent tous ANGLE. La variable NO_GUARD=1 permet de retrouver l’erreur de la référence avec real.cjs.
