# Le volcan vivant · animatique et peau du Phénix

Depuis la racine du dépôt, sous Blender 4.3.2

```sh
blender -b -t 2 --python-exit-code 1 -P art/phoenix123.py
node --test phoenix119.test.js phoenix123.test.js
```

Le script réutilise le dessin et l'éditeur de courbes de [phoenix.py](phoenix.py). Il construit [phoenix123.blend](phoenix123.blend), `tracks/myboy/phoenix123.bin` et `tracks/myboy/phoenix123-lite.bin`. La scène historique, ses retouches et les deux anciens binaires sont préservés. Seules les variantes 123 sont appelées par le jeu. Les retouches pérennes sont à porter dans le script de fabrication.

Dans l’éditeur d’actions, suivre Mother.Rig (léger, X −30) ou Mother.Rig.001 (détaillé, X 0). Définition légère et détaillée partagent 134 os et 24 actions pour la mère, 63 os et 6 actions pour les ailes du joueur. Les surfaces de la mère comptent 9 300 et 29 920 triangles. Le couvre-épaule, le gorgerin et les plumes de l’attache du joueur prolongent le dessin d’origine. Un deuxième os pondéré sur la tige entraîne les grandes rémiges, la queue et la crête. Les raccords du cou et des ailes mélangent localement l’influence de l’os dominant avec celle du parent. Le format 19 octets complète le sommet ancien avec un indice secondaire et sa pondération sur 255. La peau reste dessinée en un appel par personnage.

## Conduite des actions

- Hammer, Port et Starboard couvrent 700 ms. Le torse part avant les cervicales. Le contact se situe à la phase 0,452 du clip, afin que le bas de l'arc du bec coïncide avec 75,85 s compte tenu de la superposition avec Pull et Call. Les épaules, les coudes puis les poignets répondent avec retard. Les coudes sont les attaches de chaînes.
- Wheel est calé sur les guitares à 77,356, 78,200, 79,382, 80,392 et 81,403 s. Le bec décrit l’orbite, la crête suit par faisceaux. Call reste commandé par l’enveloppe vocale indépendamment de la direction du crâne. Regard et pauses respiratoires suivent le lac puis le don de la flamme.
- Stroke décompose la prise d’air, la poussée et le retour replié. La mère et le joueur partagent quinze impulsions entre 162,140 et 188,590 s, décalées de 45 ms. Les transitions de roulis Scoop, la plongée Dive et le plané Glide déplacent le centre de masse. Cast désolidarise trois rémiges par aile pendant la tension et les réintègre au départ. Les plumes de Scatter se libèrent à partir de 194,4 s.
- Les lentes contractions et l’onde de vent s’amortissent selon la distance aux accents du master. Le profil réduit atténue les amplitudes et supprime la vrille du corps. Le rig calcule les poses sans intégration entre deux images.

Les vérifications de déformation comparent des points pondérés extraits après évaluation de Stroke à l’image 46 dans Blender et la même phase dans Three. La vérification de champ projette un sommet sur trois du modèle léger à plusieurs moments critiques en portrait et paysage. Il s’agit d’un échantillonnage, sans garantie d’absence d’intersection sur chaque triangle à chaque image ni avec un roulis ajouté par le joueur.
