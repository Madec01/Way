# Volumes de passage et biomes

[Scène Blender 4.3.2](../../../art/reefs83.blend) · [Données de l’export](../../../tracks/attraction2/reefs83.json) · [Géométrie](../../../tracks/attraction2/reefs83.bin) · [Réouverture](reopen.txt) · [Mesures](bounds.json)

![Projections de face et sections horizontales des huit rangées](sections.png)

Les huit collections de travail sont espacées de 17 unités dans la scène d’étude. Chaque action utilise la plage 1–49 de Blender. Les 25 échantillons par pivot décrivent une commande normalisée entre 0 et 1. Le moteur réemploie le même pivot dans les deux niveaux de détail. Les variantes légères simplifient les surfaces et retirent les filets secondaires. Les coûts sont en triangles par instance.

| Collection | Fonction et matériau | Mouvements locaux | Complet / allégé |
|---|---|---|---:|
| rosette | Clefs d’améthyste, entrelacs dorés et pointes nacrées | 14 clefs alternent ouverture et impact | 9 184 / 2 585 |
| breach | Deux rives d’obsidienne cassées aux joints violets | 18 strates s’écartent et se redressent | 4 932 / 2 466 |
| calyx | Trois étages de plis, nervures et revers des sépales | 21 pétales répondent à la ramification, à la basse et aux kicks | 8 022 / 3 472 |
| reef | Arche de schiste et prismes du premier plan | Inclinaison des 10 îlots sur la basse et le synthé | 2 240 / 1 140 |
| moon | Astre d’indigo et anneau cristallin segmenté | Écliptique et corps indépendants | 4 032 / 936 |
| pearl | Satellite de nacre à veines d’or | Légère déformation axiale | 1 456 / 480 |
| garden | Fleur secondaire aux neuf nervures | Déploiement alterné autour du cristal | 1 568 / 882 |
| shoal | Méduse, graine et éventail | Orientations et contractions sur trois commandes distinctes | 1 344 / 558 |

## Mesure de la garde

Le test lit les sommets et les indices binaires. Il vérifie que les trois sommets de chaque face dépendent d’un même pivot sans parent animé. Pour chaque pivot de passage, il projette toutes les positions animées sur l’axe radial de son ancrage au repos. Les 25 poses de chaque sommet restent dans le même demi-plan extérieur. Toutes les interpolations linéaires des matrices et tous les points des triangles y restent également. On prend le minimum des deux niveaux de détail, on applique l’échelle réelle, puis on soustrait la longueur du décentrage de chaque rangée. Le miroir horizontal conserve les distances. Cette méthode donne une borne inférieure continue du rayon libre à l’axe de passage.

Les intervalles ci-dessous englobent toutes les positions possibles des faces avant et arrière. Les centres indiquent la traversée du plan de montage. Les valeurs d’entrée et sortie ont été arrondies vers l’extérieur au centième de seconde. La garde concerne les volumes de ces rangées, indépendamment de la visibilité des gestes ou des autres objets. Les deux formats mesurés sont 844 × 390 et 390 × 844.

| Passage | Entrée–sortie à 3,15 u/s | À 2,45 u/s | Centres des rangées (s) | Rayon libre garanti |
|---|---|---|---|---:|
| Rosace | 63,55–68,61 | 63,42–68,79 | 64 · 68 | 3,47 u |
| Faille | 111,39–120,65 | 111,22–120,83 | 112 · 116 · 120 | 3,53 u |
| Corolle | 153,98–158,62 | 153,83–158,80 | 154,5 · 156 · 158 | 3,44 u |

## Reproduction

Utiliser une copie de travail pour la reconstruction, qui recrée la scène d’étude. Les figures demandent Python, NumPy et Matplotlib.

```sh
blender -b -t 3 --python-exit-code 1 -P offline/reefs83-blender.py -- "$PWD"
blender -b art/reefs83.blend -t 2 --python-exit-code 1 -P offline/iris83-verify.py -- "$PWD"
node --test cosmos-reefs.test.js cosmos-rig.test.js
REEF_AUDIT=1 node cosmos-reefs.test.js | sed -n '1,/^}$/p' > docs/cosmos83/reefs/bounds.json
python3 offline/reefs83-sections.py
```
