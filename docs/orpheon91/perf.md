# Défilement mesuré en jeu

Chromium 156, ANGLE Mesa llvmpipe LLVM 19.1.7, 4 CPU partagés. Deux lectures en parallèle. Le coût inclut la concurrence des captures et des autres tâches sur la machine. Un même profil et une même taille sont comparés, avec une charge externe variable. Le temps de rendu CPU mesure la soumission des commandes et non leur exécution GPU. Les compteurs de mémoire couvrent le tas JavaScript. Les dimensions internes sont celles de la dernière image. Les deux valeurs de profil représentent le paysage 568 × 320 et le portrait 320 × 568 forcé en qualité adaptative basse. L’horloge est celle du master décodé. Le précompte est exclu des quantiles.

| Morceau | Profil | Version | Dernier échantillon s | Images | Méd. ms | p95 | p99 | Max ms | >33,3 ms | Pic ±1 s par repère (ms) | Appels max | Triangles max | Tas max Mo | CPU méd. ms | Prêt ms | Fin px |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| boss1 | wide | [V90](playboss190wide.json) | 147.19 | 421 | 277 | 832 | 1486.9 | 5661 | 420 | [1526.4, 291.5, 382.4, 436.6] | 19 | 150290 | 26.9 | 4.1 | 15547 | 448×252 |
| boss1 | wide | [V91](playboss191wide.json) | 147.39 | 690 | 195.5 | 468.2 | 1015.2 | 3315.3 | 689 | [557.2, 512.1, 273.2, 305.2] | 19 | 108468 | 29.9 | 3 | 11576 | 448×252 |
| boss1 | light | [V90](playboss190light.json) | 147.42 | 503 | 238.2 | 711.2 | 1238.2 | 2866.7 | 502 | [1896.8, 340.7, 454.5, 315] | 19 | 110539 | 25.6 | 4.2 | 16934 | 251×446 |
| boss1 | light | [V91](playboss191light.json) | 147.39 | 729 | 175.7 | 464.9 | 963.1 | 2167.4 | 729 | [622.8, 489.1, 267, 316.3] | 19 | 83890 | 32.9 | 2.9 | 11605 | 251×446 |

Les pics par repère suivent 22,49, 70,94, 122,15 et 131,6 s. Dans les deux versions les images à plus de 33,3 ms sont majoritaires. Cette machine ne valide donc ni 30 ni 60 images/s. Le profil de charge du système varie entre les deux séries. Aucune extrapolation à un téléphone ne peut en être tirée. Les lectures avec les trois exports V91 sont celles retenues. Une première tentative en cours d’export, où le chargement du pont avait échoué en paysage, a été écartée. La colonne Prêt correspond au temps entre la navigation et la disponibilité du bouton, introduction comprise.

| Version | Profil | Pic de soumission de compilation ou liaison ms | Plus longue image à (s) | Ressources 3D V91 (octets) |
|---|---|---:|---:|---:|
| 90 | wide | 0.70 | 4.15 | 0 |
| 90 | light | 0.10 | 1.41 | 0 |
| 91 | wide | 0.10 | 1.91 | 4661016 |
| 91 | light | 0.00 | 14.65 | 4661016 |
