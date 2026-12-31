# Le Maestro et les quartiers suspendus

Le prototype B occupe les stations 1175 à 1204,3. L’accompagnement de toitures se prolonge après le cercle. Les distances sont celles de la voie développée, dans le sens du voyage. Les temps sont les secondes du master. La scène n’utilise aucun des anciens maillages du pont ou du chef.

## Construction et reprise

Depuis la racine, avec Blender 4.3.2 et Node, reconstruire d’abord les rues pour disposer de la voie `art/rues93.blend`, puis exécuter

```sh
blender -b -t 1 --python-exit-code 1 -P offline/couronne93-blender.py -- "$PWD"
blender -b -t 1 --python-exit-code 1 -P offline/couronne93-scene.py -- "$PWD"
EXHAUSTIVE=1 node --test couronne93.test.js
```

- `art/couronne93.blend` contient les six collections. Les pièces sont fixées à des pivots hiérarchisés. Les 49 images par clip sont échantillonnées en 25 poses locales dans `tracks/boss1/couronne93.json`. Les maillages des deux qualités partagent un fichier binaire et le même rig.
- `art/couronne93-scene.blend` assemble le passage de 118 à 135 s à 25 images/s. Le poste caméra suit la position réelle de la voie calculée par `railwayDistance`. La focale de travail Blender sert à l’inspection. Le jeu applique en plus la projection du morceau, le profil caméra et l’adaptation au format. La boîte filaire de 2,8 × 2,4 représente le passage réservé.
- Les commandes de `couronne93.js` échantillonnent directement les temps de contact et les mouvements de transmission. Une façade peut prendre du retard sur le mouvement du chef, jamais sur sa propre horloge.

## Conduite

| Temps | Mécanisme |
| --- | --- |
| 107,3539 à 111,0474 | Inclinaison du masque et levée de la main est pour l’appel |
| 114,7706 à 118,4579 | Écart des trois secteurs, prise d’élan du chef |
| 122,15 | Départ du demi-tour, puis reprises à 160 et 330 ms. Les trois quartiers de 90°, 120° et 150° sont tous refermés à 124,23 s. Neuf viaducs prolongent la jante vers le chef |
| 123,19 à 125,86 | Regard, coude ouest, poignet puis paume. Compression de la chambre à 125,8432 s, contact de la timbale à 125,86 s, pliage des étages à partir de 125,929 s |
| 129,5306 à 131,6 | Deuxième poussée sur la dent, vague des toits à 129,535 s, rotation des volets à 129,73 s. Le retard de 180 ms après la percussion est un choix de transmission. La voûte reste suspendue pendant le passage sous le bras |
| Dès 135 | Relais par quatorze îlots étagés, chacun avec deux volets de toiture. La vitesse d’onde est scénographique |

## Vérifications et limites

Dans les deux qualités, le test des sommets de l’avant-bras à la station 1184 donne une hauteur minimale de 2,54 m au-dessus de l’axe à 131,6 s, dans une bande de ±1,4 m de large de chaque côté et ±1,5 m de profondeur. Le test étendu balaie les poses du chef à 30 Hz de 108 à 132 s, le rappel de la roue et les 25 phases individuelles des volets et des façades. C’est une mesure des sommets par rapport au gabarit, pas une preuve d’absence de toute intersection entre triangles.

La peau et le feutre sont comparés sur les données quantifiées des deux qualités toutes les millisecondes de 125,29 à 126,39 s. Ils coïncident à moins de 1 mm de 125,86 à 125,924 s, y compris pendant la déformation, avec séparation positive avant et après. Les quatre tests passent, dont la comparaison des matrices de rendu après saut arrière.

L’inspection Chromium du jeu avec notes à 568 × 320 et 320 × 568 a motivé l’écartement des façades et le déplacement de la jante pour dégager le masque. À 125,86 s la frappe est visible en haut à gauche en paysage. La note bleue occupe une partie de la chambre basse. En approchant de l’avant-bras la paume sort latéralement du cadre avant que le bras soit franchi. Le contact de timbale a été vérifié en seconde passe en paysage. Les prises sur navigateur logiciel ne mesurent pas la fluidité Android.
