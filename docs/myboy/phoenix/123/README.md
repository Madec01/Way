# My Boy · Le volcan vivant, V123

Point de comparaison [936ebcb](https://github.com/Madec01/Way/commit/936ebcb), V122. La V121 avait le même monde, la V122 avait modifié les approches Evolution de Final Battle Drop. Le code du tunnel tactile est inchangé ici.

[Jeu](https://madec01.github.io/Way/#myboy) · [Aperçu avec curseur](https://madec01.github.io/Way/myboy.html) · [37 repères et accents](conduite.md) · [Anatomie](../../../../art/phoenix123.md)

![Trajectoire et fenêtres de mise en scène](vol.png)

## De la roche à la plume

Le rail continu de flight119.js reste le repère des poses et des projections. Environ 64 % du temps est consacré aux conduits, 19 % aux chambres et 17 % aux brèches et au ciel. C’est une typologie narrative. Ces pourcentages ne mesurent pas la couverture des pixels. Le premier plan se déplace avec les clés de Blender. Les sommets, la mer de nuages et le ciel se lisent à travers les intervalles.

| Temps (s) | Espace | Action visible |
|---|---|---|
| 0–32,71 | Gorge, puis larynx vertical | Regard, paupière de roche, alternance de deux rangées de rémiges |
| 32,71–65,08 | Puits, dents contrarotatives, vallée | Le sol se plie, les dents se rétractent, une aile redessine le plafond |
| 65,08–97,47 | Prison et double voûte | Maillons, traction, impact du bec et orbite du cou, départ des braises |
| 97,47–140,43 | Chambre du lac et double hélice | Le reflet bouge indépendamment. Les quatre branches s'ouvrent puis se réunissent autour du solo |
| 140,43–162,14 | Sternum et cœur | Le regard se pose, la flamme avance, les épaules du joueur s'ouvrent |
| 162,14–189,13 | Cheminée, corniche, passage sous la nuée | Recul des chaînes, poussées, rentrée des ailes, neuf évents en profondeur |
| 189,13–202,56 | Aube et nuages | Deux ombres, mue, dernière plume puis une seule ombre |

Les trois premières passes de contrôle concernent la prison, la fracture et la fuite. Le premier montage a révélé une obstruction au-dessus du puits, une aile trop proche vers 81 s, des sections de galerie trop proches vers 116 s et une sortie de cheminée masquée. Le larynx est désormais construit verticalement. Le déploiement des parois extérieures se fait à distance de la caméra. Le dégagement des mécanismes est testé sur leurs triangles. Les deux chaînes d'ailes du joueur prennent leur position dans le monde, indépendamment du roulis du cadre.

La ligne temporelle de score100.js lit les enveloppes à 40 Hz, les 7 001 événements MIDI et le recalage déjà fourni. Les mouvements de groupe, les lumières, la posture et les objets de premier plan utilisent le temps absolu. Les actions secondaires restent stylisées. Les chaînes suivent des courbes géométriques avec tension et relâchement. Le reflet est un second rig. Les ombres sont des silhouettes projetées. Les chambres de mantle123 utilisent les poses Blender de repos et d'ouverture avec une interpolation pilotée par les instruments. Les mécanismes de vault123 interpolent les transformations échantillonnées des actions Blender. Aucun de ces éléments ne dépend d'un film.

## Reproduction depuis la racine

Blender 4.3.2, Node 24, Python et matplotlib. Les scripts écrivent leurs propres sources et exports V123. Les sources historiques de la cuvette, des strates et du Phénix sont conservées. Les exports originaux du Phénix servent aux tests historiques et sont exclus du cache jouable.

```sh
for scene in phoenix123 mantle123 vault123; do
  blender -b -t 2 --python-exit-code 1 -P art/$scene.py
done
node offline/set123.mjs
blender -b -t 2 --python-exit-code 1 -P art/sets123.py
node offline/continuity123.mjs
python3 offline/map123.py
git add tracks/myboy/*123*.bin
node offline/cache-index.cjs
node offline/cache-index.cjs --check
npm test
```

- Les cinq mécanismes ont leurs pivots et actions dans art/vault123.blend. Les sept sections extérieures ont leurs clés de forme dans art/mantle123.blend. Le corps et les ailes sont dans art/phoenix123.blend. Les six binaires HD et Lite sont dans tracks/myboy. Les roches sculptées et maillons de strata119 et basin119 sont toujours utilisés.
- art/setPrison123.blend et art/setFlight123.blend sont des études de cadrage à 77,4 et 171,94 s avec trajectoire et champ animés à partir des poses de jeu. Les maillages y sont figés aux instants de composition. Pour retoucher une action, ouvrir le fichier de rig correspondant. Les études ne reproduisent pas les shaders du jeu.
- Les sept actes utilisent la même scène dans myboy-world.js, le même temps que les gestes et le même modèle dans l'aperçu. Le chargement se fait à la sélection du morceau par qualité. Les instances sont réutilisées. Les ressources sont libérées à la sortie du monde.

## Contrôles

Les deux listes SHA-256 couvrent le master, toutes les partitions suivies, les sources musicales My Boy et le code partagé de jeu. Les deux listes de gestes ont été produites en mémoire avec le même script lancé sur les deux arbres. Aucune partition n'a été écrite.

```sh
D=docs/myboy/phoenix/123
sha256sum --quiet -c "$D/before.sha256"
cmp "$D/before.sha256" "$D/after.sha256"
node offline/protect123.mjs > /tmp/actual.notes
cmp "$D/before.notes" /tmp/actual.notes
```

Pour les contrôles Chromium, servir la V122 sur localhost:4797 et la V123 sur localhost:4798 depuis deux dossiers. Utiliser Playwright, Chromium, X11 et FFmpeg.

```sh
out=../Phoenix123
mkdir -p "$out"
node offline/verify123-variants.cjs http://localhost:4798/ "$out/matrix.json"
node offline/seek123.cjs http://localhost:4798/ "$out"
node offline/verify123.cjs /tmp/base122 "$out/upgrade.json"
node offline/smoke119.cjs http://localhost:4798/ "$out"
node offline/bench119.cjs http://localhost:4798/ "$out/after" lite
node offline/bench123.cjs http://localhost:4798/ "$out/fin" lite
bash offline/movie123.sh "$out" /tmp/movie123
node offline/verify123.cjs https://madec01.github.io/Way/ "$out/live.json"
```

Le film utilise les deux canevas de la vraie session avec avancée du temps imposée à 10 images par seconde et multiplexage du master fourni. Les notes défilent sans intervention. Le ralenti est à demi-vitesse. Les comparaisons portent sur les mêmes secondes dans les deux versions. Le contrôle sans effets coupe les jets, les braises et la passe optique. L'éclairage de lecture et les couleurs des matériaux restent actifs. Les mesures de cadence sont distinctes et utilisent le temps réel du master. Aucun résultat n’est une mesure de latence ou d'autonomie sur smartphone physique.

## Validation du montage

- Les 1 353 tests du point de départ passent. Le contrôle final en compte 1 367, dont 14 contrôles V123. Les tests de proximité des mécanismes échantillonnent le parcours à 20 Hz. Les parois sont vérifiées à 10 Hz. Cela ne démontre pas une absence d'intersection de chaque plume avec toutes les surfaces entre deux échantillons.
- La comparaison porte sur 358 fichiers protégés et 240 suites de gestes. Le code de l'aperçu dédié, initialement inclus dans l’inventaire, a été séparé du périmètre musical pour corriger ses références de cache. Le MP3 et les données de notes restent identiques.
- 480 rendus de contrôle en navigateur, sur quatre profils, avec deux éditions, cinq arrangements, six configurations de mains et deux durées. Les contrôles incluent un appui sur une frappe ordinaire dans une zone dense, le retour WebGL et la visibilité du canevas. Ce ne sont pas 480 parties intégrales.
- Retours de 183,75 à 75,85 s via le curseur. L’erreur quadratique moyenne normalisée après compression JPEG vaut 0,00102 dans le moniteur de l’Atelier et zéro dans myboy.html. Le seuil du contrôle perceptuel vaut 0,006.
- Le premier essai hors connexion a échoué lorsque le contrôleur s’activait après les premières requêtes du morceau. Après ajout du préchargement vérifié, le test local V122 → V123 retrouve le record témoin de 87 123 et les réglages de 15 et −10 ms, lance Evolution, suspend, reprend, puis recharge le morceau hors ligne. Boss 1, Attraction 2, Final Battle Drop et Robotic Dance Battle démarrent sans requête vers le rig de My Boy.

## Mesures de rendu

Chromium 156 sous Linux, ANGLE et Mesa llvmpipe sur CPU, viewport mobile 480 × 270, profil léger, horizon stable, horloge du jeu en marche. Les valeurs sont des intervalles entre deux appels de rendu, avec les notes et sans pilotage. Mémoire mesurée sur le tas JavaScript. La mémoire vidéo ne figure pas dans cette mesure.

| Parcours | FPS | Médiane ms | p95 ms | p99 ms | Appels moy. / max | Triangles moy. / max | Tas max Mio |
|---|---:|---:|---:|---:|---:|---:|---:|
| V122 entière | 3,91 | 197,4 | 624,1 | 1 199,8 | 8,35 / 14 | 41 892 / 79 154 | 26,5 |
| V123 entière | 2,85 | 302,5 | 771,1 | 1 173,1 | 10,19 / 16 | 30 511 / 44 304 | 18,7 |
| V122 prison 70–88 s | 7,77 | 118,8 | 198,7 | 460,8 | 8,05 / 10 | 58 104 / 63 868 | 21,0 |
| V123 prison 70–88 s | 7,19 | 135,6 | 250,2 | 360,5 | 10,52 / 12 | 33 938 / 40 956 | 26,9 |

Les traversées intégrales ont partagé le CPU avec les tests et les captures, avec des charges variables. La plus longue attente de la V123 y atteint 2 865 ms à 26,61 s. Pour la comparaison ciblée, les deux fenêtres ont été mesurées successivement sans encodage vidéo actif sur les 18 secondes analysées. Le point le plus lent est proche de 86,1 s dans les deux cas, au passage des oiseaux. Le budget de triangles baisse, mais les appels augmentent et le p95 régresse dans cette configuration. Le débit cible de 60 images/s reste à vérifier sur un GPU de téléphone. Il n’est pas atteint par ce banc logiciel.

Les captures photographiques et planches de poses sont des contrôles visuels, pas un essai d'écoute et de jeu par un humain. Aucun essai Android physique ou casque Bluetooth n’a été réalisé.
