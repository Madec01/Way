# Le ruban et les tribunes

Le point de repère est une touche d'ivoire, noire au revers sous un réseau de cinq nervures bleu pétrole. Son barillet de laiton, son filet et son crochet appartiennent au même pivot pendant l'ouverture du clavier puis la rotation. Le modèle garde le même index de sommet et les mêmes articulations entre les poses.

## Construction Blender

À la racine du dépôt, avec Blender 4.3.2, l’export s’obtient ainsi.

```sh
blender -b -t 2 --python-exit-code 1 -P offline/ruban92-blender.py -- "$PWD"
node --test ruban92.test.js
```

Le script fabrique `art/ruban92.blend`, `tracks/attraction2/ruban92.json` et `tracks/attraction2/ruban92.bin`. La scène sert de bibliothèque de clips. Les 25 échantillons de chaque pivot sont relus indépendamment selon les instruments. La disposition des instances et leur horloge commune se trouvent dans `ruban92.js`.

| Collection | Fonction | Pivots | Triangles par instance proche / lointaine |
|---|---|---:|---:|
| warp | Traverses à quatre lames, arceaux, brides, cabochons | 6 | 692 / 560 |
| under | Seconde galerie ajourée, en contrebas | 1 | 408 / 408 |
| tribune | Huit touches articulées et gravées, marche, pression et retournement | 25 | 3 008 / 1 280 |
| ciliary | Huit segments biseautés du muscle circulaire | 9 | 1 824 / 672 |

## Repères dans le master

- De 135 à 147,968 s, le mur gauche traverse le plafond et rejoint le plancher. La rotation de 270° est distribuée dans l'espace. Les traverses se rapprochent à la sortie. Les interstices ménagent des vues sur une galerie secondaire. Le front de contraction utilise le décalage entre la pression de l'Œil et sa réplique. Le décor ralentit selon le rail commun.
- À 147,968 s, les tribunes s'ouvrent par quarts décalés de 117 ms. À 148,30 s, le premier quart a dépassé la moitié du clip et le dernier n'a pas démarré. Les marches basculent sur leurs tourillons et le cadre devient un muscle annulaire.
- À 148,884 s, toutes les travées sont ouvertes. Le rayon des tribunes descend à 75,9 % et celui du muscle à 78,4 % de la valeur au repos. Cette différence donne du relief à la contraction. Après la détente, les segments identiques partagent un appel instancié par anneau.
- De 149,8 à 153,5 s, le premier barillet lance une cascade de tours complets. Leurs poses intermédiaires préservent le sens du tour. Les notes pilotent huit lames par quart dont les affectations sont décalées entre les côtés. Les mains, les fibres du stroma et la galerie miniature dans la pupille sont gérées séparément dans `cosmos.js`.
- De 164,282 à 165,1192 s, la pression reste au maximum jusqu'à la détente progressive.

## Contrôles

Les sept tests de ce module vérifient la torsion, les rotations exportées, les retards, l'impact, la tenue finale, le dégagement radial des sommets et une recherche temporelle sur les deux qualités. Le contrôle radial échantillonne les déformations avec pression maximale et vérifie que les sommets restent à plus de deux unités de l'axe. Il ne prouve pas l'absence de toute intersection entre maillages. Les contrôles d'image sont distincts.

Après une première lecture trop uniforme du stroma, la seconde passe a espacé les rangées de fibres entre les côtés sans retirer celles des mains. Le mur rejoint maintenant le plancher et le retard de la dernière travée a été réduit pour que le dernier quart soit déplié avant la contraction. Relecture hors temps réel sous Chromium avec le rendu du jeu et les notes, en 568 × 320 et 320 × 568, à 147,96, 148,32, 148,62, 148,884, 149,13, 150,6, 152, 154, 158,1, 164,5 et 165,6 s. À 148,32 s les deux familles de matériaux sont visibles. À 148,884 s le pourtour du muscle apparaît devant les faisceaux. À 165,6 s l'ouverture de l'Œil se réduit à une fente. Ces images ne mesurent pas la cadence d'un téléphone.
