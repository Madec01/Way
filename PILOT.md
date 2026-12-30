# RIFT PILOT • Boss 1, Ciel de braise

Le premier parcours couvre les 60 premières secondes du master de Boss 1. Les quatre difficultés partagent la même composition. Les portails, la musique et les grandes phrases gardent leurs dates. Le vaisseau fait des écarts plus prononcés, les ouvertures se resserrent et de nouveaux contretemps apparaissent à mesure que la difficulté augmente.

| Difficulté | Franchissements et couloirs | Anticipation de base |
| --- | ---: | ---: |
| Accessible | 21 | 3,65 s |
| Normal | 35 | 3,20 s |
| Expert | 49 | 2,95 s |
| RIFT | 62 | 2,65 s |

Chaque couloir compte pour un seul événement. Le temps de lecture supplémentaire est de 460 ms pour les couloirs et 720 ms pour les portails.

## Repères musicaux

- **2,23 à 8,12 s** — Le premier viaduc apparaît dans l’axe, puis le passage aux cuivres invite à virer. Le trait de cordes fait remonter le vaisseau.
- **9,53 à 13,22 s** — Le premier couloir passe d’un accord de cordes à l’autre. La ligne supérieure descend de six demi-tons. Le déplacement latéral est composé à la main.
- **22,49 s** — Le premier portail s’ouvre sur le drop du master. L’altitude des balises qui suivent provient des notes MIDI du synthétiseur.
- **27,27 à 30,50 s** — La courbe traverse les arpèges de cordes. Quatre notes délimitent les inflexions, les autres laissent le temps de manœuvrer.
- **37,69 à 45,08 s** — Un motif de portes calé sur les kicks alterne avec des drones et le gardien. Les vagues et murs des éditions avancées suivent les accents intercalés de la batterie.
- **46,46 à 51,99 s** — Le dernier couloir rejoint la montée du clavier et se stabilise sur un accord du synthétiseur. Le portail final coïncide avec l’accent de batterie à 59,38 s.

## Reproduction locale

Depuis la racine du dépôt, disposer de l’analyse combinée privée de Boss 1 et du fichier public `tracks/boss1/analysis.json`. Les horodatages du master ne changent jamais. Pour les sources, l’outil ajoute leur correction temporelle une seule fois, dont −23 ms sur les stems MP3 de ce morceau.

```sh
node offline/pilot-boss1.mjs /chemin/prive/Boss1-stems-midi.analysis.json
node --test pilot-chart.test.js
```

Le script résout chaque repère d’écriture sur une attaque, un départ de note ou une section. Un écart supérieur à 50 ms interrompt la construction. Les directions et l’intention du parcours restent des choix d’auteur. Le fichier public ne contient ni stems, ni relevé MIDI, ni tous les événements de la musique. Il est indépendant des partitions de billes.

## Format de travail et futur Atelier

`tracks/boss1/pilot.json` est une partition de type `rift-pilot`, version 1. Les temps sont exprimés en secondes absolues du master. `audio.sha256` et `audio.duration` permettent de rattacher le document au bon fichier. `duration` à la racine indique la fin du parcours. Les positions logiques vont de −1 à +1, vers la droite en X et vers le bas en Y.

- `id` identifie une action dans toutes les difficultés. `source`, `amplitude` et `importance` conservent sa provenance et son poids.
- `kind` vaut `gate`, `wall`, `wave`, `ring`, `flow` ou `portal`. `x` et `y` désignent le centre sûr, y compris pour un mur.
- `time`, `end` et les points `path` utilisent le même repère. Une action ponctuelle a deux dates identiques. Une courbe est interpolée par demi-cosinus entre ses points, sans dépassement.
- `minRank` indique la première difficulté concernée, de 0 à 3. `opening` multiplie le rayon de passage. `preview` ajoute des secondes d’anticipation.
- `buildCourse(data, difficulty)` prépare une copie jouable, calcule `r` et `approach`, puis limite les écarts entre cibles sans déplacer les instants musicaux. `pilotTarget(event, time)` donne le centre attendu. `validateCourse(course)` renvoie une liste de problèmes sur la partition jouable.

Les tests vérifient qu’une trajectoire reliant les centres reste sous 3 unités par seconde et 14 unités par seconde carrée, avec une réserve de 100 ms entre deux actions indépendantes. Cette preuve de faisabilité géométrique ne garantit pas le confort sur un téléphone donné.

Le document est prêt pour une édition distincte des niveaux RIFT. Les outils de dessin, d’enregistrement de trajectoire et de verrouillage dans l’Atelier PILOT ne font pas partie de cette première minute. Régénérer le fichier remplace les retouches apportées directement au JSON.

## Production V47

Le fichier modifiable [Boss1.blend](assets/pilot/Boss1.blend) contient les collections Lock, Viaduct et Pylon. Génération depuis la racine avec Blender 4.3.2 et la commande `blender -b -t 2 -P offline/pilot-blender.py`. Cette commande reconstruit le fichier et les deux exports. Sauvegarder séparément toute retouche manuelle avant régénération. La version allégée désactive les chanfreins. Le fichier Blender ne fait pas partie du cache de jeu.

Le vaisseau, les drones et les quartiers sont des maillages générés en JavaScript dans la même scène Three.js que les structures. La distance longitudinale est calculée directement à partir de la seconde musicale. Le moteur juge le passage dans le plan transversal de chaque obstacle et échantillonne les couloirs à 60 Hz. Les finitions du maillage ne sont pas des collisions supplémentaires. Les ombres portées directionnelles sont limitées à la zone proche sur les appareils capables de les afficher.

La propriété dérivée `action` interprète les anciens repères musicaux. Sur les six tirs en Normal, les deux premiers arrivent à 23,3955 et 24,7758 s. Le gardien entre sur le dernier accent à 45,075 s. Les fenêtres manuelles sont de ±190, ±145 et ±115 ms en Normal, Expert et RIFT. Seul le premier contact de tir dans la fenêtre est retenu. Les tirs sont silencieux et utilisent la vibration configurée. Aucun stem n'est chargé.

Exécuter `node --test pilot*.test.js` pour la simulation, `node pilot-check.cjs` pour le vol complet et `node flight-view-check.cjs` pour inspecter les plans, le redimensionnement et la libération du contexte graphique. Ces deux scripts Chromium acceptent l’URL du jeu en argument et un dossier existant dans la variable CAPTURE.
