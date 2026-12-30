# Recette V81 · Final Battle Drop

**Fluidité Android sur appareil réel non vérifiée**. Aucune cadence mesurée sur téléphone. Le rendu logiciel ci-dessous ne démontre pas 60 images/s.

### Lecture réelle

[Comparatif par séquence, FPS, médiane, p95, p99, pics, chronologie, soumission CPU, maillages, mémoire et résolutions](mesures.csv) · [Chargements, changements de résolution et de qualité](lectures.json) · [Mesure navigateur](real.cjs) · [Extraction](reports.py)

Chaque version a lu le master complet dans trois processus Chromium 156 sous Linux, avec ANGLE SwiftShader sur un hôte Xeon Platinum 8573C, quota de quatre cœurs partagés. Les trois profils tournent simultanément, sans enregistrement vidéo dans ces fenêtres. D’autres travaux partageaient les cœurs, dont un calcul vidéo indépendant pendant la V81. Leurs mesures sont soumises à la contention des autres tâches du serveur et à la cadence de l’audio émulé. Les fenêtres les plus courtes ne comportent parfois que deux images. Ces mesures décrivent une surcharge sévère et ne permettent pas d’isoler le surcoût exact des modèles. Les résultats décrivent ces essais sur la machine disponible. Ce ne sont ni des prévisions de FPS mobiles ni une mesure isolée du GPU.

Même parcours Normal Quad de 347 gestes, même réglage Doux et même éclat de 85 % de part et d’autre. Les entrées sont préparées aux positions et instants de la session réelle, puis injectées chronologiquement dans Session au passage de l’horloge, sans imposer de cadence ni modifier l’audio. Une répétition indépendante compare les scores à flux d’entrées et séquence de jugements identiques. Le profil courant en paysage 568 × 320 laisse la résolution adaptative du moteur active et bloque le passage au maillage compact. Deux profils en portrait 320 × 568 testent respectivement le maillage compact forcé via `paceFrame` et le passage adaptatif normal. Le profil compact reste une scène WebGL. L’option panoramique fixe est vérifiée séparément.

Le calcul des FPS divise le nombre d’intervalles par leur durée cumulée mesurée par `performance.now()`. La date de chaque échantillon est celle du master audio. Une fenêtre est sélectionnée selon l’instant de sa dernière image. Un pic peut recouvrir une partie de la fenêtre précédente. Pour les seuils ponctuels, le CSV inclut les fenêtres de 193,820 à 200,300 s et de 223,180 à 227,600 s, afin d’inclure la préparation des portes. Triangles après instanciation et appels sont les commandes de rendu WebGL, hors composition Canvas 2D. Le tas JS accessible à Chrome est approximatif, sans mémoire GPU ni mémoire native. Le temps de soumission JavaScript peut inclure des attentes du pilote. Le temps GPU isolé n’est pas disponible. Le suffixe L désigne le rendu compact.

| Version | Profil | Plage | FPS | p50 / p95 / p99 en ms | Triangles médians | Appels médians |
|---|---|---|---:|---|---:|---:|
| V80 | courant | Morceau | 1.31 | 639.6 / 1820.8 / 2576.4 | 22756 | 5 |
| V80 | courant | Cour | 2.22 | 366 / 1018.6 / 1381.6 | 6060 | 3 |
| V81 | courant | Morceau | 0.73 | 1199.9 / 2540.5 / 3634.9 | 27545 | 9 |
| V81 | courant | Cour | 0.56 | 1666.9 / 2643.3 / 3184.4 | 146091 | 34 |
| V80 | compact | Morceau | 1.84 | 510 / 995.6 / 1167.3 | 12026 | 5 |
| V80 | compact | Cour | 2.84 | 332.6 / 596.2 / 742.3 | 2534 | 3 |
| V81 | compact | Morceau | 0.76 | 952.7 / 2808.5 / 3533.9 | 15594 | 6 |
| V81 | compact | Cour | 0.45 | 2140.5 / 3533.9 / 3567.5 | 87307 | 27 |
| V80 | adaptatif | Morceau | 1.86 | 493.1 / 1023.9 / 1410.5 | 11834 | 5 |
| V80 | adaptatif | Cour | 3.01 | 313.8 / 516.1 / 702.5 | 2534 | 3 |
| V81 | adaptatif | Morceau | 0.77 | 830.1 / 2611.8 / 3685.4 | 15480 | 6 |
| V81 | adaptatif | Cour | 0.48 | 2043.9 / 2611.8 / 3177.8 | 89222 | 27 |

