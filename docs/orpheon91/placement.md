# Orphéon · positions et surfaces visibles

Le point de frappe du lourd à **70,94 s** est à **10,07 unités devant la caméra** au moment où le bras enjambe la voie. Le diamètre apparent du feutre change avec la profondeur. À **71,15 s**, la relève est encore très petite sur le deuxième massif. Le cadrage devient plus favorable en approchant de **73,92 s**. Pour le chef, le regard à **109,1981 s** est un mouvement du rig lointain, trop petit pour identifier une direction du regard sur le diagnostic réduit. La tour de cuivres est alors le sujet. Le visage devient lisible à la révélation.

## Reproduction depuis la racine · Node 24

~~~sh
node --test stations91.test.js viaduc91.test.js pont91.test.js
node docs/orpheon91/run/metrics.mjs mounts
node docs/orpheon91/run/metrics.mjs
~~~

Les commandes ci-dessus lisent les exports locaux. Elles écrivent [les contrôles des poses fixes](mounts.json), [les mesures de surface détaillées](metrics.json), les vues d’identifiants et cette feuille. Les clichés sont des **projections de diagnostic**. Pour apprécier lumière et mouvement, consulter les prises du jeu, [le viaduc](viaduc.md) et [le pont](pont.md).

## Conduite et visibilité par phrase

Chaque horaire ouvre la passe d’identifiants sur le décor en perspective douce. Les colonnes donnent les pixels encore visibles après occultation dans l’ordre des pièces de la légende. Or, turquoise, violet, bleu correspondent aux pièces 1 à 4. Le rouge sombre indique les surfaces du sujet cachées. Le gris montre le relief des autres éléments. Les disques roses et bleus représentent les positions des notes Normal Duo et RIFT Quad. Un zéro signale une surface absente de cette projection. Quelques pixels suffisent à identifier une présence géométrique, sans garantir une lecture confortable.

Les échantillons viennent du flux de rendu de `orchestraMesh`, avec les VAO, indices, joints de Blender, déports locaux, instances de la ville et variantes soumises. La rasterisation CPU réapplique la transformation du shader, son facteur de profondeur, la courbure, le roulis automatique, la plongée, le plan proche et le test de profondeur réciproque. Deux formats, 568 × 320 et 320 × 568, en doux puis stable. Jeu sans impulsion du joueur ni traction de portail. Le diagnostic ignore le brouillard, les halos, le texte et les traînées, traite comme solides les objets de fondu supérieur ou égal à 8 % et échantillonne les centres de pixels sans anticrénelage. Les mesures de notes utilisent les rayons des têtes de `incoming` et la position du Flow engagé de `target`, pas le pixel exact de chaque glyphe.

