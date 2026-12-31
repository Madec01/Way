# Acte III · Orphéon, les chevaliers du viaduc

## Fabrication

Depuis la racine du dépôt, avec Blender 4.3.2 et Node, reconstruire d’abord la bibliothèque, puis la scène d’assemblage.

```sh
blender -b -t 2 --python-exit-code 1 -P offline/arche93-blender.py -- "$PWD"
blender -b art/arche93.blend -t 2 --python-exit-code 1 -P offline/arche93-scene.py -- "$PWD"
node --test arche93.test.js
```

Le premier script exécute les profils de construction dans `offline/arche93-art.py` et le sérialiseur partagé. Il produit les maillages et les animations articulées de `art/arche93.blend`, plus `tracks/boss1/arche93.bin` et son index JSON. Le second utilise les repères d’inspection et la caméra de la scène V91, les bras V93 et les douze caissons V93. Dans `art/arche93-scene.blend`, l’image 7094 correspond à 70,94 s. Les deux bandes témoin sous la caméra indiquent le chemin et le gabarit filaire indique le dégagement. La scène de contrôle déroule la voie sur un axe droit sans courbure de projection. Le défilement rendu et les poses dérivent de la même distance absolue.

## Partitions mécaniques

- Le premier chevalier porte deux yeux à optiques et une cuirasse à cinq chevrons. Sa pile est à la station 601 pour laisser le feutre visible sur les écrans étroits. Le collier à compas suit le tambour intérieur jusqu'à 58,94 s, puis ses deux moitiés plongent et s'écartent jusqu'à la station 619.
- Le percussionniste lourd enjambe le joueur à 705,5486. La portée du bras reprend les points d'attache V91. La charpente à lampes, la chaudière, les roulements, les mailloches, les timbales nervurées et les contrepoids sont remodelés. Le troisième automate rouge occupe la station 773. Les commandes de frappe restent celles des instruments V91.
- Les deux travées se séparent avec 190 ms de décalage. Chaque voussoir à tôle émaillée comprend deux mâchoires, une clé, une lucarne et deux dents. Les panneaux gauches remontent et les droits s’enroulent sous la voie. Le rappel sur les cordes à 74,3697 s et l'arrimage à 74,39 s sont deux phases distinctes de la même pose. Les travées s’assemblent à 766 et 790.
- Les piles de pompage relaient les frappes à 607 et 726. Les onze éventails de câbles se regroupent dans un appel de rendu. Trois tours à registres en amont et trois gorges de cuivre évidées guident la sortie. Les huit lèvres articulées de chaque pavillon se déploient en cascade depuis les attaques à 76,0052, 79,6981 et 83,396 s.

## Contrôles et limites

Les tests réappliquent les calculs des contacts de V91 aux nouveaux triangles exportés. Ils vérifient les deux niveaux géométriques, les 127 attaques du lourd et les 218 de l’agile, le dégagement, l’absence de pénétration des feutres entre les frappes à 100 Hz sur le passage utile, la garde des travées à 121 poses, les deux derniers crans, la projection horizontale du feutre en portrait stable et la reproductibilité après repositionnement. La garde verticale mesurée sous le bras à la frappe est de 3,599 unités. Il s’agit du gabarit de circulation, pas d’une simulation de tous les contacts entre tous les mécanismes.

Les vues de contrôle du jeu ont motivé une seconde passe sur les optiques et les bras, les attaches de verrouillage, la position du premier batteur et son cerclage. L’inspection en navigateur logiciel ne mesure ni les performances GPU Android ni le confort sur un vrai téléphone.
