# Les prises et les fibres du Théâtre du Regard

## Fabrication

Depuis la racine du dépôt, avec Blender 4.3.2 et Node, reconstruire puis vérifier les fichiers avec

```sh
blender -b -t 1 --python-exit-code 1 -P offline/drape90-blender.py -- "$PWD"
node --test drape90.test.js
```

[Le fichier Blender](../../art/drape90.blend) contient les pièces, pivots, matériaux et clips. [Le script des formes](../../offline/drape90-art.py) reconstruit les surfaces et [l’exporteur commun](../../offline/rig-export.py) échantillonne les rotations et translations locales. Les [matrices](../../tracks/attraction2/drape90.json) occupent 138 359 octets et les [géométries](../../tracks/attraction2/drape90.bin) 1 100 040 octets, avant transport compressé.

| Module | Instances par motif | Triangles par instance | Version allégée | Articulations par instance |
| --- | ---: | ---: | ---: | ---: |
| Pan de rideau | 2 | 5 400 | 4 572 | 2 |
| Quart d'archivolte | 4 | 3 030 | 2 058 | 2 |
| Quart de stroma | 4 | 2 004 | 1 464 | 19 |

## Direction des mouvements

Le rideau de velours est pincé à la taille et lesté de festons. Le rail comprime les plis horizontalement en gardant fixe le bord extérieur. Le piton de laiton est indépendant de la compression afin que le doigt trouve toujours la même prise. Le second changement de forme sépare les quatre quartiers de l’archivolte en dégageant l’axe du regard. Les deux prises sont calculées dans [drape90.js](../../drape90.js) avant rotation, miroir ou projection.

Chaque secteur du stroma dispose de six charnières. La face de porcelaine pivote de 1,47 radian et révèle le faisceau sculpté sur son revers. Une rangée complète porte 240 fibres, chacune couronnée de laiton à sa racine. Leur teinte et leur relief reprennent les harmoniques angulaires 72, 23, 7, 39 et 105 de la fonction `ocular` dans [cosmos.js](../../cosmos.js). La modulation radiale est échantillonnée entre 0,88 et 1,915. Les nervures supplémentaires sont retirées dans le modèle léger. Le canal `squeeze` contracte ces pièces en XY, indépendamment du retournement `unfold` et du rappel amorti `wave`.

## Vérifications ciblées

Les neuf tests de [drape90.test.js](../../drape90.test.js) ont réussi sur les deux niveaux de détail. Les contrôles portent sur 49 poses par rail, intermédiaires compris, avec un écart inférieur à 0,001 unité entre la prise et le sommet du piton exporté. Au repos, le rayon intérieur des fibres déployées est de 3,20 unités, puis de 1,65 au resserrement maximal, à 0,01 près. Les valeurs sont locales avant mise à l'échelle et projection. Ces contrôles ne mesurent ni la position des mains dans la scène assemblée, ni les performances du téléphone.

La prise finale est un sommet de nervure commun aux deux résolutions. Les 25 poses contrôlées dans chaque secteur restent à moins de 0,001 unité du sommet visé. Le test des deux iris mesure le bord de la pupille de `globe89` et le rayon intérieur de `stroma0` après application du canal `squeeze` de `regard`, sans mouvement de caméra. Sur les échantillons 148,800, 148,855, 148,884, 148,940 et 149,100 secondes, chaque rayon atteint son minimum au troisième instant et remonte sur les deux suivants. Le même résultat est retrouvé après retour arrière. Cette mesure est géométrique et indépendante de la mise en scène dans le jeu.

Au rayon de référence 1,51 du dessin de l'iris, le contrôle des 240 stries vérifie sur les sommets du modèle allégé déployé la direction angulaire, le choix entre les deux pigments et la profondeur de sculpture. L'écart entre le relief attendu et la crête exportée reste inférieur à 0,001 unité.