| Master (s) | Machine · source | D(t) | Station du support | Pièces | Paysage doux | Portrait doux | Paysage stable | Portrait stable |
|---|---|---:|---:|---|---|---|---|---|
| [0.3646](id/0.3646-pompes.png) | pompes · bass | 0.93102 | 14 | mécanisme | 3159 | 5195 | 7162 | 7744 |
| [4.4685](id/4.4685-onglet.png) | onglet · strings | 38.48495 | 48 | cordes/doigts | 263/290 | 442/481 | 605/658 | 1006/1091 |
| [4.4685](id/4.4685-tension.png) | tension · strings | 38.48495 | 53 | cordes/doigts | 1145/0 | 1922/0 | 2654/0 | 3453/0 |
| [16.9109](id/16.9109-pavillon.png) | pavillon · brass | 186.4363 | 203 | pavillon/valves/soufflets | 5902/934/1750 | 9754/1560/2899 | 9869/2142/4003 | 10620/2168/5886 |
| [22.47](id/22.47-place.png) | place · agile | 222.86353 | 231 | feutre/peau/bras/hampe | 212/426/1728/451 | 339/699/2869/741 | 472/942/3952/1035 | 769/1535/6533/1713 |
| [35.383](id/35.383-sommier.png) | sommier · register | 293.45518 | 310 | touches/sommier | 0/851 | 0/1139 | 0/1916 | 0/1363 |
| [37.2345](id/37.2345-accord.png) | accord · keyboard | 315.59622 | 334 | touches/sommier | 4404/773 | 7277/1165 | 10147/1702 | 12905/1413 |
| [42.7653](id/42.7653-retour.png) | retour · keyboard | 391.40286 | 406 | touches/sommier | 7954/1197 | 9581/1456 | 13477/2284 | 16438/1210 |
| [56.17](id/56.17-pieu-amont.png) | pieu-amont · heavy | 553.15688 | 592.56 | feutre/peau/bras/hampe | 30/51/162/45 | 48/83/275/75 | 66/118/372/104 | 109/191/615/170 |
| [58.94](id/58.94-pieu-amont.png) | pieu-amont · heavy | 580.05684 | 592.56 | feutre/peau/bras/hampe | 747/1831/1751/994 | 776/1282/2907/1643 | 1589/2158/4005/2274 | 0/345/6535/2213 |
| [68.17](id/68.17-marteau-transversal.png) | marteau-transversal · heavy | 671.54886 | 705.5486 | feutre/peau/bras/hampe | 13/33/604/33 | 25/47/999/56 | 32/58/1362/85 | 51/108/2280/139 |
| [70.94](id/70.94-marteau-transversal.png) | marteau-transversal · heavy | 705.5486 | 705.5486 | feutre/peau/bras/hampe | 204/676/0/2075 | 343/1104/0/1153 | 481/1525/0/1492 | 786/1919/0/855 |
| [71.15](id/71.15-pile-des-tendeurs.png) | pile-des-tendeurs · agile | 707.75109 | 773 | feutre/peau/bras/hampe | 13/16/59/12 | 22/27/97/16 | 29/44/130/29 | 50/63/219/41 |
| [72.08](id/72.08-pile-des-tendeurs.png) | pile-des-tendeurs · agile | 719.0261 | 773 | feutre/peau/bras/hampe | 15/28/88/24 | 25/45/146/39 | 31/60/204/49 | 53/104/336/84 |
| [73.46](id/73.46-pile-des-tendeurs.png) | pile-des-tendeurs · agile | 733.92182 | 773 | feutre/peau/bras/hampe | 28/57/183/36 | 48/95/309/59 | 68/123/423/78 | 104/211/700/131 |
| [73.92](id/73.92-pile-des-tendeurs.png) | pile-des-tendeurs · agile | 739.22843 | 773 | feutre/peau/bras/hampe | 42/68/231/67 | 66/140/383/111 | 89/178/521/154 | 148/294/867/256 |
| [74.3697](id/74.3697-harpe.png) | harpe · strings | 744.09828 | 762 | cordes/doigts | 1379/0 | 1568/0 | 2765/0 | 2812/0 |
| [74.39](id/74.39-pile-des-tendeurs.png) | pile-des-tendeurs · agile | 744.28567 | 773 | feutre/peau/bras/hampe | 61/123/362/62 | 99/215/600/105 | 135/296/813/145 | 229/329/1220/126 |
| [76.0052](id/76.0052-répons.png) | répons · brass | 758.65617 | 786 | pavillon/valves/soufflets | 2009/405/350 | 3299/688/578 | 4616/936/789 | 7624/1565/1300 |
| [79.6981](id/79.6981-pavillons.png) | pavillons · brass | 789.24266 | 804 | pavillon/valves/soufflets | 8297/1345/1079 | 8698/2100/1758 | 10171/3030/2451 | 5548/1251/88 |
| [81.547](id/81.547-canon.png) | canon · brass | 802.87123 | 823 | pavillon/valves/soufflets | 4755/840/1167 | 7923/1396/1940 | 9204/1902/2687 | 9290/1480/2841 |
| [109.1981](id/109.1981-conduites.png) | conduites · brass | 999.86799 | 1021 | pavillon/valves/soufflets | 3548/758/964 | 5842/1276/1599 | 8137/1789/2225 | 10184/2721/3685 |
| [109.427](id/109.427-conduites.png) | conduites · brass | 1002.4944 | 1021 | pavillon/valves/soufflets | 5166/1038/738 | 8524/1714/1210 | 11759/2380/1684 | 11955/2514/2477 |
| [109.6558](id/109.6558-conduites.png) | conduites · brass | 1005.16878 | 1021 | pavillon/valves/soufflets | 7837/1482/1051 | 12129/2446/1723 | 15747/3410/2416 | 11870/2341/1422 |
| [110.1199](id/110.1199-conduites.png) | conduites · brass | 1009.87336 | 1021 | pavillon/valves/soufflets | 17506/3565/2602 | 12361/3253/1908 | 12461/4774/3762 | 6297/366/0 |
| [110.5835](id/110.5835-clapets.png) | clapets · brass | 1014.40866 | 1039 | pavillon/valves/soufflets | 1804/420/508 | 2984/720/849 | 4081/989/1171 | 6737/1660/1950 |
| [109.1981](id/109.1981-maestro.png) | maestro · regard | 999.86799 | 1193.504 | visage/bras A/bras B/appui | 4/0/13/102 | 2/2/17/125 | 8/2/27/220 | 7/1/40/313 |
| [118.4579](id/118.4579-maestro.png) | maestro · tension | 1102.3223 | 1193.504 | visage/bras A/bras B/appui | 17/27/62/631 | 47/52/93/1009 | 35/70/132/1349 | 58/166/227/2244 |
| [122.15](id/122.15-maestro.png) | maestro · ouverture | 1155.5827 | 1193.504 | visage/bras A/bras B/appui | 1555/779/890/6156 | 2598/1294/1465/10124 | 3580/1744/2073/13830 | 5917/578/3489/22857 |
| [125.8432](id/125.8432-pression.png) | pression · bass | 1166.30911 | 1175 | mécanisme | 15722 | 10973 | 19976 | 4907 |
| [125.86](id/125.86-maestro.png) | maestro · heavy | 1166.35926 | 1193.504 | visage/bras A/bras B/appui | 2916/1333/3826/15660 | 4827/617/6352/25853 | 5306/1199/8725/32040 | 4167/0/10633/30231 |
| [129.53](id/129.53-maestro.png) | maestro · regard | 1176.26898 | 1193.504 | visage/bras A/bras B/appui | 1692/1375/11156/42954 | 921/0/17799/35505 | 876/0/13364/49779 | 955/0/17322/36171 |
| [129.535](id/129.535-souffle.png) | souffle · synth | 1176.28606 | 1187.5 | mécanisme | 4048 | 6692 | 9296 | 5796 |
| [129.715](id/129.715-retombée.png) | retombée · synth + 180 ms | 1176.92498 | 1187.5 | mécanisme | 4711 | 7812 | 10779 | 6708 |
| [131.6](id/131.6-maestro.png) | maestro · traversée | 1184 | 1193.504 | visage/bras A/bras B/appui | 0/0/0/58581 | 0/0/0/59263 | 0/0/0/79724 | 0/0/0/52030 |
| [140.6035](id/140.6035-verrière.png) | verrière · strings | 1287.79024 | 1297 | cordes/doigts | 2257/2567 | 926/979 | 1286/1356 | 73/1617 |
| [140.6092](id/140.6092-dernier.png) | dernier · keyboard | 1287.90423 | 1308 | touches/sommier | 1060/409 | 1761/685 | 2440/933 | 1892/520 |
| [144.033](id/144.033-détente.png) | détente · bass | 1326.94223 | 1346 | mécanisme | 6128 | 10106 | 13922 | 16298 |
| [144.437](id/144.437-belvédère.png) | belvédère · synth | 1330.40615 | 1363 | mécanisme | 1055 | 1721 | 2491 | 4134 |

