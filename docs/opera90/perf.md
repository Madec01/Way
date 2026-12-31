# Défilement mesuré en jeu

Chromium 156, ANGLE Mesa llvmpipe LLVM 19.1.7, 4 CPU partagés. Deux lectures en parallèle. Le coût inclut la concurrence des captures et des autres tâches sur la machine. Un même profil et une même taille sont comparés, avec une charge externe variable. Le temps de rendu CPU mesure la soumission des commandes et non leur exécution GPU. Les compteurs de mémoire couvrent le tas JavaScript. Les dimensions internes sont celles de la dernière image. Les deux valeurs de profil représentent le paysage 568 × 320 et le portrait 320 × 568 forcé en qualité adaptative basse. L’horloge est celle du master décodé. Le précompte est exclu des quantiles.

| Morceau | Profil | Version | Dernier échantillon s | Images | Méd. ms | p95 | p99 | Max ms | >33,3 ms | Pic ±1 s par drop (ms) | Appels max | Triangles max | Tas max Mo | CPU méd. ms | Prêt ms | Fin px |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| attraction2 | wide | [V89](playattraction289wide.json) | 166.25 | 687 | 217.9 | 406.5 | 686.3 | 2903.7 | 686 | [332.8, 356.9, 481.6] | 19 | 90860 | 22.7 | 4.1 | 11464 | 448×252 |
| attraction2 | wide | [V90](playattraction290wide.json) | 166.06 | 684 | 205.5 | 527 | 870 | 1870.3 | 683 | [377.7, 347.8, 432.9] | 35 | 149601 | 25.7 | 3.4 | 8881 | 448×252 |
| attraction2 | light | [V89](playattraction289light.json) | 166.23 | 1059 | 142.6 | 271.3 | 460.8 | 1829.2 | 1058 | [242.5, 183.3, 386.6] | 19 | 51880 | 27.6 | 4.2 | 13927 | 251×446 |
| attraction2 | light | [V90](playattraction290light.json) | 166.19 | 925 | 158.6 | 351.1 | 557.3 | 2166.6 | 925 | [405.4, 320.5, 302] | 29 | 77179 | 27.0 | 3.3 | 8071 | 251×446 |
