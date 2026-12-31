# Transfert des danses

Les cinq actions proviennent de RIFT_Robots_Danses.blend, reconstruit localement sous Blender 4.3.2 par le script fourni. Les indices ci-dessous commencent après suppression de la trame de calibration. Le mouvement est lu sur l’armature à 120 i/s, exporté à 30 poses/s en millimètres puis interpolé selon le temps du master.

| Action CMU | Images Blender | Secondes | Interprète |
|---|---|---|---|
| 85_03 UpRightSequence | 670–914 | 45,46–48,15 | Étincelle |
| 85_04 FancyFootWork | 344–608 et 648–960 | 48,50–52,18 et 60,12–64,90 | Étincelle |
| 85_08 Helicopter | 508–976 | 126,86–130,05 | Étincelle |
| 85_05 HandStandKicks | 392–1168 | 130,12–134,65 | Cargo |
| 85_10 EndofBreakDance | 422–750 | 134,65–137,493 | Cargo |

Le script Blender extrait les positions mondiales des os en les ramenant au repère Y haut du robot. Dans robot110.js, Hips donne le bassin, Head et les deux Arm orientent le tronc, Leg et ForeArm déterminent le plan de flexion, Foot et Hand donnent les cibles et ToeBase le cap des semelles. Les trois morphologies partagent ces pivots. Le contrôleur ne reçoit aucune prise CMU. L’échelle des segments, les butées de sol, les appuis, le recentrage de l’inversion et les fondus de 240 ms sont calculés dans le moteur. Seules les tiges coulissantes changent de longueur. La bibliothèque de gestes complémentaires, dont le double toucher, le salut, le Running Man, les blocages et les vagues, est écrite pour le jeu puis reportée en courbes Blender éditables. La scène Choregraphie.blend contient les poses sur supports fixes à 24 poses/s.

## Régénération depuis la racine du jeu

    blender -b art/roboticdancebattle/RIFT_Robots_Danses.blend -P offline/dance110.py
    blender -b -t 3 -P offline/robots110.py
    node offline/contacts110.mjs --bake
    blender -b art/roboticdancebattle/Atelier.blend -t 3 -P offline/bake110.py

Le test échantillonne à 120 Hz les centres des contacts de semelles et de paumes sur les 23 intervalles explicitement fixés, hors fondus. Dérive et écart vertical inférieurs à 1e-14 unité locale sur ces intervalles. La mesure porte sur les cibles au centre des surfaces, sans mesurer la rotation du bord des semelles ni les collisions entre carters. Le script compare également les poses échantillonnées dans les deux sens et contrôle l’immobilité du grand avant sa réponse. La comparaison filmée reprend une image sur six de la prise 85_04 entre les images 345 et 597, à la vitesse ajustée du jeu.

## Droits et crédits

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

Sujet 85 du CMU Graphics Lab, conversion BVH par Bruce Hahne. Liens individuels et SHA-256 dans sync.json, rubrique danceSource. [Notice de diffusion, section USAGE RIGHTS](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt), version 1.1 du 26 juin 2010.

> CMU places no restrictions on the use of the original dataset, and I
> (Bruce) place no additional restrictions on the use of this particular
> BVH conversion.

Aucun autre pack externe incorporé. Les téléchargements Running Man, Body Roll, Chassé et Kick Ball Change de Mocai demandent un compte. [La licence](https://mocai.ai/motions/licence) autorise les œuvres terminées et interdit de partager les mouvements eux-mêmes. La page KevDev ne précise pas les droits de redistribution des sources. Le lien Rokoko fourni a renvoyé HTTP 404. Aucun export Mixamo obtenu.
