# La travée du marteau

[Scène Blender de contrôle](../../art/viaduc91-scene.blend) · [Machines et clips](../../art/viaduc91.blend) · [Ancrages WebGL](../../viaduc91.js) · [Contrôles géométriques](../../viaduc91.test.js)

## Un pont pour deux interprètes

Le bassin du lourd entre dans le collier de la pile gauche. Sa première mailloche traverse la voie et frappe une chambre portée par une pile autonome sur la rive opposée. Le recouvrement en profondeur des bras vient de cette implantation. La seconde charpente porte un agile plus haut, caréné de vermillon. Les carters étagés du lourd et la double crête de l'agile permettent de les identifier en lumière de travail.

Les clips utilisent la conduite continue de `orch89.js` et les attaques de `orch89-score.js`. Les pivots de cette travée sont propres au nouvel entraxe. L’index 0 est la pile immobile. Le bassin et le rachis ont les indices 1 et 2, le plastron et la nuque les indices 3 et 4. Chaque bras porte une suspension, une épaule, un coude et un poignet. Les indices 8 et 14 portent les mailloches. Les membranes occupent 9 et 15, les contrepoids 10 et 16.

| Machine | Abscisse développée | Bassin, axe transversal | Emprise HD / allégée en triangles |
|---|---:|---:|---:|
| Pieu amont | 592,56 | −7,5 | 13 540 / 6 982 |
| Marteau transversal | 705,5486 | −8 | 13 888 / 7 333 |
| Pile des tendeurs | 773 | +7,6 | 13 468 / 6 909 |

Le feutre atteint le centre de la peau à 70,94 s en (3,47 · 1,685 · 715,6186) dans le repère transversal, vertical et développé. La verticale de la caméra en (0 · 0 · 705,5486) rencontre le dessous du bras. Les cordes à 74,3697 s et l’agile à 74,39 s gardent leurs deux dates. Le second percussionniste est déjà en préparation quand le premier frappe. La voie et les haubans sont les modèles de `siege91.blend`, placés aux abscisses 647 et 762 pour les deux portiques. La scène d’inspection contient une fosse de contrôle dédiée. La projection perspective Blender et ses berges simplifiées diffèrent du panorama et de la projection déformée du jeu.

## Inspection Blender

Ouvrir la scène d’assemblage à l’image 7094 et lire les images 6550 à 7750 à 100 images par seconde. La caméra A utilise la distance du jeu. Les autres caméras restent fixes. La voie est dépliée suivant Y, la verticale est Z et l’origine correspond au passage sous le bras. Le volume filaire repère le joueur et reste exclu des rendus.

| Vue | Inspection |
|---|---|
| [Ensemble](viaduc/travee.jpg) · [face](viaduc/coupe.jpg) | Voie continue, deux piles et leur écart |
| [Profil](viaduc/profil.jpg) · [trois quarts](viaduc/agile.jpg) · [arrière](viaduc/arriere.jpg) | Leviers et ancrages |
| [Dessous](viaduc/dessous.jpg) · [contact](viaduc/joint.jpg) | Poignet à droite et contact du feutre |
| [Compression](viaduc/effort.jpg) · [retrait du bras](viaduc/contrepoids.jpg) | Recul de la peau à 70,97 s et rebond à 71,03 s |
| [Bassin monté](viaduc/bassin-complet.jpg) · [sans le lourd](viaduc/bassin-retrait.jpg) | Collier entre les deux consoles, chambre en place |
| [Chambre montée](viaduc/timbale-complet.jpg) · [sans la timbale](viaduc/timbale-retrait.jpg) | Tirants et berceau de la peau, bras en place |

Ces vues de travail utilisent l’éclairage neutre de Blender Workbench, sans émission ni notes. L’assemblage est échantillonné toutes les 10 ms pour l’inspection. Le jeu évalue chaque canal au temps absolu du master.

## Corrections et mesures

La première implantation recadrait trop tôt le pieu amont à 58,94 s et l’agile à 74,39 s. Les piles ont été reculées de 5 et 19 unités. À 71,15 s l’agile reste lointain, sa réponse est plus petite que celle du lourd. La première passe montrait des revers trop nus. La seconde apporte des côtes symétriques, des conduites dorsales, une coursive au poignet, des bagues et des témoins sous le levier. Une inversion sur le retour des bras non traversants a été corrigée.

Une vérification supplémentaire sur les faces elles-mêmes a révélé un défaut du modèle allégé. La décimation conservait le point haut de la bordure et abaissait le centre d’environ 0,17 unité. La nouvelle règle d’export exclut les peaux de cette réduction et ajoute seulement 84 triangles par machine allégée. La géométrie haute définition avant et après correction est identique octet pour octet.

Les tests exploitent directement les sommets quantifiés des deux résolutions. Les 127 coups lourds et les 218 coups agiles sont évalués avec l’alternance intégrale. Au centre, la distance maximale du feutre à la peau vaut moins de 0,000001 unité pour une tolérance de 0,001, soit un pas d’export. À +99 ms, le retrait vertical minimal sur les trois machines dépasse 0,51. Un balayage de 46 poses sous compression maximale laisse au moins 0,69 unité au-delà du gabarit X ±1 et Y ±1,2. Le rayon vertical à 70,94 s rencontre le bras à 3,9319 en HD et 4,0236 en qualité réduite. Ces vérifications par échantillons ne prouvent pas l’absence de toute intersection à tous les instants.

## Reconstruire depuis la racine

Le script d’assemblage requiert la source de voie déjà générée et Node disponible dans le PATH. Ajouter `--shots` après le séparateur recrée les images, comme ci-dessous.

```sh
blender -b -t 2 --python-exit-code 1 -P offline/siege91-blender.py -- "$PWD"
blender -b -t 2 --python-exit-code 1 -P offline/viaduc91-blender.py -- "$PWD"
LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=2 EGL_PLATFORM=surfaceless blender -b art/viaduc91.blend -t 2 --python-exit-code 1 -P offline/viaduc91-scene.py -- --shots "$PWD"
node --test viaduc91.test.js
```
