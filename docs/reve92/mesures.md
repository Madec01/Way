# Temps d’image mesurés

Chromium 156 sous Linux, ANGLE et Mesa llvmpipe. Les deux vues jouent simultanément avec le MP3 et les notes, sur la même machine virtuelle à quatre cœurs. Profils du banc V90 repris sans modification. Ce sont des rendus logiciels avec instrumentation. La charge système peut varier entre les deux séries. La mesure inclut le coût des autres tâches sur cette machine. Elle ne prédit pas la cadence sur GPU mobile.

Le profil paysage maintient le rendu de référence, le portrait simule une dégradation de budget par cinq appels initiaux de paceFrame. Le mode auto reste sélectionné dans les préférences. Les entrées de jeu sont rejouées par le banc. Les intervalles sont mesurés entre débuts de rendu après le compte à rebours. La moyenne en images par seconde est calculée sur la somme des intervalles. Les fenêtres couvrent les 2 secondes avant et les 4 secondes après chaque drop.

| Version | Vue | Zone | Images | i/s | médiane ms | p95 ms | triangles médians | appels médians | JS médian ms |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| 90 | wide | Tout | 853 | 5.06 | 170.1 | 344.6 | 65265 | 20 | 2.9 |
| 90 | wide | 56.076 | 29 | 4.86 | 201.9 | 251.8 | 85227 | 21 | 3.1 |
| 90 | wide | 103.864 | 34 | 5.66 | 169.55 | 235.5 | 77414.0 | 20.0 | 2.45 |
| 90 | wide | 147.968 | 18 | 3.01 | 325.6 | 447.1 | 136621.0 | 28.5 | 3.15 |
| 92 | wide | Tout | 667 | 3.96 | 226 | 411.8 | 76907 | 23 | 3.8 |
| 92 | wide | 56.076 | 25 | 4.11 | 246.5 | 330.9 | 89077 | 28 | 4.5 |
| 92 | wide | 103.864 | 24 | 4.07 | 229.1 | 397.3 | 117931.0 | 25.0 | 3.7 |
| 92 | wide | 147.968 | 18 | 2.93 | 282.6 | 615.5 | 118016.0 | 31.5 | 4.25 |
| 90 | light | Tout | 1103 | 6.55 | 133.4 | 267.6 | 39174 | 19 | 3 |
| 90 | light | 56.076 | 38 | 6.39 | 159.75 | 190.5 | 53278.0 | 21.0 | 3.0 |
| 90 | light | 103.864 | 46 | 7.61 | 127.95 | 222.2 | 42871.0 | 20.0 | 2.4 |
| 90 | light | 147.968 | 26 | 4.15 | 227.35 | 404.4 | 67347.0 | 25.5 | 3.1 |
| 92 | light | Tout | 867 | 5.14 | 178.8 | 319.6 | 52897 | 23 | 3.5 |
| 92 | light | 56.076 | 32 | 5.33 | 192.85 | 291.2 | 65553.0 | 28.0 | 4.5 |
| 92 | light | 103.864 | 30 | 4.99 | 175.65 | 296.7 | 62896.5 | 22.0 | 4.6 |
| 92 | light | 147.968 | 23 | 3.86 | 211.1 | 395.3 | 73427 | 31 | 3.2 |
