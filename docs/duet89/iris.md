# Attraction 2 — L'Œil sous tension

Le temps est en secondes du master. `offline/tides.mjs` vérifie le SHA-256 du MP3 et de l'analyse publiée, puis applique une fois les offsets de chaque source. Les enveloppes de `performance.json` sont des octets à 20 Hz. Les hauteurs des transcriptions MIDI restent des estimations. La confiance ci-dessous est qualitative.

|Source audio et détections|Exemples|Groupe et mouvement|Confiance et limites|
|---|---|---|---|
|Drums, 527 attaques, 1 009 notes MIDI|0,48635 et 58,602 puis 58,82946|231 contractions de l'ouverture, fibres et recul de l'orbite|53 repères déjà retenus, 178 compléments probables sur note 36 et attaque audio à moins de 35 ms. Pas de classification systématique des 527 événements|
|Drums, notes 38, 39, 45, 49|97,86262 à 103,38175|144 impulsions des éclats de couronne|Moyenne, proximité d'une attaque sans certitude de timbre. Les autres frappes dont les charlestons ne commandent pas la pupille|
|Bass, 354 attaques, 307 notes|14,95928 et 15,4187|Respiration interpolée, décalage entre trois faisceaux de 0, 72 et 144 ms|Bonne sur l'amplitude, pas de prétention à restituer chaque oscillation de la corde|
|Percussion, 11 attaques et 11 notes|40,88977 et 41,80862|Les onze accents conservent leur priorité sur les éclats et l'éclairage de la couronne|Bonne sur l'instant, intensités relatives|
|Synth, 632 attaques, 1 773 notes|Accord à 97,08019|1 767 événements, sept registres, déploiement des frondes et fixation du regard|Meilleure sur coïncidence audio à 32 ms, moyenne ailleurs. Les doublons à même hauteur sous 25 ms et événements faibles isolés sont filtrés. Les notes proches peuvent partager un secteur|
|Other, 85 attaques, FX 13 notes|40,92187 et 41,83872|Atmosphère et ouverture des paupières selon le canal air existant|Attribution instrumentale incertaine, pas d'inférence de kick|

## Le creux de 21,138 secondes

Entre 83,638 et 104,776, les 19 détections Drums ne justifient pas une cadence continue. 83,64248 correspond à l'attaque précédente. Les transitoires 84,07783 et 84,11996 encadrent la même note 36 à 84,0919. Une seule contraction a été ajoutée à 84,07783. Mesures locales dans le stem Drums aligné, puissance moyenne sur 100 ms entre 35 et 130 Hz, en dBFS.

|83,638|84,07783|84,11996|89|97,86463|103,38175|104,776|
|---|---|---|---|---|---|---|
|−10,2|−12,4|−9,8|≤ −100|−67,8|−69,1|−9,2|

Le silence du grave à 89 s puis les frappes de type 39 suivies des notes 38 et 45 ne doivent pas relancer le diaphragme. Le poids du grave reprend à 104,776. Le doublé à 58,602 puis 58,82946 a nécessité un second correctif. Le rebond du premier coup atténuait le suivant. L'anticipation dure 64 ms, le contact atteint la pose Blender maximale (échelle locale 0,41), le recul de l'orbite culmine 57 ms après et le relâchement prend 186 ms. Le rebond ne joue que sur la part encore libre. Le bord sombre est désormais refermé en profondeur afin que les lames ne traversent plus visuellement le centre au repos.

## Phrasé et regard

La moyenne à ±1,2 s de `gaze` existe toujours dans la source lente. Sur 90–106 s, échantillonnage tous les 10 ms, variation absolue du canal pitch à 100 ms d'écart, moyenne et maximum avant composition caméra, en unités de commande. Ancien 0,0040 et 0,0126. Nouveau 0,0484 et 0,1927. Ce ne sont pas des degrés. Les inflexions courtes s'ajoutent à 58 % du signal lent. Les ramifications utilisent la plus grande impulsion du registre, préparation 52 ms, ouverture sur la note, réponse secondaire après 52 ms, maintien réduit puis retour en 190 ms. Une répétition réarticule le même secteur. Les poses de conjonction à 56,076, fracture à 103,864 et floraison à 147,968 restent parentes des mouvements locaux. Un repli ou une vue latérale peut masquer un geste pourtant calculé.

## Reproduction

```sh
node offline/iris89-score.mjs
blender -b -t 1 --python-exit-code 1 -P offline/iris89-blender.py -- "$PWD"
node --test iris89.test.js
# Contrôle facultatif en local avec le stem privé, FFmpeg, NumPy et SciPy
python offline/iris89-audit.py "/chemin/0 Drums.mp3"
```

Les quatre tests vérifient les frappes et le silence, les articulations et leur présence dans les deux niveaux de détail, les réponses d'accord, puis la reproductibilité après déplacement de la tête de lecture. Contrôle visuel du doublé sur captures WebGL à 58,4, 58,602 et 58,8 s avec notes affichées, puis de l'accord et de la floraison. Ces contrôles ne mesurent pas la fluidité sur téléphone physique.

## Révision organique — globe89

Le globe de premier plan remplace le diaphragme mécanique décrit plus haut. La mesure d'échelle 0,41 et les tests sur core concernent l'ancien mécanisme conservé en arrière-plan. Le globe ajouté possède son propre sphincter, animé de 0,83 à 0,31 unité de rayon (facteur 0,3735), une sclère de rayon 3,55, des veinules bifurquées et 154 faisceaux de stroma. L'iris se déplace avec le globe tandis que chaque paupière pivote indépendamment autour de son axe transverse. Les deux canthus se resserrent. Ces sept articulations pilotent 21 520 triangles en qualité haute et 16 856 en qualité réduite. Les matériaux dédiés sont interprétés par le shader oculaire dans le jeu.

```sh
blender -b -t 1 --python-exit-code 1 -P offline/globe89-blender.py -- "$PWD"
```

J'ai revu les images du jeu pour cette version à 35,2, 58,4, 58,602, 83, 98 et 148 secondes. Le rapprochement des vues à 58,4 et 58,602 permet de voir la contraction. Les bords de paupières se distinguent bien lors du réveil. Les reflets géométriques les plus fins sont discrets à cette résolution. Certaines notes passent devant une partie du globe, notamment vers 98 s.

Les quatre tests supplémentaires de `node --test globe89.test.js` passent. La lecture des sommets exportés donne un rayon pupillaire maximal de 0,83, une contraction à 0,31 sur chacun des deux impacts à 58,602 et 58,82946 s et une réouverture au-delà de 0,72 à 58,77 s. Un contrôle d'occlusion projette les triangles sur deux points du disque pupillaire, au-dessus et au-dessous de sa ligne médiane. Pour chaque niveau de détail, il vérifie que chaque paupière masque réellement sa zone et qu'elle peut se retirer indépendamment de l'autre. Il s'agit de sondes frontales, hors ombres, transparence et projection du jeu.
