# Anatomie et mouvement des trois êtres

[Œil et fleur](poses.webp) · [Face, trois quarts, profil et intrados](angles.webp) · [Études des partenaires](duo.webp) · [Silhouettes](formes0.webp) · [Silhouettes allégées](formes1.webp) · [Mesures](verify.txt)

Les vues en couleur sont des études de volume dans Cycles, sur fond sombre avec émission et transmission coupées. Les silhouettes noires emploient les triangles des binaires et la composition des matrices de `rig.js`. Elles isolent les deux corps à focale constante de profil, de trois quarts et de face. Les images du jeu restent la référence pour le cadrage et les matières.

## Correspondances et commandes

Les coordonnées locales de l'export sont X vers la droite, Y vers le haut, Z vers l'observateur. Chaque action porte le nom de sa commande et de son pivot. Les images 1 à 49 de la bibliothèque représentent la course normalisée de 0 à 1. Les commandes se superposent dans une chaîne de pivots. Le temps de chaque geste est donné par [cosmos-motion.js](../../../cosmos-motion.js). Le tableau donne les coûts en triangles pour un exemplaire.

| Collection | Pivots | Complet / allégé | Mouvement et identité |
|---|---:|---:|---|
| core | 14 | 3 254 / 2 342 | Regard sur Y et X autour du centre, ±0,39 et ±0,24 rad, neutre à 0,5. `bass` pousse les couches de 0,24 vers l’avant. `kick` enfonce le noyau de 0,58. `tension` rétracte les lèvres. `bloom` avance le germe et rabat le col d’obsidienne en calice. `pullA/B` étirent les prises attachées aux pivots Socket A et B. |
| blades | 46 | 3 184 / 944 | Les 14 talons de l’iris décrivent une contraction oblique sur `kick`. La lame portant les deux filets Cicatrice garde son pivot dans la corolle. `unfold` tourne le diaphragme de 0,37 rad, `split` écarte les quartiers, `bloom` les retourne. |
| crown | 30 | 3 528 / 672 | `sector0` à `sector6` relèvent séparément sept faisceaux de trois lames. `kick` écarte les bases de 0,48. `branch` étend les ramifications avec une torsion de −0,46 rad. |
| lids | 46 | 5 488 / 3 808 | `upper` et `lower` commandent deux hémi-coques sur X, courses de 1,48 et 1,33 rad. `closed` rentre les pièces internes. `bud` recouvre la couture. `bloom` retourne le pied de chaque pli. `branch` prolonge le geste sur l’ourlet et découvre le même revers de nacre. |
| orbits | 42 | 3 024 / 1 728 | Trois axes indépendants sur `gyro`, six segments chacun. `unfold` fait pivoter leurs moyeux. `split` dissocie les tranches. `branch` les abaisse pour soutenir la fleur. |
| amethyst | 38 | 4 076 / 2 972 | Tête orientée par `bend`, six pivots de rachis, quatre poignets et vingt rayons. `glide` suit le mouvement avec retard. Les filaments de queue prolongent la crête violette. |
| aureole | 40 | 2 878 / 2 182 | Cœur comprimé par `kick`, manteau de douze sépales sur `fan`, ailes commandées par `wing` et poignets sur `glide`. Le diadème or conserve des vides entre ses segments. |

Le modèle allégé retire filets et bifurcations secondaires. Les surfaces sont articulées par sections rigides. Leur approximation est surtout visible aux raccords des ourlets dans les vues rapprochées. Il n'y a pas de changement de parent entre le sommeil et le jardin.

## Scène témoin et limites

[cosmos83.blend](../../../art/cosmos83.blend) assemble les trois êtres, deux satellites, les trois familles de passages et une caméra au format 568 × 320 à l'échelle 3. Les deux courbes de traction relient les prises aux têtes par des modificateurs Hook. Elles représentent l'axe des faisceaux du jeu. Les instants sont placés à la sous-image dans les actions. Les repères textuels de Blender sont arrondis à l'image la plus proche.

Cette scène d'étude contient 348 échantillons des trajectoires, dont les trois drops et les onze attaques périphériques. Entre deux échantillons, les courbes interpolent linéairement. Le jeu réévalue ses commandes au temps exact, y compris les impacts brefs entre deux échantillons. Le fond, les gestes et l'éclairage du jeu ne sont pas inclus dans cette étude.

Après réouverture, les 25 matrices locales de chacun des 256 pivots de l'Œil et des corps correspondent aux exports à 0,0000051 près par coefficient. À 16 instants, pour chaque pivot portant des sommets, on choisit le sommet exporté le plus éloigné du pivot dans les deux niveaux de détail. On compare sa position en coordonnées du monde, calculée par la hiérarchie de Blender et par `poseRig`, en tenant compte des rotations de montage, du miroir et de la course caméra. Écart maximal observé sur 4 256 points inférieur à 0,0045 unité. Le contrôle utilise les coordonnées locales quantifiées du binaire.

La première corolle se déroulait derrière le noyau. La rotation inverse sur X et la séparation de l'ourlet ont ramené la face nacrée au premier plan. La première fermeture laissait les lames dépasser et la contraction du niveau allégé était trop faible. Le retrait des couches à la fermeture et la correction de l'arc du talon ont résolu ces deux défauts dans les études. Au repos puis sur l'impact, la distance minimale des sommets de l'iris à l'axe passe de 0,474 à 0,163 en détail complet et de 0,919 à 0,365 en détail réduit.

## Reproduction

Dans une copie de travail depuis la racine, avec Blender 4.3.2, Node 24, Python et Pillow. Conserver les éventuelles retouches manuelles à part avant de reconstruire. Les commandes supposent que les récifs et les données de mouvement sont déjà produits.

```sh
for stem in iris83 partners83; do
  blender -b -t 3 --python-exit-code 1 -P offline/$stem-blender.py -- "$PWD"
  IRIS_STUDY=/tmp/study blender -b art/$stem.blend -t 2 --python-exit-code 1 -P offline/iris83-verify.py -- "$PWD"
done
node offline/cosmos-stage.mjs
node offline/iris83-probes.mjs
blender -b -t 3 --python-exit-code 1 -P offline/cosmos-stage.py -- "$PWD"
blender -b art/cosmos83.blend -t 3 --python-exit-code 1 -P offline/cosmos-stage-verify.py -- "$PWD"
python3 offline/iris83-sheets.py
node --test cosmos-sculpture.test.js
```