## Préparation, action et retour · paysage doux

Les temps sont des secondes absolues. Pour les percussions la durée en millisecondes est le plateau nominal où le levier reste au contact dans `orch89.js` avant le rebond. Le contact observé est borné par les échantillons où le feutre et la peau ont chacun au moins un pixel visible. Le seuil ne renseigne ni sur la continuité entre échantillons ni sur la perception humaine. Pour les autres familles, la fenêtre donne les instants inspectés avant et après le repère musical. Le retour ne désigne alors pas une fin de tenue. Les durées et accords du pupitre sont conservés dans le champ `attack` du JSON.

Le repère XYZ est le pivot de la peau, ou celui de la première pièce repérée dans les autres cas. Pour le sommier, le mouvement du registre précède le premier accord. Les coordonnées sont transversales, verticales et longitudinales développées. Les occultations et les recouvrements avec les notes indiquent des pixels au repère. Les intervalles indiquent les premier et dernier échantillons de la fenêtre avec la pièce active visible. Les trois contrôles « avant · pendant · après » peuvent donc révéler des occultations partielles même lorsque la fenêtre est longue.

| Repère | Avant → après | Plateau (ms) · observé | XYZ | Visible entre | Cachés | Sous notes Normal / RIFT | Relais |
|---|---|---|---|---|---:|---:|---|
| 0.3646 | 0.2896 → 0.6846 | — | -6.425, -1.123, 12.132 | 0.2896 → 0.6846 | 998 | 0 / 0 | onglet |
| 4.4685 | 4.3285 → 4.6785 | — | 3.498, -1.684, 49.047 | 4.3285 → 4.6785 | 58 | 0 / 0 | pavillon |
| 4.4685 | 4.3285 → 4.6785 | — | -6.9, 3.54, 53 | 4.3285 → 4.6785 | 1652 | 0 / 0 | pavillon |
| 16.9109 | 16.5909 → 17.3609 | — | -4.634, 4.188, 202.014 | 16.5909 → 17.3609 | 2166 | 0 / 359 | place |
| 22.47 | 22.18 → 22.71 | 22.8 · 22.47 → 22.47 | 1.588, -2.395, 230.418 | 22.18 → 22.71 | 2711 | 18 / 2 | rotonde 22.49 |
| 35.383 | 35.318 → 35.593 | — | — | 35.318 → 35.593 | 46 | 129 / 160 | accord |
| 37.2345 | 37.1845 → 37.3445 | — | 4.4, 3.308, 338.007 | 37.1845 → 37.3445 | 694 | 0 / 0 | retour |
| 42.7653 | 42.7153 → 42.8753 | — | 5.636, 3.263, 411.266 | 42.7153 → 42.8753 | 2377 | 227 / 57 | pieu-amont |
| 56.17 | 55.77 → 56.5 | 31.35 · 56.17 → 56.20135 | -5.09, -0.215, 587.4 | 55.77 → 56.5 | 48 | 0 / 7 | marteau-transversal |
| 58.94 | 58.54 → 59.27 | 31.35 · 58.94 → 58.97135 | -5.09, -0.215, 587.4 | 58.54 → 59.27 | 807 | 0 / 0 | marteau-transversal |
| 68.17 | 67.77 → 68.5 | 31.35 · 68.17 → 68.20135 | 3.47, 1.685, 715.619 | 67.77 → 68.5 | 48 | 0 / 0 | pile-des-tendeurs |
| 70.94 | 70.54 → 71.27 | 31.35 · 70.94 → 70.97135 | 3.47, 1.685, 715.619 | 70.54 → 71.03 | 774 | 0 / 104 | pile-des-tendeurs |
| 71.15 | 70.86 → 71.39 | 22.8 · 71.15 → 71.1728 | 5.19, 1.285, 767.84 | 70.86 → 71.39 | 21 | 0 / 0 | harpe |
| 72.08 | 71.79 → 72.32 | 22.8 · 72.08 → 72.1028 | 5.19, 1.285, 767.84 | 71.79 → 72.32 | 21 | 0 / 0 | harpe |
| 73.46 | 73.17 → 73.7 | 22.8 · 73.46 → 73.4828 | 10.01, 1.285, 767.84 | 73.17 → 73.7 | 66 | 0 / 0 | harpe |
| 73.92 | 73.63 → 74.16 | 22.8 · 73.92 → 73.9428 | 5.19, 1.285, 767.84 | 73.63 → 74.16 | 81 | 0 / 0 | harpe |
| 74.3697 | 74.2297 → 74.5797 | — | -6, 6.89, 761.76 | 74.2297 → 74.5797 | 122 | 0 / 58 | pile-des-tendeurs |
| 74.39 | 74.1 → 74.63 | 22.8 · 74.39 → 74.4128 | 10.01, 1.285, 767.84 | 74.1 → 74.63 | 143 | 0 / 0 | répons |
| 76.0052 | 75.6852 → 76.4552 | — | -6.78, 3.476, 785.155 | 75.6852 → 76.4552 | 672 | 0 / 0 | pavillons |
| 79.6981 | 79.3781 → 80.1481 | — | 8.333, 3.715, 801.895 | 79.3781 → 80.1481 | 2122 | 0 / 206 | canon |
| 81.547 | 81.227 → 81.997 | — | -6.35, 4.598, 822.104 | 81.227 → 81.997 | 1677 | 0 / 0 | conduites |
| 109.1981 | 108.8781 → 109.6481 | — | 7.308, 3.543, 1018.452 | 108.8781 → 109.6481 | 1181 | 0 / 185 | clapets |
| 109.427 | 109.107 → 109.877 | — | 7.305, 3.144, 1018.601 | 109.107 → 109.877 | 1597 | 0 / 518 | clapets |
| 109.6558 | 109.3358 → 110.1058 | — | 7.306, 2.982, 1018.667 | 109.3358 → 110.1058 | 2204 | 0 / 328 | clapets |
| 110.1199 | 109.7999 → 110.5699 | — | 7.306, 2.982, 1018.667 | 109.7999 → 110.5699 | 5163 | 0 / 0 | clapets |
| 110.5835 | 110.2635 → 111.0335 | — | -4.813, 2.191, 1038.285 | 110.2635 → 111.0335 | 616 | 0 / 0 | pression |
| 109.1981 | 107.8681 → 109.8681 | — | -10.926, 6.557, 1192.272 | 107.8681 → 109.8681 | 471 | 0 / 0 | pression |
| 118.4579 | 117.1279 → 119.1279 | — | -10.706, 6.687, 1192.32 | 117.1279 → 119.1279 | 1967 | 0 / 0 | pression |
| 122.15 | 120.82 → 122.82 | — | -10.706, 6.687, 1192.32 | 120.82 → 122.82 | 9274 | 917 / 112 | pression |
| 125.8432 | 125.7682 → 126.1632 | — | 3.378, -2.588, 1176.084 | 125.7682 → 126.1632 | 1483 | 0 / 1170 | souffle |
| 125.86 | 124.53 → 126.53 | — | -11.739, 6.245, 1191.77 | 124.53 → 126.53 | 17317 | 2397 / 1672 | souffle |
| 129.53 | 128.2 → 130.2 | — | -10.706, 6.687, 1192.32 | 128.2 → 130.2 | 32602 | 2647 / 6192 | souffle |
| 129.535 | 129.395 → 129.745 | — | -5.1, -2.9, 1187.5 | 129.395 → 129.745 | 673 | 85 / 34 | retombée |
| 129.715 | 129.575 → 129.925 | — | 5.1, -2.9, 1187.5 | 129.575 → 129.925 | 718 | 0 / 61 | verrière |
| 131.6 | 130.27 → 132.27 | — | -11.1, 6.478, 1192.167 | hors champ | 43572 | 5459 / 3965 | verrière |
| 140.6035 | 140.4635 → 140.8135 | — | 4.989, -3.598, 1298.538 | 140.4635 → 140.8135 | 1104 | 160 / 0 | dernier |
| 140.6092 | 140.5592 → 140.7192 | — | -9.374, 1.284, 1306.32 | 140.5592 → 140.7192 | 407 | 0 / 0 | détente |
| 144.033 | 143.958 → 144.353 | — | 3.933, -2.537, 1348.434 | 143.958 → 144.353 | 534 | 0 / 0 | belvédère |
| 144.437 | 144.297 → 144.647 | — | -6, -4.32, 1363 | 144.297 → 144.647 | 202 | 0 / 0 | repos |

