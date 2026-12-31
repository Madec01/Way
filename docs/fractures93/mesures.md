# Cadence mesurée

Chromium 156 sous Linux, ANGLE et Mesa llvmpipe. Rendu logiciel sur machine partagée de quatre cœurs. Les deux vues jouent simultanément avec le MP3 et les notes en mode Doux. Mesure finale V93 sans encodage, tests ni capture de film simultanés. Ces valeurs ne mesurent ni le GPU Android ni le seul surcoût des modèles.

Le paysage maintient le rendu de référence, le portrait simule une dégradation de budget par cinq appels initiaux de paceFrame. Les entrées sont simulées. Les intervalles entre débuts de rendu sont mesurés après le compte à rebours. Fenêtres de 2 s avant à 4 s après chaque accent. Le tas JS ne comprend pas les ressources graphiques.

|Version|Vue|Instant|Images|i/s|médiane ms|p95 ms|p99 ms|max ms|>16,7 ms|>33,3 ms|triangles médians|appels médians|JS médian ms|tas JS max Mio|
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 92 | wide | Tout | 507 | 3.34 | 235.3 | 605.5 | 1448.1 | 3087.6 | 506 | 506 | 53441 | 11 | 4.9 | 29.2 |
| 92 | wide | 22.49 | 17 | 3.7 | 265.7 | 530.8 | 530.8 | 530.8 | 17 | 17 | 105079 | 18 | 3.6 | 20.0 |
| 92 | wide | 70.94 | 18 | 2.89 | 322.5 | 733.3 | 733.3 | 733.3 | 18 | 18 | 53319.5 | 10.0 | 6.25 | 20.8 |
| 92 | wide | 122.15 | 17 | 2.8 | 294 | 581.9 | 581.9 | 581.9 | 17 | 17 | 67140 | 13 | 6.5 | 20.6 |
| 92 | wide | 131.6 | 21 | 3.17 | 259.4 | 719.8 | 799.4 | 799.4 | 21 | 21 | 82483 | 16 | 3.6 | 20.8 |
| 93 | wide | Tout | 322 | 2.14 | 417.6 | 834.9 | 1288.3 | 3086.9 | 321 | 321 | 55616.5 | 18.0 | 6.55 | 17.0 |
| 93 | wide | 22.49 | 11 | 1.77 | 543.5 | 789.5 | 789.5 | 789.5 | 11 | 11 | 42714 | 16 | 5 | 14.8 |
| 93 | wide | 70.94 | 22 | 3.68 | 267.85 | 341.4 | 359.7 | 359.7 | 22 | 22 | 49002.0 | 17.0 | 5.5 | 15.4 |
| 93 | wide | 122.15 | 12 | 2.03 | 500.3 | 666.9 | 666.9 | 666.9 | 12 | 12 | 107128.0 | 46.0 | 9.0 | 15.6 |
| 93 | wide | 131.6 | 9 | 1.54 | 666.2 | 743.6 | 743.6 | 743.6 | 9 | 9 | 125148 | 45 | 5.4 | 15.7 |
| 92 | light | Tout | 493 | 3.26 | 258.6 | 654.5 | 1248 | 2767.8 | 493 | 493 | 46192 | 10 | 5.6 | 28.5 |
| 92 | light | 22.49 | 18 | 2.91 | 364.25 | 447.2 | 447.2 | 447.2 | 18 | 18 | 80129.0 | 17.0 | 6.55 | 20.0 |
| 92 | light | 70.94 | 18 | 3.13 | 276.5 | 579.4 | 579.4 | 579.4 | 18 | 18 | 44596.0 | 11.0 | 15.65 | 20.8 |
| 92 | light | 122.15 | 13 | 2.14 | 447 | 713.9 | 713.9 | 713.9 | 13 | 13 | 54162 | 14 | 8.3 | 20.7 |
| 92 | light | 131.6 | 18 | 2.7 | 290.05 | 738.7 | 738.7 | 738.7 | 18 | 18 | 64721.0 | 16.0 | 4.65 | 20.9 |
| 93 | light | Tout | 417 | 2.77 | 284.6 | 759.8 | 1520.5 | 2062.4 | 417 | 417 | 38112 | 14 | 6.3 | 24.0 |
| 93 | light | 22.49 | 24 | 3.98 | 226.35 | 365.1 | 391.2 | 391.2 | 24 | 24 | 30668.0 | 13.0 | 5.2 | 14.7 |
| 93 | light | 70.94 | 26 | 4.38 | 218.65 | 348.9 | 375.8 | 375.8 | 26 | 26 | 42204.0 | 14.0 | 4.65 | 15.6 |
| 93 | light | 122.15 | 13 | 2.16 | 470.2 | 609.6 | 609.6 | 609.6 | 13 | 13 | 92072 | 43 | 9.2 | 15.8 |
| 93 | light | 131.6 | 10 | 1.69 | 589.65 | 723.8 | 723.8 | 723.8 | 10 | 10 | 97983.0 | 41.0 | 6.0 | 15.6 |

## Démarrage et charge

La première valeur mesure le temps depuis l'origine de navigation au contrôle du bouton Jouer. Elle inclut le chargement du site et le décodage. La durée JS du premier rendu inclut les soumissions GPU. Le banc n'isole pas le temps GPU. Aucun appareil Android physique n'a été testé.

- V92 wide · vue prête à 18.23 s · premier rendu JS 169.2 ms · 568 × 320 pixels
- V92 light · vue prête à 15.45 s · premier rendu JS 67.6 ms · 251 × 446 pixels
- V93 wide · vue prête à 11.54 s · premier rendu JS 77.3 ms · 568 × 320 pixels
- V93 light · vue prête à 12.81 s · premier rendu JS 78.4 ms · 251 × 446 pixels

Sur ce banc, la V93 reste en retrait de la V92 dans les deux orientations. Le coût augmente notamment dans la salle des turbines, où quatre rues articulées entourent la caméra. Le regroupement des tours a conservé les surfaces visibles mesurées à l'identique. La cible de 60 images par seconde sur smartphone reste à vérifier.
