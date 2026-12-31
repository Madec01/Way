# Robotic Dance Battle · Partition de Classique

Depuis la racine du jeu, `node offline/roboticdancebattle.mjs` produit uniquement les trois fichiers `analysis.json`, `voices.json` et `voyage.rift.json` du répertoire `tracks/roboticdancebattle/`. Une seconde génération reproduit les trois empreintes. Le générateur vérifie le SHA-256 du master et celui de la conduite V2 avant toute écriture.

Les 347 événements de tempo alimentent la grille à partir de la première attaque MIDI déjà alignée. Une attaque de grosse caisse confirmée à moins de 38 ms prend la place du repère de répétition voisin. La médiane de 129,06 BPM sert de métadonnée et au calcul des marges de récupération. Le format court conserve le temps absolu avec un décompte de quatre temps de 110,068 à 111,928 s.

Le motif de sept syllabes commence à 30,436 s en Expert et RIFT. Les difficultés inférieures en prélèvent des accents. Le synthé reprend le motif à l’ouverture disco puis au rappel. Les rubans suivent des phrases sélectionnées dont les hauteurs sont lissées pour limiter le déplacement des pouces. Le passage sur les murs forme un miroir en Duo. Le jeu répartit les mêmes gestes sur les pavés Quad. En Flow Solo, la trajectoire libère les deux pouces avant le geste suivant.

| Niveau | Duo | Flow Solo | Rubans Duo / Solo |
|---|---:|---:|---:|
| Accessible | 123 | 122 | 10 / 9 |
| Normal | 193 | 189 | 13 / 11 |
| Expert | 248 | 193 | 18 / 15 |
| RIFT | 348 | 279 | 18 / 15 |
| Voyage | 212 | 157 | 18 / 15 |

## Vérifications

`node --test roboticdancebattle.test.js formats.test.js` vérifie les sources des notes, les respirations, les intervalles de récupération, le tracé et le format court. Les dix partitions ont été rejouées en entier par entrées simulées sur les cibles du jeu, avec le jugement réel de Session. Les 50 parcours ont réussi tous leurs gestes.

| Configuration | Dimensions | Cadence simulée | Amplitude |
|---|---:|---:|---:|
| Deux zones | 390 × 844 | 30 Hz | 0,63 |
| Quad | 844 × 390 | 60 Hz | 0,87 |
| Quad | 390 × 844 | 30 Hz | 1,04 |
| Deux zones | 844 × 390 | 120 Hz | tracé d’origine |
| Gauche puis droite, Solo uniquement | 390 × 844 | 60 Hz | 0,87 |

Ces essais utilisent une horloge simulée et des entrées idéales. Ils ne mesurent ni le confort humain, ni les performances du rendu.

## Contrôle local des voix

`python3 offline/roboticdancebattle-audio.py "Robotic Dance Battle Stems.zip" "Robotic Dance Battle MIDI.zip"` utilise NumPy et FFmpeg. Les deux archives privées restent hors du jeu. Leurs empreintes correspondent à la conduite V2. Le master décodé à 48 kHz contient 9 062 400 échantillons par canal. Le contrôle retire les 1 105 premiers échantillons des stems MP3 bruts uniquement. Les données V2 contiennent déjà les corrections de temps.

Niveaux RMS en dBFS, avec un plancher de calcul de −120. La colonne mono correspond à la moyenne des deux canaux du master. Les deux dernières colonnes mesurent directement les stems décodés.

| Fenêtre sur le master (s) | Gauche | Droite | Mono | Lead Vocals | Bass |
|---|---:|---:|---:|---:|---:|
| 72,775–73,425 | −23,06 | −23,06 | −23,17 | −25,62 | −58,21 |
| 73,575–74,250 | −17,85 | −17,78 | −17,98 | −120,00 | −18,14 |
| 111,000–111,450 | −25,08 | −25,41 | −25,29 | −24,90 | −80,68 |
| 111,450–111,950 | −18,72 | −18,84 | −18,87 | −84,10 | −19,21 |
| 139,560–141,630 | −17,76 | −18,01 | −18,29 | −52,79 | −21,40 |
| 156,025–156,480 | −19,85 | −19,80 | −19,86 | −119,49 | −21,10 |
| 170,850–171,300 | −24,34 | −24,78 | −24,72 | −22,87 | −42,13 |
| 185,675–186,195 | −20,23 | −20,33 | −20,34 | −120,00 | −19,82 |

La réponse grave se lit dans Bass pendant les deux premiers échanges. Les niveaux gauche et droite diffèrent de moins de 0,1 dB sur les deux « Hello ». La partition laisse les voix seules puis marque le premier appui à 74,730 s. Les 100 ms de batterie à partir de 74,262 et 74,730 s mesurent respectivement −18,24 et −13,46 dBFS. Ce contrôle du signal ne remplace pas une écoute au casque.
