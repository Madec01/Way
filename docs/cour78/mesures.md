# Lectures intégrales

Chromium 156 sous Linux x86-64, ANGLE Vulkan SwiftShader, Xeon Platinum 8573C, quota de quatre processeurs, sans périphérique GPU exposé. **Fluidité Android sur appareil réel non vérifiée**.

Pour chaque version, trois navigateurs isolés sont lancés ensemble sur la même machine. Les trois profils se disputent donc le processeur. Les vidéos sont produites séparément. V76 puis V78. Même master MP3 décodé en Web Audio, même page et session Normal Duo (347 gestes), caméra douce et éclat 85, sans intervention pendant la partie pour un scénario reproductible. Chaque partition se termine malgré les gestes manqués. L’instrumentation locale en mémoire chronomètre la fonction render dans rift.js. Le profil 3D courant suspend le déclassement par paceFrame, le profil allégé le préactive, le troisième laisse le jeu décider. La régulation interne de résolution reste active. Voir real.cjs.

Les millisecondes p50, p95 et p99 séparent les appels de rendu consécutifs, première image exclue. La durée de soumission JS englobe les blocages du pilote, ce n’est ni un compteur matériel CPU ni un temps GPU. Temps GPU indisponible. Le maximum de compileShader/linkProgram borne les appels côté JavaScript, sans le coût différé du pilote. Le délai de disponibilité est mesuré depuis la navigation jusqu’au bouton actif. Le tas JS de performance.memory est approximatif, hors mémoire native et GPU. Les sommes de triangles incluent les instances. Les appels et triangles comptent les passes du fond WebGL, hors Canvas 2D. Les fenêtres sont affectées selon le temps musical de fin d’intervalle. Les faibles effectifs rendent les centiles locaux fragiles.

Détail dans [mesures.csv](mesures.csv). Dans chaque fichier play*.json, les colonnes de rows suivent cet ordre : temps du master, intervalle, durée JS, triangles, appels, largeur, hauteur, tas JS en octets, maximum cumulé de compilation, nombre de gestes. Les premières lignes peuvent précéder le zéro du master. Les durées de chargement des scripts et des assets sont dans assets.


## 0.000 à 249.000 s

| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D · paysage | 76 | 286 | 0.94 | 986 | 1646 | 2305 | 11.2 | 286 | 125490 | 13.2 | 11.4 | 568×320 |
| 3D · paysage | 78 | 355 | 1.16 | 823 | 1286 | 1998 | 7.4 | 355 | 29472 | 8.0 | 24.8 | 568×320 |
| 3D allégée · portrait | 76 | 194 | 0.64 | 1512 | 2277 | 3424 | 30.7 | 194 | 85392 | 8.6 | 11.1 | 251×446 |
| 3D allégée · portrait | 78 | 451 | 1.48 | 607 | 1151 | 1717 | 9.9 | 451 | 15982 | 6.0 | 24.1 | 251×446 |
| Adaptatif · portrait | 76 | 202 | 0.67 | 1388 | 2212 | 3134 | 945.1 | 202 | 85782 | 8.6 | 22.9 | 320×568 / 251×446 |
| Adaptatif · portrait | 78 | 479 | 1.57 | 589 | 994 | 1874 | 6.4 | 479 | 16391 | 6.1 | 32.4 | 320×568 / 251×446 |

## 60.658 à 66.658 s

| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D · paysage | 76 | 7 | 0.96 | 1000 | 1560 | 1560 | 9.1 | 7 | 124851 | 14.3 | 9.1 | 568×320 |
| 3D · paysage | 78 | 8 | 1.15 | 721 | 1434 | 1434 | 7.2 | 8 | 45708 | 11.4 | 13.0 | 568×320 |
| 3D allégée · portrait | 76 | 4 | 0.6 | 1663 | 1962 | 1962 | 1478.6 | 4 | 96341 | 10.5 | 9.1 | 251×446 |
| 3D allégée · portrait | 78 | 6 | 0.89 | 1025 | 1390 | 1390 | 13.7 | 6 | 28180 | 9.5 | 12.8 | 251×446 |
| Adaptatif · portrait | 76 | 5 | 0.69 | 1375 | 1670 | 1670 | 1307.2 | 5 | 96027 | 10.2 | 9.1 | 251×446 |
| Adaptatif · portrait | 78 | 11 | 1.41 | 768 | 906 | 906 | 5.1 | 11 | 26848 | 8.7 | 12.9 | 251×446 |

## 101.904 à 107.904 s

| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D · paysage | 76 | 6 | 0.93 | 1093 | 1157 | 1157 | 10.5 | 6 | 159580 | 14.7 | 9.2 | 568×320 |
| 3D · paysage | 78 | 8 | 1.16 | 800 | 1190 | 1190 | 15.6 | 8 | 36312 | 11.4 | 13.2 | 568×320 |
| 3D allégée · portrait | 76 | 5 | 0.66 | 1656 | 1890 | 1890 | 1244.9 | 5 | 92436 | 9.8 | 8.8 | 251×446 |
| 3D allégée · portrait | 78 | 8 | 1.19 | 862 | 949 | 949 | 14.9 | 8 | 20854 | 8.8 | 13.0 | 251×446 |
| Adaptatif · portrait | 76 | 4 | 0.61 | 1577 | 1972 | 1972 | 1436.6 | 4 | 94328 | 9.8 | 8.8 | 251×446 |
| Adaptatif · portrait | 78 | 11 | 1.46 | 646 | 1075 | 1075 | 4.3 | 11 | 21691 | 8.6 | 13.3 | 251×446 |

## 131.660 à 137.660 s

| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D · paysage | 76 | 7 | 1.04 | 957 | 1114 | 1114 | 11.2 | 7 | 153136 | 13 | 9.0 | 568×320 |
| 3D · paysage | 78 | 11 | 1.63 | 537 | 904 | 904 | 3.5 | 11 | 19862 | 8.6 | 13.3 | 568×320 |
| 3D allégée · portrait | 76 | 4 | 0.66 | 1494 | 1865 | 1865 | 14.7 | 4 | 90282 | 8.5 | 8.7 | 251×446 |
| 3D allégée · portrait | 78 | 15 | 2.16 | 441 | 728 | 728 | 12.5 | 15 | 13000 | 6.7 | 13.2 | 251×446 |
| Adaptatif · portrait | 76 | 6 | 0.82 | 1211 | 1558 | 1558 | 2.8 | 6 | 85754 | 8.5 | 9.0 | 251×446 |
| Adaptatif · portrait | 78 | 15 | 2.02 | 463 | 673 | 673 | 11.4 | 15 | 13485 | 6.7 | 13.2 | 251×446 |

## 180.658 à 186.658 s

| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D · paysage | 76 | 5 | 0.61 | 1635 | 2136 | 2136 | 6.4 | 5 | 147809 | 14.4 | 9.6 | 568×320 |
| 3D · paysage | 78 | 5 | 0.74 | 1243 | 2191 | 2191 | 10.7 | 5 | 24947 | 8.2 | 13.4 | 568×320 |
| 3D allégée · portrait | 76 | 4 | 0.42 | 2397 | 2526 | 2526 | 26.2 | 4 | 98605 | 10.5 | 9.3 | 251×446 |
| 3D allégée · portrait | 78 | 13 | 1.93 | 475 | 726 | 726 | 7.3 | 13 | 14560 | 7.2 | 13.4 | 251×446 |
| Adaptatif · portrait | 76 | 4 | 0.45 | 2152 | 2677 | 2677 | 4.3 | 4 | 96341 | 10.5 | 9.3 | 251×446 |
| Adaptatif · portrait | 78 | 12 | 1.68 | 591 | 831 | 831 | 14.3 | 12 | 14459 | 7.1 | 13.3 | 251×446 |

## 191.248 à 197.248 s

| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D · paysage | 76 | 5 | 0.59 | 1593 | 2376 | 2376 | 4.5 | 5 | 120212 | 14.6 | 9.3 | 568×320 |
| 3D · paysage | 78 | 7 | 0.93 | 1124 | 1206 | 1206 | 7.3 | 7 | 24455 | 7.9 | 13.1 | 568×320 |
| 3D allégée · portrait | 76 | 5 | 0.54 | 1704 | 2277 | 2277 | 38.2 | 5 | 92497 | 9.8 | 9.4 | 251×446 |
| 3D allégée · portrait | 78 | 16 | 2.16 | 455 | 612 | 612 | 5.2 | 16 | 14194 | 6.6 | 13.3 | 251×446 |
| Adaptatif · portrait | 76 | 3 | 0.37 | 3134 | 3798 | 3798 | 19 | 3 | 92543 | 9.3 | 8.8 | 251×446 |
| Adaptatif · portrait | 78 | 13 | 1.82 | 516 | 870 | 870 | 15.9 | 13 | 14450 | 6.7 | 13.3 | 251×446 |

## 220.808 à 226.808 s

| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D · paysage | 76 | 8 | 1.12 | 916 | 1128 | 1128 | 14.1 | 8 | 121487 | 14.8 | 9.6 | 568×320 |
| 3D · paysage | 78 | 8 | 1.07 | 869 | 1432 | 1432 | 4.8 | 8 | 24233 | 7 | 13.1 | 568×320 |
| 3D allégée · portrait | 76 | 5 | 0.65 | 1538 | 1722 | 1722 | 8.7 | 5 | 91286 | 10.2 | 8.9 | 251×446 |
| 3D allégée · portrait | 78 | 12 | 1.61 | 549 | 1066 | 1066 | 8.9 | 12 | 9672 | 6.2 | 13.2 | 251×446 |
| Adaptatif · portrait | 76 | 4 | 0.61 | 1677 | 1852 | 1852 | 2.9 | 4 | 92890 | 10.2 | 9.1 | 251×446 |
| Adaptatif · portrait | 78 | 12 | 1.71 | 527 | 1302 | 1302 | 16.2 | 12 | 10182 | 6.8 | 13.4 | 251×446 |

## 227.600 à 241.000 s

| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D · paysage | 76 | 16 | 1.04 | 923 | 1399 | 1399 | 12.4 | 16 | 111228 | 14 | 9.7 | 568×320 |
| 3D · paysage | 78 | 17 | 1.03 | 929 | 1547 | 1547 | 11.4 | 17 | 25250 | 5.4 | 13.3 | 568×320 |
| 3D allégée · portrait | 76 | 11 | 0.74 | 1340 | 1598 | 1598 | 16.2 | 11 | 83594 | 9.5 | 9.2 | 251×446 |
| 3D allégée · portrait | 78 | 30 | 1.92 | 498 | 697 | 715 | 9.6 | 30 | 9317 | 5.4 | 13.4 | 251×446 |
| Adaptatif · portrait | 76 | 10 | 0.6 | 1658 | 2101 | 2101 | 4.8 | 10 | 83889 | 9.5 | 9.2 | 251×446 |
| Adaptatif · portrait | 78 | 32 | 2.02 | 458 | 830 | 879 | 3.2 | 32 | 9325 | 5.4 | 13.1 | 251×446 |

## 241.000 à 248.000 s

| Profil | Version | N | FPS | p50 | p95 | p99 | JS méd. | >50 ms | Triangles moy. | Appels moy. | Tas max Mo | Fond |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D · paysage | 76 | 8 | 1.02 | 946 | 1314 | 1314 | 6.3 | 8 | 108566 | 13.5 | 9.7 | 568×320 |
| 3D · paysage | 78 | 8 | 1.03 | 1052 | 1352 | 1352 | 6.5 | 8 | 22756 | 5 | 12.9 | 568×320 |
| 3D allégée · portrait | 76 | 5 | 0.55 | 1838 | 1942 | 1942 | 8.3 | 5 | 80852 | 9 | 8.8 | 251×446 |
| 3D allégée · portrait | 78 | 17 | 2.06 | 485 | 647 | 647 | 6.2 | 17 | 8471 | 5 | 13.4 | 251×446 |
| Adaptatif · portrait | 76 | 6 | 0.84 | 1196 | 1663 | 1663 | 3.8 | 6 | 80844 | 9 | 9.1 | 251×446 |
| Adaptatif · portrait | 78 | 19 | 2.26 | 449 | 581 | 581 | 2.3 | 19 | 8471 | 5 | 13.1 | 251×446 |

## Lecture des limites

Les FPS sont calculés par l’inverse de la moyenne des intervalles réels entre deux appels. La durée de lecture audio et la somme de ces intervalles peuvent diverger en cas de contention. Les trois lecteurs tournent ensemble dans les deux séries. Des contrôles CPU courts ont aussi tourné pendant une partie des mesures (tests sur la référence, inventaire et géométrie sur la candidate). La répartition du processeur entre sessions n’est pas maîtrisée. On peut comparer directement les quantités de géométrie envoyées. Les cadences brutes décrivent les sessions, sans isoler un gain dû au seul changement du décor.

Tous les intervalles dépassent 50 ms. Les pics de temps restent importants, les estimations locales sur les transitions comportent peu d’échantillons. Le maillage téléchargé passe de 1,65 à 4,86 Mo en taille brute, le tas JS maximum augmente sur les trois profils. La vérification des sorties de morceau a ensuite conduit à libérer explicitement les ressources de secours Atlas à la sortie, en dehors de la plage de chronométrage. Détail dans [le contrôle des ressources](resources.json).
