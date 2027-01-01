# RIFT Evolution · Partition d’interprétation V121

## Parcours d’écoute

Final Battle Drop, Classique, Evolution, Expert, deux pouces, Flow Duo, morceau entier. Passer en difficulté RIFT pour la spirale de sortie. Horaires absolus du master en secondes. Commencer l’écoute deux secondes avant l’entrée.

| Entrée | Figure | À écouter et à jouer |
|---:|---|---|
| 3,6512 | Pulse | Trois attaques espacées du synthé, retaper à gauche |
| 14,2341 | Flow Libre | Dessiner la première ascension de voix jusqu’à 19,5526 |
| 21,3021 | Charge | Tenir la basse, lâcher à 25,0674 |
| 29,005 | Flow Orbital | Demi-tour à gauche sur le motif des cordes. Réponse inverse à 93,1823 puis deux tours à 231,3175 |
| 49,5415 | Flow Wave | Éventail contraire du chant et des cordes. Reprise parallèle à 142,2658 |
| 61,008 | RIFT Breach | Prendre le roulement et déchirer à 63,658. Autre faille à 181,008 sur la percussion qui précède le retour du synthé à 183,658 |
| 65,0886 | Flow Magnétique | Deux cycles au registre grave |
| 72,1514 | Bounce | Les contretemps de synthé répondent à la basse |
| 78,7503 | Flow Pulse | Une seule prise pour toute la ligne des cordes jusqu’à 83,3804 |
| 104,904 | Cross | Deux coupes vers l’extérieur, reprise diagonale à 223,808 |
| 116,1511 | Flow Vibrato | Inversions sur les octaves du synthé |
| 194,248 | Impact | Deux appuis sur le retour après la tenue de basse |

## Catalogue et références

Les données de jeu proviennent des masters référencés par `tracks/<id>/voyage.rift.json` et de leurs livres `voices.json`. Les pages Accessible, Normal, Expert, RIFT et Voyage sont d’abord sélectionnées exactement comme dans Classique. Les cinq sélections Voyage ont la difficulté effective Normal. Les accents de tableau viennent de `fx` en secondes et les départs et fins de Charge des tenues identifiées de la page Normal. Tous les contrôles d’identité SHA-256 des livres et des analyses sont effectués à la préparation. Les horodatages de jeu sont absolus, indépendants du framerate et de la calibration du joueur.

| Morceau | Sources complémentaires | Compression → déchirure (s) | Phrases en Accessible / Normal / Expert / RIFT / Voyage |
|---|---|---|---|
| Final Battle Drop | `instruments.json`, secondes source. Stems alignés et MIDI décalé de +134 ms, appliqué une fois | 61,008 → 63,658 et 181,008 → 183,658 | 10 / 16 / 20 / 21 / 16 |
| Attraction 2 | `instruments.json`, secondes source. Stems alignés et MIDI basse +40, batterie +33, effets +35, percussion +36, synthé +37 ms | 145,65297 → 147,968 | 5 / 8 / 10 / 11 / 8 |
| Boss 1 | `voices.json` et `ribbonAccents` normalisés sur la durée de la phrase, `orchestra.json` en centièmes de seconde du master. Aucun décalage supplémentaire | 120,306998265 → 122,15 | 5 / 8 / 10 / 11 / 8 |
| My Boy | `sync.json` en ms, compensation audio −23 et MIDI +200 ms déjà appliquée | 159,533 → 162,14 | 7 / 11 / 13 / 14 / 11 |
| Robotic Dance Battle | `sync.json` en ms, compensation audio −23,020833 et MIDI +247 ms déjà appliquée | 154,175 → 156,492 | 6 / 10 / 14 / 15 / 10 |

Mind ne figure pas dans le catalogue Classique de cette version. Les transcriptions MIDI peuvent être approximatives. Le choix de l’instrument est traçable jusqu’à une piste nommée, une transcription, une prise du livre d’interprétation ou un événement de scène. Les notes MIDI ne sont pas recalées sur un BPM global.

## Reproduire et auditer

Depuis la racine du dépôt, avec Python 3 et Node récents, sans téléchargement ni réanalyse des masters.

```sh
python3 offline/prepare-evolution.py
node offline/map-evolution.mjs > arrangements.json
node --test evolution-score.test.js
node offline/evolution-proof.js > scores.json
```

Le script Python compile 72 phrases choisies à la main. Les nombres dans les appels `cue` sont des repères éditoriaux. Chaque marqueur est résolu vers le véritable événement de la source indiquée et l’export échoue si aucun événement ne correspond dans une marge de 160 ms. Les temps de jeu sont ceux des événements résolus, jamais les repères approximatifs. Ce seuil ne change aucune fenêtre tactile. Le navigateur importe seulement `evolution-data.js` et adapte les phrases sur les copies jouables. Une figure coupée par une sélection est omise intégralement, avec retour aux gestes ordinaires.

Le rapport `arrangements.json` croise les cinq morceaux, les cinq sélections, les six configurations de mains et les deux durées, soit 300 lignes. Dans chaque ligne, `figures[].group` renvoie à `sources[morceau][index]` en base zéro, avec la justification et toutes les attaques horodatées. `replaced` liste les gestes réservés ou remplacés. `played` consigne les mains et directions émises. `simplification` indique les adaptations. `skip` signale un conflit bloquant. `simultaneous` est le maximum de contacts du planning, avec 80 ms de réservation pour un coup bref. Le simulateur de jugement vérifie séparément les contacts réellement émis.

Une seule exception au remplacement de groupes concerne la réponse des cuivres de Robotic Dance Battle à 137,04 s. En RIFT Solo, les deux derniers appuis de cette phrase absents de la sélection d’origine sont réintroduits sur une zone libre. L’arrangement réserve les deux mains pour les gestes coordonnés et au moins 560 ms après une longue figure. Une reprise à une seule main réserve aussi 580 ms avant un nouveau ruban. Les relais sont prioritaires. Les contrepoints brefs de la main disponible sont conservés dans les difficultés techniques.

Le réglage Flow Solo replie les courbes doubles en une seule et préserve les doubles frappes hors Flow. Une main imposée replie aussi Cross et Impact et fait rebondir Bounce entre deux appuis du même côté. Les marqueurs des nouvelles figures sont évalués dans le même espace que leur rendu, via `evoTarget`. Le moteur précédent de Final Battle Drop définissait des figures expérimentales mais le flux Classique courant applique `cardinalFlows`, qui supprime le champ `figure` et redresse les rubans. Evolution repart de cette copie réelle et garde les rubans ordinaires et les relais sur leurs axes.
