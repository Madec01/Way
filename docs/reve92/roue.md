# La roue disloquée, de 103,864 à 135 secondes

Le freinage porte sur le chariot de scène et les pivots de la roue. L’œil et les notes gardent leur repère. La distance absolue du théâtre continue d’augmenter pendant la suspension.

## Conduite de scène

| Temps du master | Action et construction |
| --- | --- |
| 103,864–105,699 | Dix battants du plancher se redressent par paires. Deux prises au bord des trappes suivent la transformation des charnières. Les balcons plongent sous la scène. |
| 104,776–110,291 | Les portants opposés portent successivement la gravité sur les quatre faces. Les volées de douze marches changent de direction dès 107,532. Le drapé remonte à 108,452 devant les poulies. Chaînes et lests suivent des pendules locaux. |
| 110,291–118,558 | Trois tambours, séparés de 6,35 unités en profondeur, se disloquent. Le premier tourne de 90°, le deuxième de −180°. Le troisième attend 115,321 puis tourne de 45°. Chaque secteur s’écarte et présente son dos, ses contrefiches et les tirants de ses attaches. |
| 119–121,664 | Les pivots s’arrêtent, sauf le dossier de la clé gauche. La main retourne la clé entre 119,478 et 120,834. Cette accalmie reste sonore. La moyenne du deuxième canal de lumière de tides.json passe de 181 (117 s) à 115 (119 s) puis 117 (120 s). |
| 121,664–124,552 | Reprise sur la montée. Les six dalles alternées se verrouillent à partir de 122,232, espacées de 118 ms. L'écho passe au tambour suivant toutes les 240 ms. Les flancs se remettent en place puis la voûte se verrouille en dernier. |
| 129,016–134,494 | Les loges, le plancher, la voûte et la porte du foyer reviennent. Le soleil est formé des deux demi-disques du premier drop. L’ouverture prend un second élan à 129,936. Le cadre et la galerie de l’autre côté pivotent de 90°. Une volée d’escaliers conserve de l’élan pendant le passage. |

## Fabrication et contrôle

Depuis la racine du dépôt, avec Blender 4.3.2 et Node :

```sh
blender -b -t 2 --python-exit-code 1 -P offline/roue92-blender.py -- "$PWD"
node --test roue92.test.js
```

Le script construit et conserve les clips et leurs pivots dans `art/roue92.blend`. Le moteur lit leurs matrices locales échantillonnées dans `tracks/attraction2/roue92.json` et les maillages des deux niveaux de détail dans `roue92.bin`. La roue utilise 31 pivots pour 7 524 triangles, ou 6 428 triangles en version allégée. Les portants utilisent 20 pivots. Chaque tambour partage les mêmes maillages mais dispose d’une pose distincte.

Quatre tests vérifient la suspension, le verrouillage progressif, les volumes balayés par les sommets aux instants échantillonnés, la projection de la prise et la restitution des mêmes commandes de rendu après un saut temporel, avec des pas de 1/30, 1/60 et 1/120 s. Ces tests ne mesurent ni la cadence réelle ni toutes les intersections possibles entre faces.

La première passe sous Chromium a montré des revers trop minces et une prise perdue dans le bas du cadre. La deuxième ajoute des consoles et des feuillages de métal aux secteurs et sépare les travées du foyer. Inspection à 22 instants avec notes en 568 × 320 et 320 × 568. Deux essais supplémentaires à six instants de 118,75 à 122,1 s en paysage ont servi à avancer la prise sur le premier tambour et à réduire la course de ce secteur. Pour une caméra droite, hors décentrement du regard, la prise parcourt environ 47 px sur 320 et 84 px sur 568. Une note peut recouvrir un doigt brièvement. Les commandes gardent la priorité. Ces captures Chromium sur llvmpipe ne mesurent pas les performances sur téléphone.