### Coût du chœur

[Préparation et lots](groups.json) · [Programme de mesure](grouping.mjs). Sur Node 24, 1 924 instants de la dernière séquence ont été évalués pour chaque combinaison des deux lois de déplacement et des deux niveaux de détail. Les tableaux de poses et distances sont préparés avant mesure. Le banc compte les instances, la sélection, la création des lots et des poses du chœur avec une interface de dessin factice. Il ne chiffre ni le coût GPU ni l’envoi des matrices. Le profilage des allocations est une deuxième passe par échantillonnage V8, avec un intervalle de 2 048 octets, qui donne un ordre de grandeur du volume alloué, sans assimiler ce volume à de la mémoire retenue.

Sous charge, la première construction et le tri du plan ont pris 16,1 ms en stable et 141,7 ms en mouvement courant. Ces préparatifs sont donc faits à la sélection du morceau. En lecture, le groupage seul se situe entre 0,016 et 0,041 ms en médiane et entre 0,035 et 0,132 ms au p95. L’échantillonnage donne 10 à 12 ko par image. En moyenne, environ 167 instances (socles inclus) se répartissent en 28 lots en rendu courant, 23 en compact, avec 14 exemplaires maximum par lot. Ces volumes soumis au rendu incluent des objets masqués ou partiellement hors champ.

Les mesures complètes et les relectures de la partition passent par deux bancs différents. Les scores dans les six fichiers de lecture audio diffèrent entre versions (par exemple 673 375 contre 659 875 en rendu courant). Des événements très en retard à l’écran peuvent être reçus pendant la même image sur le rendu logiciel. Le contrôle strict des résultats, à entrées et chronologie de jugements identiques, se fait avec les rapports de sessions.

### Résultats des contrôles

- **Intégrité.** Sur 218 chemins de la référence et 220 de la candidate, seul `rift.js` change parmi les chemins préexistants de ces manifestes. Le code de sélection précharge le décor et indique l’expérience à afficher dans la partie et dans le moniteur. Les deux ajouts sous `tracks/` sont `solar.json` et `solar.bin`. Les fichiers préexistants de `tracks/`, y compris les anciens exports visuels, sont identiques.
- **Gestes et scores.** Les deux rapports de 270 sessions, dont 90 sur Final Battle Drop, sont strictement identiques, SHA-256 `622f0fcbe392d384c40d94cd222a17a89965873283bf2c67b7d6952f74f29435`.
- **Image.** Les onze captures WebGL à 9, 40, 60, 78, 94, 105, 124, 134,66, 150, 180 et 183,657 s ont chacune la même empreinte RGBA avant et après intervention. Les six images après le seuil diffèrent. À 232 s, les quatre réglages d’éclat donnent quatre images distinctes. Le retour en caméra Doux à 85 % redonne la même image après changement de caméra.
- **Ressources.** À chaque retour sur le morceau, 74 buffers et 70 VAO restent actifs pour le banc V81. La bascule vers Attraction 2 ramène ces compteurs à un et zéro. Ces compteurs ne prouvent pas l’absence de toute fuite de mémoire. Les retours dans cet environnement chargé restent coûteux, avec un maximum de 20,71 s de temps mural pour une première soumission de scène lors d’une bascule à froid des objets GPU. La recompilation et les attentes du pilote logiciel ne sont pas séparables dans cette sonde.
- **PWA.** Les 135 ressources du cache V81 sont conformes dans les deux scénarios. Après mise à jour ou installation, le jeu relit les préférences et le score de test 123 456, puis la lecture de Final Battle Drop avance hors ligne.

### Intégrité

Les manifestes [V80](v80.json) et [candidate](v81.json) donnent les tailles en octets et les empreintes SHA-256, chemin par chemin. [Le rapprochement](comparison.json) inclut les changements de fichiers et les signatures des rapports. Sont couverts les sous-dossiers de `tracks/`, les fichiers musicaux et JSON de production ainsi qu’une sélection de modules de jeu. Le maître MP3 porte l’empreinte `3b435a2c3009e4b1a865131e855cabf847104a13700f3b4df61ebc3145bd78e4`. La durée de jeu déclarée est de 247,760 secondes. Le journal de version applicative reste distinct de l’édition des notes.

