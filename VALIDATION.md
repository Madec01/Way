# Catalogue RIFT

| Titre | BPM médian | Attaques | Phrases | Accessible | Normal | Expert |
|---|---:|---:|---:|---:|---:|---:|
| Boss 1 | 130,01 | 423 | 63 | 93 | 184 | 216 |
| Boss 3 | 109,99 | 881 | 133 | 140 | 299 | 407 |
| Mywork | 130,01 | 1 067 | 126 | 160 | 322 | 409 |
| 28012022 · Remastered | 122,01 | 1 086 | 95 | 143 | 298 | 402 |
| Desert 3 | 140,02 | 755 | 79 | 180 | 325 | 432 |
| Attraction 2 | 130,58 | 960 | 130 | 136 | 282 | 348 |
| EVI 6 | 130,01 | 807 | 157 | 171 | 309 | 401 |
| Zen | 109,96 | 528 | 193 | 155 | 272 | 385 |

Les nombres de gestes indiquent les partitions intégrales avant les adaptations pour une main et Flow solo. Les quatre titres de la V24 conservent les octets des MP3 fournis, y compris les pochettes. Les simulations à 30, 60 et 120 images par seconde vérifient les gestes sur toute la durée de chaque difficulté. Les tests de position Quad et une main couvrent les deux orientations.

Pour Attraction 2, le seuil absolu ne détectait aucun drop. Trois reprises relatives à 56,076 s, 103,864 s et 147,968 s déclenchent les ouvertures du décor. Le morceau contient peu de notes stables suffisamment longues pour un maintien. En Normal, les 282 gestes comprennent 210 frappes, 66 coupes et 6 Flow. Aucun maintien artificiel n’a été ajouté.

Sur Boss 1 avant ajustement, la distance médiane des 423 attaques au pic de variation spectrale le plus proche était de 4,3 ms. Cette comparaison entre détecteurs ne mesure pas la latence du téléphone. Le recalage est local et préserve les départs éloignés de toute attaque nette. Les partitions des titres ajoutés sont générées et contrôlées automatiquement. La qualité musicale reste à juger à l’oreille.

# Boss 1 • Rapport musical et validation

## Données

Le MP3 stéréo à 48 kHz a une durée de conteneur de 147,480 s et une durée décodée de 147,4535 s. Aucune coupe de silence. L’empreinte est enregistrée dans chaque partition.

| Mesure | Résultat |
|---|---:|
| BPM Essentia | 129,93 |
| BPM médian sur huit temps | 130,01 |
| Confiance rythmique brute Essentia | 1,33 |
| Temps et débuts de mesures estimés | 317 et 80 |
| Subdivisions intermédiaires | 948 |
| Attaques retenues | 423 |
| Candidats Basic Pitch et phrases | 1 462 et 63 |

1 172 candidats ont une confiance fusionnée inférieure à 0,6. Une grande partie provient d’harmoniques ou d’instruments secondaires. La sélection croise le contour Melodia, les attaques et le contexte de la phrase. La séparation HPSS sur le mix ne donne pas une transcription certaine de chaque instrument. Les entrées percussives à 22,490 et 122,150 s sont classées comme drops probables. La grille devient moins fiable dans la fin peu marquée.

## Comparaison des 30 premières secondes

L’essai automatique sur l’extrait seul surpondérait les coupes, avec 13 coupes pour 23 gestes en Normal. Sur le mix complet, les seuils relatifs sont différents. Le générateur final espace les coupes et réserve les combinaisons aux indices convergents. Les 30 premières secondes du Normal comportent 24 départs. L’alternative manuelle en propose 34 et donne plus de place aux contretemps. Elle privilégie les maintiens à 7,864 et 11,396 s, puis relie la descente entre 15,148 et 20,644 s en un seul ruban. Le geste de droite accompagne les frappes de gauche à 16,926 et 18,808 s. Le fichier reference.rift.json est séparé du Normal complet.

| Difficulté | Tap | Slice | Hold | Flow | Total |
|---|---:|---:|---:|---:|---:|
| Accessible | 43 | 12 | 24 | 14 | 93 |
| Normal | 107 | 40 | 20 | 17 | 184 |
| Expert | 128 | 57 | 10 | 21 | 216 |

## Vérifications reproductibles

- Le signal de contrôle passe de 130 à 112 BPM. Les médianes locales relevées sont 129,87 et 111,94 BPM. Le 90e percentile de distance entre clics attendus et attaques est inférieur à 35 ms. Le test vérifie aussi un son tenu, des contours montants et descendants, une syncope et un accord de gestes.
- Les tests JavaScript rejouent les douze partitions et l’extrait manuel à 30, 60 et 120 images/s avec des contacts synthétiques. Ils vérifient l’empreinte, les sources, les intervalles par main, les positions et la vitesse des rubans. Deux contacts initiaux différents convergeant vers le même centre reçoivent le même score. Une sortie courte se récupère. Un abandon prolongé, une mauvaise direction ou un relâchement absent sont pénalisés.
- Les horloges sont vérifiées à 0, 73,7 et 147,45 s par simulation. Le curseur et les clics emploient le temps musical. La correction tactile affecte la saisie et le jugement, la correction visuelle affecte seulement le dessin. Une correction constante ne résout pas une erreur locale de transcription.
- L’extrait manuel a été terminé en Chromium avec 34 réussites consécutives et 99 % de précision lors de l’essai automatisé. Ces essais ne mesurent ni le confort physique, ni la sortie sonore d’un téléphone ou d’un casque Bluetooth. Les clics servent au contrôle auditif humain dans l’Atelier ou avec preview.py.
