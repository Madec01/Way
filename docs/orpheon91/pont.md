# Prototype B · La traverse d'Orphéon

[Scène Blender montée](../../art/pont91.blend) · [Modélisation](../../offline/pont91-art.py) · [Conducteur](../../pont91.js) · [Test géométrique](../../pont91.test.js)

## Décision de mise en scène

Le bras arrive **9,504 unités avant le buste**. Une portée de bronze à six tirants prolonge l'épaule droite. Dans le sens du trajet on dépasse donc la main, la manchette, le coude et ses brides avant les appuis du tablier. La voie ne vise pas le centre du visage. Elle arrive dans la baie voûtée à sa droite. À l'aplomb du poignet, le dessus du passage sort naturellement du champ frontal. La contre-plongée sert à inspecter la pièce à cette même station.

Les deux rotors à volutes occupent des portiques de 44 unités de large. Chaque paire coulisse sur ses propres rails. Les degrés de liberté des épaules, du cou, des mains et du plastron réutilisent les clips du Maestro 89. Le pont, ses paliers et la chambre des turbines restent fixes dans le repère du morceau.

| Master (s) | Station de la voie | Geste et transmission |
|---|---:|---|
| 118 à 120,2969 | 1097,39 au départ | La traverse de S1151 se déverrouille à 118,4579. Les tirants laissent apparaître la seconde paire à S1164. |
| 122,15 | 1155,58 | La seconde paire atteint sa pleine ouverture. Les deux appuis et les premiers pupitres se lisent à travers l'écart des rotors. |
| 125,86 | 1166,36 | La préparation du bras commence à 123,19. Le poignet passe du sommet du geste à l'ictus. La chambre de basse à S1175 répond. |
| 129,53 | 1176,27 | Le regard change de rive. L'impulsion se propage aux volets à S1187,5. |
| 131,6 | 1184 | Passage sous l'avant-bras articulé au joint 37. Le plastron reste à S1193,504. |
| 135 | 1195,57 | La voie a dépassé l'axe du buste et rejoint les premiers claviers de toiture. |

## Contrôles et corrections

Sur les images du premier passage dans le jeu, le visage quittait trop tôt le cadre. Le buste a reculé de 5,94 unités et le masque a été élargi. Le point de passage sous le bras est resté fixe. Les images du deuxième passage ont montré le chevauchement de la visière et du bras à 125,86 s. Une paire de vérins cervicaux relève désormais la tête, avec un biais du regard vers la voie.

De haut en bas, les trois rendus WebGL de la même descente du bras. Premier prototype sans les pupitres, avant-bras prolongé avec le masque partiellement caché, puis correction du regard et de la hauteur du masque. À 129,53 s dans la vue en paysage avec roulis, le visage sort du cadre et la lecture repose sur l'avant-bras et les volets. La vue de face ne montre plus l'avant-bras à la verticale du joueur.

![Trois états du prototype à la descente du bras](pont-passes.jpg)

Le test lit les triangles des deux variantes de l'export. Pour chaque pièce, 511 poses de 118 à 135 s à 30 Hz sont évaluées à partir de l'horloge absolue. La boîte englobante de chaque triangle est comparée au gabarit X ±1, Y ±1,2. Pour le chef, le point bas conservateur du plafond est de 2,182 au-dessus de l'axe, soit 0,982 de marge. Ce test porte sur le pack pont91, pas sur l'ensemble des modules voisins.

À 131,6 s une verticale part de la station réelle du joueur. Les coordonnées barycentriques calculées dans les triangles projetés au sol du seul avant-bras donnent un premier contact à **Y = 3,972** en qualité normale et allégée. Il s'agit d'une intersection géométrique avec le membre. Sa visibilité à l'écran dépend de la perspective.

## Reconstruction et inspection

Depuis la racine du dépôt, avec Blender 4.3 et Node disponibles, lancer les commandes suivantes.

```sh
blender -b -t 3 --python-exit-code 1 -P offline/siege91-blender.py -- "$PWD"
blender -b -t 3 --python-exit-code 1 -P offline/pont91-blender.py -- "$PWD"
node --test pont91.test.js
```

La scène de travail reprend les positions réelles de stations91 entre S1090 et S1220, voie comprise. L'image 1 est à 118 s, l'image 341 à 131,6 s. Les poses d'inspection sont échantillonnées à 25 Hz dans le fichier Blender. Les clips individuels restent disponibles dans les actions. La lecture en jeu utilise les matrices locales exportées et les phases du master, sans arrondir le temps aux images de l'animation de travail.

Les caméras Axe, Élévation, Profil, Contreplongée et Revers donnent accès aux raccords. La perspective de référence de Blender reste rectiligne. Les images ci-dessous sont des inspections de géométrie sous Cycles. Les captures WebGL avec les gestes font foi pour le cadrage en jeu.

![Vues de contrôle Blender du Maestro et du passage](pont-assemblage.jpg)

De gauche à droite et de haut en bas, ouverture à 122,16 s, réponse à 125,88 s, élévation et revers à 125,8 s, profil du bras et verticale à 131,6 s. Ces vues ne mesurent pas la fluidité du jeu.
