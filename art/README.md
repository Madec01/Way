# Kitsune, le messager

Le masque de renard, le rouleau porté dans le dos et les lames de l’armure sont modélisés pour WAY. Le personnage utilise un seul maillage de 6 956 triangles et une armature de 37 os, dont deux chaînes pour les pans de l’écharpe. Aucun modèle ni texture externe n’est requis.

## Examiner les mouvements

Ouvrir `kitsune.blend` dans Blender 4.3.2. La barre d’espace lance la course. Pour voir le squelette, réactiver les superpositions de la vue 3D, sélectionner **Kitsune • Rig** et ouvrir le mode Pose. Dans l’éditeur d’actions, changer l’action et ajuster la fin de la plage de lecture.

| Action | Images à 60 i/s | Mouvement |
| --- | --- | --- |
| Sprint | 1–36 | Cycle de deux foulées sur 3,6 m |
| Bond | 1–34 | Flexion, impulsion, envol et réception |
| Glissade | 1–35 | Appui sur le talon et abaissement du bassin |
| Droite, Gauche | 1–17 | Inclinaison et transfert du poids |
| Tir | 1–19 | Extension du bras et recul |

Dans le jeu, le déplacement du sol pilote la phase de course. Le tir ne remplace que la pose du haut du corps. La durée d’un saut ou d’une glissade suit la partition.

## Régénérer le modèle

Le générateur `kitsune.py` est la source des deux livrables. Toute modification manuelle du fichier Blender doit être sauvegardée séparément avant une régénération. Le script remplace `art/kitsune.blend` et `kitsune.json` à partir des définitions de géométrie et de mouvement du script. Depuis la racine du dépôt, avec Blender dans le PATH,

```sh
blender -b --python-exit-code 1 --python art/kitsune.py
node --test runner.test.js
```

Le navigateur charge uniquement le JSON et `runner.js`. Les coordonnées sont stockées au dixième de millimètre, les composantes des quaternions sont quantifiées sur 16 bits signés. Le moteur interpole les poses selon l’horloge du morceau. Le test vérifie la position de la pointe des deux pieds à 30, 60 et 120 images par seconde pendant les appuis.