[Rejeu V80](sessions80.json) · [Rejeu candidate](sessions81.json) · [Protocole](actual.cjs). Les titres sont chargés par le vrai sélecteur. Dans `rift.js`, `loadTrack()` décode le master et `generated()` lit `voyage.rift.json` et `voices.json`. La fonction `instrumentalArrangement()` de `boss1.js` vérifie l’empreinte et extrait la page demandée. La branche de Final Battle Drop reste à l’édition 69. Pour chaque titre, les quatre difficultés et Voyage passent par six dispositions (Duo, Solo, Quad, Quad Solo, main gauche, main droite) et trois amplitudes de pouce. Un navigateur séparé par version reçoit des profils locaux de test. Chaque rapport contient les empreintes des sérialisations JSON complètes dans leur ordre naturel, de la partition, des notes de Session après préparation, des actions et des notes après jugement avec récapitulatif. Les actions sont chronologiques avec écarts temporels et omissions volontaires. On compare aussi clés de record, score affiché, score calculé et combo. Les rapports de session ne chronomètrent pas le rendu.

### Ressources et mise à jour

[Sondes V80](r80.json) · [Sondes candidate](r81.json) · [Installation et mise à jour](pwa.json). Les cycles passent par Final Battle Drop, Attraction 2 et Boss 1. Les compteurs de ressources WebGL suivent les créations moins les suppressions explicites. Le temps `ms` mesure la soumission CPU d’une image au changement de morceau. Les empreintes de contrôle portent sur les pixels RGBA du canvas WebGL en paysage 455 × 265, y compris le voile appliqué aux notes. Le premier contrôle précède la nouvelle scène et le dernier à 183,657 s se trouve une milliseconde avant le seuil. À 232 s, les éclairages 20 %, 40 %, 85 %, 100 % et les quatre modes de caméra partagent le même horodatage. Le retour en caméra douce à 85 % vérifie la reproductibilité. Les champs `calls` et `tri` des sondes comptent les maillages indexés instanciés. Les compteurs de lecture réelle ci-dessus incluent également les passes plein écran.

Le test du service worker compare chaque ressource du cache d’installation au fichier local par SHA-256. Un profil neuf et un profil V80 avec une mise à jour en attente sont testés, avec fermeture du dernier onglet puis rechargement. Le record de test Normal Quad, l’éclat à 40 % et l’horizon stable sont relus. Comme dans la V80, Final Battle Drop se télécharge à la demande. Le test ouvre le morceau en ligne après activation, passe le navigateur hors connexion, recharge et vérifie que la partie avance.

### Reproduire les mesures

Avec Node 24, Playwright, Chromium dans `/usr/bin/chromium`, Python 3 et les deux arborescences Git, exécuter dans une copie de ce dossier. `V80` et `V81` désignent des chemins absolus vers les deux racines. Référence `ae37d73`. Les fichiers de mesure ne sont chargés ni par le jeu ni par son service worker.

```sh
python manifest.py "$V80" v80.json
python manifest.py "$V81" v81.json v80.json
for v in 80 81; do
  dir="$V80"
  if [ "$v" = 81 ]; then dir="$V81"; fi
  node actual.cjs "$dir" sessions$v.json
  node resources.cjs "$dir" r$v.json
  python -m http.server 44$v --directory "$dir" & server=$!
  sleep 2
  node real.cjs "$v"
  kill "$server"
done
node worker.cjs "$V81" pwa.json "$V80"
node --expose-gc grouping.mjs "$V81" > groups.json
python integrity.py > comparison.json
python reports.py
```

Les fichiers bruts `play{80,81}{wide,light,adaptive}.json` contiennent les colonnes suivantes par image, dans l’ordre.

1. Temps du master en secondes, intervalle mural et soumission du rendu en millisecondes.
2. Triangles soumis, appels, largeur et hauteur du tampon de rendu.
3. Tas JavaScript en octets, plus longue soumission de compilation ou liaison de shader observée en millisecondes.
4. Taille de la partition, activation du rendu compact, nombre cumulé d’entrées simulées.

Le premier intervalle est exclu des statistiques car son origine est le chargement de la page. Les mesures de réseau de `lectures.json` concernent le serveur HTTP local. Les charges à froid et les reprises du service worker sont documentées dans `pwa.json`.