À 70,94 s le dessus du bras échappe déjà au cadre. À 131,6 s la caméra arrive sous l’avant-bras et le visage a quitté le champ. Les tests de franchissement sont distincts des projections. Le coude hors champ ne prouve ni le passage ni son absence. Les visibilités du feutre, de la peau et de la hampe sont mesurées indépendamment. À 58,94 s en portrait stable, le feutre peut sortir du cadre avant sa peau. Le contact amont retenu sur les quatre écrans est celui de 56,17 s.

## Contrôle des ancrages

La passe rejoue tout le morceau à 60 Hz et alterne les rapports d’écran, les profils et les variantes compactes. Elle compare la profondeur brute envoyée par chaque placement à S − D(t), avant multiplication par 0,82 ou 1,24. La variation entre première et dernière soumission doit également compenser la distance parcourue. Pour chaque base, la transformation soumise est appliquée puis inversée sur les joints fixes précédant les articulations. Les pivots mobiles restent exclus de la comparaison au repos. Sur les ouvrages où socle et pied sont fusionnés dans le joint racine, le test porte sur ce joint unique. Les tolérances, 0,00002 en position, 0,0000002 en angle et échelle du support et 10⁻¹⁰ pour le calcul relatif, couvrent la transmission Float32 à plusieurs centaines d’unités et le calcul inverse en Float64. Le contrôle ne mesure pas l’erreur de quantification des sommets, exportés au millième.

