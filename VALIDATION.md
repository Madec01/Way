# Boss 1 • Rapport musical et validation

## Données

Le MP3 stéréo à 48 kHz a une durée de conteneur de 147,480 s et une durée décodée de 147,4535 s. Aucune coupe de silence. L’empreinte est enregistrée dans chaque partition. Les autres compositions du joueur restent hors du dépôt.

| Mesure | Résultat |
|---|---:|
| BPM Essentia | 129,93 |
| BPM médian sur huit temps | 130,02 |
| Confiance rythmique brute Essentia | 1,33 |
| Temps et débuts de mesures estimés | 317 et 80 |
| Subdivisions intermédiaires | 948 |
| Attaques retenues | 423 |
| Candidats Basic Pitch et phrases | 1 462 et 63 |

1 171 candidats ont une confiance fusionnée inférieure à 0,6. Une grande partie provient d’harmoniques ou d’instruments secondaires. La sélection croise le contour Melodia, les attaques et le contexte de la phrase. La séparation HPSS sur le mix ne donne pas une transcription certaine de chaque instrument. Les entrées percussives à 22,469 et 122,147 s sont classées comme drops probables. La grille devient moins fiable dans la fin peu marquée.

## Comparaison des 30 premières secondes

L’essai automatique sur l’extrait seul surpondérait les coupes, avec 13 coupes pour 23 gestes en Normal. Sur le mix complet, les seuils relatifs sont différents. Le générateur final espace les coupes et réserve les combinaisons aux indices convergents. Les 30 premières secondes du Normal comportent 27 départs. L’alternative manuelle en propose 34 et donne plus de place aux contretemps. Elle privilégie les maintiens à 7,864 et 11,396 s, puis relie la descente entre 15,148 et 20,644 s en un seul ruban. Le geste de droite accompagne les frappes de gauche à 16,926 et 18,808 s. Le fichier reference.rift.json est séparé du Normal complet.

| Difficulté | Tap | Slice | Hold | Flow | Total |
|---|---:|---:|---:|---:|---:|
| Accessible | 39 | 8 | 26 | 15 | 88 |
| Normal | 113 | 38 | 18 | 18 | 187 |
| Expert | 122 | 55 | 10 | 22 | 209 |

## Vérifications reproductibles

- Le signal de contrôle passe de 130 à 112 BPM. Les médianes locales relevées sont 130,02 et 112,40 BPM. Le 90e percentile de distance entre clics attendus et attaques est inférieur à 35 ms. Le test vérifie aussi un son tenu, des contours montants et descendants, une syncope et un accord de gestes.
- Les tests JavaScript rejouent les quatre partitions à 30, 60 et 120 images/s avec des contacts synthétiques. Ils vérifient l’empreinte, les sources, les intervalles par main, les positions et la vitesse des rubans. Deux contacts initiaux différents convergeant vers le même centre reçoivent le même score. Une sortie courte se récupère. Un abandon prolongé, une mauvaise direction ou un relâchement absent sont pénalisés.
- Les horloges sont vérifiées à 0, 73,7 et 147,45 s par simulation. Le curseur et les clics emploient le temps musical. La correction tactile affecte la saisie et le jugement, la correction visuelle affecte seulement le dessin. Une correction constante ne résout pas une erreur locale de transcription.
- L’extrait manuel a été terminé en Chromium avec 34 réussites consécutives et 99 % de précision lors de l’essai automatisé. Ces essais ne mesurent ni le confort physique, ni la sortie sonore d’un téléphone ou d’un casque Bluetooth. Les clics servent au contrôle auditif humain dans l’Atelier ou avec preview.py.
