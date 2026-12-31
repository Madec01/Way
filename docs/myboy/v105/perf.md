# Relevés Chromium 156.0.8078.79

Linux, Xvfb et Mesa logiciel, Chromium tactile simulé 640 × 360, 1 thread llvmpipe par navigateur, Classique Normal Quad, horizon stable, master complet sans entrées. Chaque ligne des fichiers JSON contient le temps du morceau, performance.now en ms, triangles, appels et octets du tas JS Chromium. Les mesures de temps séparent deux soumissions WebGL. Elles incluent l'attente de rendu, le jeu et la contention CPU. Pas de chronomètre GPU, de mesure du processus complet ni d'Android connecté.

Les deux qualités tournaient en parallèle. Le serveur à quatre cœurs partageait sa charge avec des exports et des tests, surtout en V105. La traversée V105 a précédé le rééchantillonnage de la mèche en arche, les ultimes ajustements de cadrage et la libération mémoire au changement de titre. Ces passages établissent les volumes dessinés et la cadence observée, sans permettre d'attribuer le ralentissement à la seule scène. Les fenêtres couvrent ±2 s de master. Un tiret indique un échantillonnage insuffisant.

|Version|Qualité|Centre (s)|N|i/s|p50 ms|p95|p99|>33 ms|Triangles max.|Appels max.|JS Mio max.|
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|104|[auto](4805auto.json)|Tout|250|1.2|763.7|1508.2|2633.5|244|289578|26|34.3|
|104|[auto](4805auto.json)|32.71|7|1.7|535.1|1622.2|1622.2|6|149470|19|28.5|
|104|[auto](4805auto.json)|75.85|2|0.44|1508.2|3044.1|3044.1|2|239706|22|31.5|
|104|[auto](4805auto.json)|108.21|4|1.01|968.9|1136.3|1136.3|4|284782|26|31.6|
|104|[auto](4805auto.json)|162.14|3|0.81|1222.0|1420.7|1420.7|3|289578|25|31.5|
|104|[lite](4805lite.json)|Tout|1148|5.58|154.9|359.7|488.3|1144|135464|26|33.0|
|104|[lite](4805lite.json)|32.71|33|7.94|116.2|188.9|499.1|32|76286|19|25.9|
|104|[lite](4805lite.json)|75.85|18|4.23|234.2|362.5|362.5|18|115544|22|27.4|
|104|[lite](4805lite.json)|108.21|12|2.85|319.3|622.9|622.9|12|130668|26|22.2|
|104|[lite](4805lite.json)|162.14|19|4.62|194.8|398.3|398.3|19|135464|25|22.1|
|105|[auto](4798auto.json)|Tout|95|0.4|2014.7|6302.0|13068.2|94|270549|33|34.3|
|105|[auto](4798auto.json)|32.71|3|0.37|1342.1|5444.7|5444.7|3|142663|20|28.4|
|105|[auto](4798auto.json)|75.85|2|0.49|1968.7|2144.0|2144.0|2|209995|23|32.2|
|105|[auto](4798auto.json)|108.21|1|0.23|4282.0|4282.0|4282.0|1|212995|24|32.4|
|105|[auto](4798auto.json)|162.14|2|0.26|2759.1|4803.0|4803.0|2|253965|31|31.4|
|105|[lite](4798lite.json)|Tout|588|2.41|352.3|921.6|1176.1|585|131180|33|33.6|
|105|[lite](4798lite.json)|32.71|20|4.26|211.9|354.9|741.4|20|74726|20|21.8|
|105|[lite](4798lite.json)|75.85|12|2.44|366.8|690.0|690.0|12|112324|28|22.2|
|105|[lite](4798lite.json)|108.21|10|2.23|337.9|1710.5|1710.5|9|121708|31|22.2|
|105|[lite](4798lite.json)|162.14|10|1.22|401.3|3829.9|3829.9|10|131180|33|22.2|