| Mesure | Max | Objet | t (s) |
|---|---:|---|---:|
| Origine monde (unités) | 7.627503e-6 | forge | 105.46667 |
| Orientation de la racine (rad) | 2.861023e-8 | gradins | 11.71667 |
| Échelle de la racine | 9.536743e-8 | accord | 18.61667 |
| Translation relative (unités) | 0.000000e+0 | rail-0 | 0 |
| Rotation relative (rad) | 1.110223e-16 | onde | 13.15 |
| Échelle relative | 2.220446e-16 | onde | 13.15 |
| Δz + ΔD (unités) | 7.178550e-6 | conduites | 112.23333 |

### Implantation permanente des assemblages

Pour les ouvrages, le tableau `trace` de `mounts.json` échantillonne à 2 Hz le temps, la profondeur relative, les coordonnées du support en paysage doux et le cosinus entre sa normale avant et la direction du joueur. Les coordonnées projetées passent à `null` derrière le plan proche. Ce contrôle de perspective est indépendant de la passe de surfaces. Les bornes indiquent les soumissions au rendu, y compris les déports arrière et les fondus lointains. Les travées de voie sont détaillées dans le JSON. Les dates ne pilotent jamais les coordonnées des assises.

| Identifiant | Support Blender | x, y, S | Échelle | Lacet rad | Demi-portée | Première → dernière soumission |
|---|---|---|---:|---:|---:|---|
| pieu-amont | viaduc91 · sentinel | 0, 0, 592.56 | 1 | 0 | 16 | 47.03333 → 61.6 |
| marteau-transversal | viaduc91 · porter | 0, 0, 705.5486 | 1 | 0 | 20 | 57.51667 → 72.55 |
| pile-des-tendeurs | viaduc91 · runner | 0, 0, 773 | 1 | 0 | 16 | 64.53333 → 79.66667 |
| forge | pont91 · lock91 | 0, 0, 1151 | 1 | 0 | 4 | 98.33333 → 122.08333 |
| soufflet | pont91 · lock91 | 0, 0, 1164 | 1 | 0 | 4 | 100.1 → 126.43333 |
| maestro | pont91 · director | -4.5, -2.3, 1193.504 | 1.65 | 0 | 14 | 102.78333 → 135.96667 |
| pompes | siege91 · bass | -5, -0.4, 14 | 1.08 | -0.85 | 5.4 | 0 → 2.78333 |
| onglet | siege91 · harp | 5, 0.3, 48 | 1.37 | 0.68 | 6.8500000000000005 | 0 → 5.81667 |
| tension | siege91 · treuil | 0, 0, 53 | 1 | 0 | 5 | 0 → 6.05 |
| vent | siege91 · horn | -6, 1, 93 | 1.58 | -0.82 | 7.9 | 0 → 9.55 |
| presse | siege91 · bass | 6, 0, 148 | 1.41 | 0.7 | 7.05 | 2.98333 → 14.33333 |
| pavillon | siege91 · horn | -7, 0.6, 203 | 2 | -0.54 | 10 | 7.28333 → 20.53333 |
| place | siege91 · agile | 3.98, -0.53, 231 | 1.48 | 0.5 | 7.4 | 9.98333 → 25.88333 |
| gradins | siege91 · bass | -5, -1.7, 247 | 1.22 | -0.72 | 6.1 | 11.71667 → 30.48333 |
| onde | siege91 · bass | 6, -1.6, 266 | 1.56 | 0.84 | 7.800000000000001 | 13.15 → 33.55 |
| sommier | siege91 · keyboard | -7, 0, 310 | 1.81 | -0.83 | 9.05 | 16.5 → 37.46667 |
| accord | siege91 · keyboard | 8, 1, 334 | 2.1 | 0.71 | 10.5 | 18.61667 → 39.53333 |
| retour | siege91 · keyboard | 8, 0.79, 406 | 2.25 | 1.02 | 11.25 | 33.75 → 44.6 |
| translation | siege91 · keyboard | -6, 0.62, 431 | 1.72 | -1.22 | 8.6 | 36.26667 → 45.98333 |
| estacade | siege91 · horn | 7, 0, 482 | 1.72 | 0.71 | 8.6 | 40.28333 → 49.18333 |
| seuil | siege91 · stays | 0, 0, 548 | 1 | 0 | 12 | 44.6 → 56.78333 |
| recul | siege91 · bass | 5, -2, 607 | 1.21 | 0.6 | 6.05 | 48.55 → 61.96667 |
| suspension | siege91 · stays | 0, 0, 647 | 1 | 0 | 12 | 52.23333 → 66.96667 |
| onde-pile | siege91 · bass | -6, -2, 726 | 1.42 | -0.57 | 7.1 | 60.91667 → 73.38333 |
| harpe | siege91 · fan | 0, 0, 762 | 1 | 0 | 12 | 63.75 → 77.88333 |
| répons | siege91 · horn | -9, 0.45, 786 | 2.04 | -0.58 | 10.2 | 66.75 → 80.61667 |
| pavillons | siege91 · horn | 8, 1, 804 | 1.83 | 0.47 | 9.15 | 68.55 → 82.73333 |
| canon | siege91 · horn | -9, 0.72, 823 | 2.2 | -0.61 | 11 | 70.03333 → 85.51667 |
| culée | siege91 · stays | 0, 0, 842 | 1 | 0 | 12 | 71.51667 → 89.51667 |
| conduites | siege91 · horn | 7.5, 0, 1021 | 2.01 | 0.71 | 10.049999999999999 | 95.13333 → 112.23333 |
| clapets | siege91 · horn | -7, -1, 1039 | 1.81 | -0.62 | 9.05 | 97.45 → 113.73333 |
| pression | siege91 · bass | 5.8, -1.1, 1175 | 1.22 | 0.49 | 6.1 | 113.86667 → 130.75 |
| souffle | siege91 · relais | -5.1, -0.9, 1187.5 | 1 | -0.8 | 5 | 114.93333 → 134.31667 |
| retombée | siege91 · relais | 5.1, -0.9, 1187.5 | 1 | 0.8 | 5 | 114.93333 → 134.31667 |
| terrasses | siege91 · keyboard | -8, -3, 1211 | 2 | -0.6 | 10 | 116.55 → 136.68333 |
| toits | siege91 · bass | 9, -2, 1228 | 1.76 | 0.86 | 8.8 | 118.3 → 137.55 |
| cascade | siege91 · bass | -7, -2.5, 1251 | 1.69 | -0.8 | 8.45 | 119.83333 → 138.93333 |
| verrière | siege91 · harp | 7, -0.85, 1297 | 1.92 | 0.76 | 9.6 | 126.63333 → 141.81667 |
| dernier | siege91 · keyboard | -8, -1.3, 1308 | 2 | -0.67 | 10 | 130.18333 → 143.03333 |
| détente | siege91 · bass | 7, -1.85, 1346 | 1.8 | 0.74 | 9 | 136.55 → 147.45 |
| belvédère | siege91 · relais | -6, -1.02, 1363 | 1.65 | -0.74 | 8.25 | 137.51667 → 147.45 |

