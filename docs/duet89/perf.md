# Défilement mesuré en jeu

Chromium 156, ANGLE Mesa llvmpipe LLVM 19.1.7, 4 CPU partagés. Quatre lectures en parallèle. Le coût inclut la concurrence des captures et des autres tâches sur la machine. Un même profil et une même taille sont comparés, avec une charge externe variable. Le temps de rendu CPU mesure la soumission des commandes et non leur exécution GPU. Les compteurs de mémoire couvrent le tas JavaScript. Les dimensions internes sont celles de la dernière image. Les deux valeurs de profil représentent le paysage 568 × 320 et le portrait 320 × 568 forcé en qualité adaptative basse. L’horloge est celle du master décodé. Le précompte est exclu des quantiles.

| Morceau | Profil | Version | Fin s | Images | Méd. ms | p95 | p99 | >33,3 ms | Pic ±1 s par drop (ms) | Appels max | Triangles max | Tas max Mo | CPU méd. ms | Prêt ms | Fin px |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| boss1 | wide | [V88](playboss188wide.json) | 147.5 | 516 | 287.2 | 570 | 1015.1 | 515 | [1272.3, 338.9] | 17 | 146070 | 22.5 | 3.4 | 16093 | 448×252 |
| boss1 | wide | [V89](playboss189wide.json) | 147.54 | 310 | 470.2 | 1019.4 | 2119.2 | 308 | [1501.4, 682.6] | 19 | 150055 | 19.1 | 7.1 | 22792 | 448×252 |
| boss1 | light | [V88](playboss188light.json) | 147.46 | 584 | 249.8 | 490.6 | 844.9 | 584 | [301.5, 351.9] | 17 | 109525 | 22.4 | 3.6 | 15473 | 251×446 |
| boss1 | light | [V89](playboss189light.json) | 147.46 | 363 | 424.3 | 907.3 | 1594.7 | 363 | [760.1, 780.5] | 19 | 111706 | 25.4 | 7 | 21872 | 251×446 |
| attraction2 | wide | [V88](playattraction288wide.json) | 166.32 | 821 | 197.2 | 378.2 | 674.8 | 820 | [365.8, 226.5, 229.9] | 19 | 66644 | 19.6 | 4.7 | 15113 | 448×252 |
| attraction2 | wide | [V89](playattraction289wide.json) | 166.27 | 479 | 330.4 | 771.5 | 1451 | 478 | [754.6, 401.6, 346.4] | 19 | 90860 | 21.6 | 8.3 | 19502 | 448×252 |
| attraction2 | light | [V88](playattraction288light.json) | 166.31 | 1229 | 124.7 | 280 | 480.3 | 1229 | [312.8, 227.2, 212.2] | 19 | 34416 | 19.9 | 4.3 | 16160 | 251×446 |
| attraction2 | light | [V89](playattraction289light.json) | 166.36 | 751 | 230.3 | 484.3 | 837.3 | 750 | [566.8, 378.1, 302.4] | 19 | 51880 | 23.5 | 6.5 | 21827 | 251×446 |
