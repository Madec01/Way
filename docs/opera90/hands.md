# Les mains musiciennes

[Planche WebGL des contacts en gros plan](hands.jpg)

Chaque ligne montre la préparation, le contact, la réaction et le retour. Les quatre premières reprennent les quatre gestes de 40,88977 à 43,64432 s. Viennent ensuite le contrepoids, la membrane, la corde puis la prise de corniche. La planche isole les modèles du jeu avec leur rig et leur pilote de pose dans une lumière de diagnostic. Les angles de vue changent pour montrer les pièces derrière les doigts.

## Fabrication

Depuis la racine du dépôt, sous Blender 4.3.2 puis Node, lancer

```sh
blender -b -t 1 --python-exit-code 1 -P offline/hands90-blender.py -- "$PWD"
node --test hands90.test.js drape90.test.js
```

Dans `art/hands90.blend`, chaque collection contient une loge, le soufflet plissé, un carpe articulé, la coque de paume, les phalanges, le pouce opposable et la mécanique de destination. Les objets vides « Contact » indiquent les points d'appui. Les animations locales sont indépendantes. Les images 1 à 49 de Blender balayent leurs amplitudes. L'export lit 25 matrices par canal animé. `handPose` les combine à la phase de chaque action mesurée depuis le master. Le pincement peut donc rester en charge sans dériver pendant un mouvement de décor. Le miroir change la latéralité de toute la mécanique.

| Collection | Fonction | Triangles | Allégée | Pivots |
|---|---|---:|---:|---:|
| clavier | Index, double frappe et marteau | 8 766 | 3 011 | 28 |
| ressort | Frappe des articulations sur plaque | 8 430 | 3 126 | 28 |
| verrou | Sept profils de pênes et sept courses distinctes | 9 456 | 3 371 | 30 |
| tension | Membrane et cinq résonateurs en cascade | 7 830 | 2 961 | 26 |
| pince | Corde entre deux chevilles | 7 722 | 2 719 | 22 |
| salon | Corniches, velours, quatre écarts de doigts | 7 826 | 2 717 | 25 |

## Reprises après inspection

* Le premier clavier montrait un seul doigt sur les quatre impacts. Le deuxième geste abaisse maintenant deux pulpes, le troisième libère le marteau et le dernier utilise une main repliée.
* Le premier fil passait à côté de la pulpe. Deux segments de longueur compensée tournent désormais autour des chevilles. La main tire de 0,336 unité entre les phases −0,43 et 0. La vibration part du point atteint et décroît. Le premier export allégé supprimait un sommet de la jonction et causait 0,012 unité d'écart. Le profil de contact est désormais conservé aux deux niveaux.
* Les doigts arrière de la première pince risquaient de traverser le velours. Le flanc de l'auriculaire vient maintenant au repère du piton, les quatre pulpes portent sur la prise et le pouce appuie devant. Le gant reste côté spectateur. La poignée et sa fronce voyagent avec le piton.

## Contrôle des contacts

La tolérance locale vaut 0,002 unité pour une pulpe de diamètre 0,27, soit moins de 0,75 % de ce diamètre. Les quatre tests des mains relisent les sommets quantifiés des deux exports après composition des matrices. Ils vérifient 15 phases pour chacune des 18 variantes de frappe et prise, ainsi que 49 positions de traction sur les deux demi-cordes. Le support et le doigt partagent le même chariot pendant la pression. Une transformation commune du panneau conserve la coïncidence. Les tests de drapé suivent séparément les pitons au cours de l'ouverture.

Sur ces échantillons, la pénétration mesurée des pulpes et articulations dans le plan d'appui est inférieure à 0,0000001 unité. L'écart au repère de frappe reste inférieur à 0,000004 unité et celui du fil à 0,000007 unité. La projection est bornée à moins d'un huitième de pixel pour les frappes à une profondeur d'au moins trois unités, avec les hauteurs 320, 390, 568 et 844, un gain horizontal majoré à 2,12 et une échelle maximale de 0,74. Ces mesures concernent les surfaces de contact désignées. Elles ne constituent pas une détection générale des collisions de toutes les pièces du théâtre.
