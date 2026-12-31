# Les dessous du théâtre

Chaque travée mesure huit unités. Dans Blender, la scène de travail aligne les six modèles, côté public vers −X. Dans le jeu, la galerie droite est à X = 4 au repos. Les trois autres faces utilisent le même repère tourné autour de l'axe du passage. Les modèles présentent des détails différents au recto et au verso. Le même pivot entraîne les deux surfaces.

| Modèle | Détail près du joueur | Triangles proches | Triangles allégés | Articulations |
| --- | --- | ---: | ---: | ---: |
| box | Deux loges, velours plissé, moulures cintrées, balcons bombés | 2 588 | 1 292 | 18 |
| keys | Touches en relief, axes de bascule et transmission aux marteaux du revers | 2 700 | 932 | 27 |
| floor | Dalles de laque rétractables, filets, bielles, gradins sous la voie | 2 896 | 1 064 | 39 |
| roof | Voûtains et cordes obliques déployables | 1 632 | 1 048 | 39 |
| bridge | Tablier central, deux rives ouvertes et suspentes | 1 620 | 1 004 | 15 |
| stairs | Volées inversées sur paliers mobiles, porte haute en ogive | 2 668 | 1 116 | 17 |

## Animation

Le pivot du panneau se trouve en (0,5 – 0 – 0). À l'angle θ de retournement, un coulisseau compense une partie du débattement par une translation de 3,51 × sin(θ) vers les coulisses. Sans ce retrait, une arête de la travée passerait près du centre du tunnel. Les matrices locales sont échantillonnées sur 25 positions dans Blender. Le moteur interpole ces échantillons, compose les chaînes articulées et bascule les faces avec des phases indépendantes.

Les canaux note0 à note11 activent séparément les touches et leurs renvois, les dalles, les cordes et les lamelles de fond. Les canaux fan et split commandent les voûtains, paliers et panneaux télescopiques. Le souffle des loges et du tissu ainsi que les rochets ont leurs propres articulations. Les valeurs sont reçues à partir de la position musicale, sans simulation cumulative.

## Reproduire et vérifier

Depuis la racine du dépôt avec Blender 4.3.2 et Node, lancer

```sh
blender -b -t 1 --python-exit-code 1 -P offline/loges90-blender.py -- "$PWD"
node --test loges90.test.js
```

Le script produit art/loges90.blend et les deux fichiers loges90 dans tracks/attraction2. Les trois tests vérifient la transmission des douze notes, les points d’ancrage des montants à 121 phases interpolées et la géométrie exportée des douze variantes. Pour chaque sommet, sur 25 phases de bascule et huit combinaisons de charge, les tests imposent |Z| < 4, |Y| < 4, 4 + X > |Y| et X > −0,36. La première condition évite le débordement longitudinal, la troisième partage les angles de la galerie en secteurs disjoints. Une mortaise de la version allégée empiétait sur le secteur voisin pendant la première passe. Son retrait a supprimé cet empiétement dans les phases testées.

Ces mesures concernent les modules seuls. Elles ne démontrent ni le contact exact des mains ni la fluidité sur un téléphone physique. Les premières vues de jeu ont été examinées à l'approche du rideau et pendant les bascules. Une vue isolée du recto et du revers a guidé la seconde passe sur les escaliers et sous les dalles.