### Distance historique et voie développée

| Master (s) | Station | D(t) |
|---:|---:|---:|
| 0 | 0 | 0 |
| 4.4685 | 8.83841 | 38.48495 |
| 22.47 | 54.86353 | 222.86353 |
| 22.49 | 55 | 223 |
| 35.383 | 97.65401 | 293.45518 |
| 37.2345 | 102.74162 | 315.59622 |
| 42.7653 | 120.16061 | 391.40286 |
| 51 | 150 | 510 |
| 53 | 156.63284 | 520.73942 |
| 56.17 | 167.47682 | 553.15688 |
| 58.94 | 175.79305 | 580.05684 |
| 60 | 179.42148 | 591.79351 |
| 66 | 197.32429 | 649.70259 |
| 68.17 | 204.07815 | 671.54886 |
| 70.94 | 214.58929 | 705.5486 |
| 71.15 | 215.2702 | 707.75109 |
| 72.32 | 219.79012 | 722.37138 |
| 74.3697 | 226.50707 | 744.09828 |
| 76.4 | 231.94033 | 761.6729 |
| 77 | 233.30285 | 766.08016 |
| 88.89 | 264 | 852 |
| 109.1981 | 313.41342 | 999.86799 |
| 118 | 343.56359 | 1097.39286 |
| 122.15 | 364 | 1155.5827 |
| 125.86 | 374.35926 | 1166.35926 |
| 129.53 | 384.26898 | 1176.26898 |
| 131.6 | 392 | 1184 |
| 135 | 403.13777 | 1195.56825 |
| 147.45351 | 439.99999 | 1350.92734 |

