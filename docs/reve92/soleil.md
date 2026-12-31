# De la clef de voûte au tablier

![Six vues du moteur en paysage avec notes](soleil.jpg)

Les six vues ont été calculées hors temps réel avec Chromium, ANGLE et llvmpipe. Elles montrent la partition Voyage à 568 × 320 dans le moteur WebGL de RIFT, avec une sélection de gestes simulés. Le point de vue a également été inspecté à 320 × 568. Ces captures ne mesurent ni la cadence sur téléphone ni le confort tactile.

## Partition du décor

- Après le pincement de 20,46838 s, trois pierres partent sur la réponse à 20,9258 s. Leurs dos turquoise se dévoilent pendant la rotation. Les pierres reviennent à 22,7635, 23,22493 et 24,14379 s. La prise de la main sur le piton central suit le recul de la dernière pierre.
- Le rideau découvre le soleil intact. À 58,602 puis 58,82946 s, les deux demi-cintres partent sur des orbites opposées. Les objets gardent leurs voussoirs et leurs gravures jusque dans le tablier. Les dernières clés de chaque mouvement ménagent un léger rebond. Le soleil se referme à 62,06874 s.
- Les deux vagues de touches franchissent la voie à deux hauteurs. Seize rangs de deux demi-claviers de six marches rejoignent le pont à partir de 61,3573 s, sur les notes de synthé. Chaque rang progresse en cascade. Les marches pivotent ensuite par rangées en gradins, puis en voûte. La pression des touches reste associée aux hauteurs du synthé.

La première passe plaçait la couronne trop près de la caméra pendant la séparation. La seconde a redessiné les trajectoires Blender, différé la rupture jusqu'à la double attaque, rapproché le premier clavier et retardé l'arrivée sous le pont. Les poses dépendent du temps du master et de la distance analytique de la caméra.

## Reproduction

Depuis la racine, avec Blender 4.3.2 et Node, lancer

```sh
blender -b -t 2 --python-exit-code 1 -P offline/soleil92-blender.py -- "$PWD"
node --test soleil92.test.js
```

Le test contrôle la synchronisation avec les notes du synthé, les pivots, la position du piton, la fermeture du cadran et le dégagement radial des sommets de chaque modèle à 49 phases, dans les deux niveaux de détail. Cet échantillonnage local ne prouve pas l'absence de toute intersection entre décors.
