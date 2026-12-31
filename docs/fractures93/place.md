# La rotonde, acte II

Le prototype C couvre le coup de 22,47 s puis sa propagation de l'intérieur vers l'extérieur. La place se disloque autour de l'axe de la voie. Les deux couronnes tournent à contresens des terrasses et le bâtiment de gauche bascule au-dessus de la sortie. À la fin du trajet, les secteurs conservent leurs dents, leur revers et la marque bleue. L'assemblage retrouve le même cercle, 26 unités au-delà de son origine dans le repère du premier moyeu.

## Reconstruction

Depuis la racine du dépôt, avec Blender 4.3.2 et Node 24, exécuter

```sh
blender -b -t 2 --python-exit-code 1 -P offline/place93-blender.py -- "$PWD"
node --test place93.test.js
```

Le script fabrique cinq modules dans `art/place93.blend`. Le second fichier, `art/place93-scene.blend`, contient un assemblage à maillages liés et pivots éditables avec voie, gabarit et repères d'appui. Les 49 images des clips représentent les phases mécaniques individuelles. Le moteur combine les 25 poses échantillonnées de chaque articulation au temps absolu de la musique. Dans la scène d'étude, tous les clips avancent ensemble. Pour revoir l'orchestration complète, utiliser le jeu.

| Module | Articulations | Triangles | Triangles allégés |
| --- | ---: | ---: | ---: |
| Disque et frappe | 15 | 2 668 | 1 796 |
| Dalles et terrasses | 19 | 2 340 | 1 677 |
| Couronne | 3 | 2 444 | 908 |
| Passerelle | 1 | 2 136 | 1 344 |
| Sommier de neuf leviers | 37 | 5 868 | 3 762 |

## Conduite et contrôles

- **22,4426 à 22,548 s.** L'appel termine l'armement. Le maillet atteint le plan du disque à 22,47 s et le suit pendant son enfoncement à partir de 22,49 s. La première simplification du modèle laissait un vide de 0,084 unité en qualité basse. Deux solides de contact indépendants préservent les surfaces au changement de détail. Les tests comparent les hauteurs transformées des sommets exportés, avec une tolérance de 0,002 unité. À 30 images/s les deux dates peuvent tomber dans la même image.
- **22,49 à 29,30 s.** La déformation des lames est décalée de 45 ms par rang. Les blocs changent d'axe, s'élèvent puis se calent sur leurs butées. Le flanc gauche passe de x = −12 à l'axe de la voie, 6,34 unités au-dessus. Les chambres de basse alternent par trois et les soupapes prennent les frappes agiles suivantes.
- **35,383 à 42,7653 s.** Le sommier se redresse, les touches s'engagent à 37,2345 s et les contrepoids répondent aux coups lourds. Les leviers 0, 2, 4, 6, 7, 9, 11, 13 et 20 de la façade gauche reprennent les neuf commandes de l'accord de 42,7653 s.
- **42,9947 à 44,6088 s.** Le levier 20 de cette façade se relève avant les huit autres. Le fichier musical contient aussi une nouvelle attaque à 42,9996 s, seulement 4,9 ms après la fin précédente. Pour rendre le premier retour lisible, la façade d'en face reprend cette attaque.
- **Vers 51 s.** Les derniers sommiers pivotent et deviennent des paliers horizontaux vers les lyres du pont.

## Périmètre des preuves

Les huit tests couvrent les commandes musicales, le contact, le réassemblage, la rotation de la passerelle, les limites du format et la reproductibilité après saut. Le contrôle de dégagement radial échantillonne les sommets aux deux niveaux de détail. Ce contrôle ne garantit pas l'absence de toute intersection entre pièces mobiles.

Inspection par échantillons du rendu WebGL du jeu avec notes, sous Chromium avec ANGLE et llvmpipe, en 568 × 320 et 320 × 568. Les cadres étroits montrent principalement le contact et le bord du disque. Le bras du percussionniste est plus lisible en paysage. Ces observations sont distinctes d'une mesure de performances sur Android. La transmission à la passerelle est mécanique et n'utilise aucun nuage de vapeur pour masquer les raccords.