### Sources musicales

La banque mécanique contient keyboard × 217, register × 50, heavy × 127, agile × 218, strings × 506, bass × 335, brass × 116. Les commandes de cette banque sont en secondes du master. Les numéros du clavier désignent les leviers. Les bits des cuivres codent des positions de piston stylisées. Les attaques de `ensemble.js` sont en millisecondes, celles de `orchestra.json` utilisées par `mallet` en centièmes. Le mouvement urbain est échantillonné à 25 Hz. Les positions des mécanismes sont reconstruites à chaque accès, sans décalage supplémentaire.

Le choc à 22,47 s précède la propagation de la rotonde de 20 ms. Le relais du lourd à l’agile dure 210 ms. Les quatre commandes de haubans à 74,3697 s et la frappe agile à 74,39 s sont à 20,3 ms d’intervalle. Les maintiens des cuivres à 79,6981 et 81,547 s se recouvrent jusqu’à 83,3963 s. Les attaques de basse à 125,8432 et 129,5306 s et les attaques de synthé à 125,929 et 129,535 s restent distinctes des ordres et des frappes. La transmission du mécanisme à l’autre rive ajoute 180 ms à la commande de synthé de 129,535 s. Le dernier maintien de basse à 140,6092 s court jusqu’à 144,2913 s, au-delà de l’attaque brève de 144,033 s.
