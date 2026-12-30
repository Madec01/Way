# Final Battle Drop · V81 · Le Chœur des Titans

[Comparateur et film](https://madec01.github.io/Way/docs/choir81/) · [Classique](https://madec01.github.io/Way/#finalbattle) · [Voyage](https://madec01.github.io/Way/#finalbattle-voyage)

## Suivi de la réalisation

Les numéros renvoient au cahier des charges. Les images du comparateur sont prises dans les deux orientations aux mêmes 33 instants. Les [empreintes](run/frames.csv) donnent leur ordre à partir de zéro. Les fichiers capwide et capportrait sont des captures du moteur WebGL et du calque des gestes, en vue de contrôle, avec les contacts anticipés du moniteur pour les gestes tenus. La vidéo et les outils de mesure restent hors du cache du jeu.

| § | Réalisation et repères du master | Contrôle |
|---|---|---|
| 01 | Cour réservée au rendu Classique et au moniteur correspondant, 183,658–247,760 s. | [Traversée sans coupe](traversee.mp4) · [entrée](frames/81capwide5.jpg) · [fin](frames/81capwide32.jpg) |
| 02 | Référence ae37d738fbc755048540ebfe7cf0b291b2861e1d. SHA-256 du master 3b435a2c3009e4b1a865131e855cabf847104a13700f3b4df61ebc3145bd78e4. Les archives musicales, partitions et règles de score restent identiques. Périmètre exact des manifestes dans le rapport. | [Comparaison](perf/comparison.json) · [V80](perf/v80.json) · [V81](perf/v81.json) · 270 sessions déterministes, 11 instants avant la Cour identiques, dont 134,660 et 183,657 s |
| 03 | Suppression de la coupure de 202–211 s dans la nouvelle Cour. La cinquième porte ne limite plus le plan. Les quatre repos antérieurs restent actifs. Ancien plan conservé pour les autres expériences. | [Test de couverture](../../solar-choir.test.js) · [trace](run/route.csv) |
| 04 | Allée, amphithéâtre, sanctuaire en trois ensembles. Quatre rangs en arc de hauteurs, d’angles et d’espacements différents. Les porteurs du trône suivent son approche, les gradins restent dans le monde. | [Plan, coupes et caméras Blender](../../art/solar-set.blend) · [études](studies/) |
| 05 | 183,658–194,248 s. Les rangs émergent des côtés depuis la pénombre, sur une chaussée incrustée. | [Avant](frames/81capportrait4.jpg) · [entrée](frames/81capportrait5.jpg) · [montée](frames/81capwide9.jpg) |
| 06 | 194,248 s, porte puis grave à 194,280. Les cous et ornements marquent l’attaque. Les bouches restent au repos en l’absence de voix. Les profils entourent le premier vol solaire. | [Seuil](frames/81capwide10.jpg) · [attaque](frames/81capwide11.jpg) · [sortie à 200,300](frames/81capwide14.jpg) |
| 07 | Retour des deux pupitres entre 202 et 211 s, relai à 214 s et convergence par rang jusqu’à 220,480. | [Gros plan normal puis ralenti](chant202.mp4) · [205](frames/81capwide16.jpg) · [210](frames/81capwide17.jpg) · [214](frames/81capwide18.jpg) · [fermeture](frames/81capwide19.jpg) |
| 08 | Amorce à 223,180. Seuil à 223,808. Une seule attaque à 223,840. Le trône se révèle derrière les terrasses et le double Tap. | [−1 ms](frames/81capwide20.jpg) · [seuil](frames/81capwide21.jpg) · [grave](frames/81capwide22.jpg) · [224,500](frames/81capwide23.jpg) |
| 09 | Quatre gestes amples du titan, associés à 223,840, 227,810, 231,340 et 235,750. Épaules à 227,600, bras à 229,400, ailes à 235,900 puis ouverture complète à 241. Les gradins conservent les subdivisions. | [Second vol](chant230.mp4) · [bras](frames/81capwide25.jpg) · [Flow](frames/81capportrait26.jpg) · [ailes](frames/81capwide27.jpg) |
| 10 | Reliquaire, relief, porteur, sibylle, pendule, colosse, buste, gardien, figure ailée, rang lointain, socles et chaussée. Articulations hiérarchiques du crâne, menton, parures et regard. | [Bibliothèque](../../art/solar.blend) · [quatre poses, deux détails](studies/poses-final.jpg) · [écart maximal des matrices inférieur à 0,000014](run/comparelog) |
| 11 | Les 114 graves pilotent la préparation, le contact, le rebond et le retard des ornements. Les voix proviennent des deux enveloppes indépendantes. Le miroir ne décide pas du chant. L’état est recalculé au temps absolu. | [Tests des poses, silences, sauts et reprises à 30, 60, 120 Hz simulés](run/choir) · [données des poses](run/solar-jaws.json) |
| 12 | Brasier sur socle, gravures, bronze sur violet, front central atténué. Masque 8 × 8 et composition des gestes conservés. Comparaison à 232 et 205 s. | [20 %](frames/81lightwide0.jpg) · [40 %](frames/81lightwide1.jpg) · [85 %](frames/81lightwide2.jpg) · [100 %](frames/81lightwide3.jpg) |
| 13 | Dernier grave à 236,900. Les voix reprennent indépendamment, puis la coda conserve le chœur et le sol. | [236,900](frames/81capwide28.jpg) · [241](frames/81capwide29.jpg) · [Hold](frames/81capwide30.jpg) · [247,759](frames/81capportrait31.jpg) · [247,760](frames/81capportrait32.jpg) |
| 14 | Deuxième passe sur la profondeur des rangs, l’éclairage, le contraste de la bouche et le cadrage portrait. Les groupes partagent les poses par source et rang, maximum 14 exemplaires par appel. | [Première étude](studies/81firstwide0.jpg) · [révision](studies/81secondwide0.jpg) · [mesures et limites](perf/README.md) |
| 15 | V81 et way-run-81. Installation neuve, fermeture, reprise après mise à jour, score de test, réglages et hors ligne après chargement du morceau. | [PWA](perf/pwa.json) · [contrôle en ligne reproductible](run/public.cjs) |

## Visibilité mesurée

[96 relevés WebGL](run/visages.csv), 24 instants par combinaison à partir de 223,808 s. Le [diagnostic externe](run/pixel.cjs) attribue un identifiant par instance aux surfaces du crâne et de la mandibule, conserve le test de profondeur et écarte les zones fortement couvertes par les gestes. Seuil de 75 pixels par demi-image et visibilité supérieure à 0,48. Le titan et les portes ne participent pas au compte. Un profil partiel peut passer ce seuil. Ces minima échantillonnés ne garantissent pas la reconnaissance de chaque visage sur chaque image.

| Format et caméra | Minimum gauche | Minimum droite | Minimum simultané total | À 247,760 s G / D |
|---|---:|---:|---:|---:|
| Paysage doux | [5](frames/81capwide21.jpg) | [5](frames/81capwide31.jpg) | 13 | 14 / 5 |
| Paysage stable | [6](frames/slowextrawide0.jpg) | [5](frames/slowextrawide1.jpg) | 11 | 9 / 7 |
| Portrait doux | [4](frames/81capportrait21.jpg) | [6](frames/81capportrait21.jpg) | 10 | 13 / 7 |
| Portrait stable | [4](frames/slowextraportrait2.jpg) | [3](frames/slowextraportrait3.jpg) | 10 | 9 / 4 |

La [trace de route](run/route.mjs) compte séparément les positions candidates, sans conclure à leur visibilité. En courant et stable, les anciennes limites étaient 3 444,12 et 1 227,56. La caméra atteint 3 801,40 et 1 337,90. Le trajet après le seuil vaut donc 376,28 et 129,34. La simulation RIFT avec Euphorie atteint 4 885,68. Les rangs couvrent 108 unités au-delà du dernier point, même avec la borne prudente de 1 744 unités supplémentaires en mouvement courant. Sept travées de 22 unités suivent les indices du monde, avec une travée derrière. La projection est vérifiée tous les dixièmes de seconde et autour des seuils. Les deux orientations, les deux niveaux de détail et les positions extrêmes font aussi l’objet de tests distincts.

## Reconstruction et vérification

Depuis la racine, avec Blender 4.3.2, Node 24, Chromium et Playwright disponibles.

```sh
blender -b -t 3 --python-exit-code 1 -P offline/solar-blender.py -- "$PWD"
blender -b -t 3 --python-exit-code 1 -P offline/solar-set.py -- "$PWD"
node offline/solar-inspect.cjs /tmp
blender -b art/solar.blend -t 2 --python-exit-code 1 -P offline/solar-compare.py -- /tmp/solar-jaws.json
node --test sanctuary.test.js sentinels.test.js
node --test precinct.test.js
node --test solar-choir.test.js
npm test
```

[Export répété](run/rebuildlog) · [réouverture](run/openlog) · Avant [1](run/before1), [2](run/before2), [suite](run/before3) · Après [1](run/after1), [2](run/after2), [suite](run/after3). 1 044 puis 1 049 tests réussis. Les chronologies avec pertes d’images ne donnent pas toutes le même score en temps réel sur le serveur saturé. Voir le [rapport des six lectures](perf/README.md).

Pour les captures, servir V80 sur le port 4480 et V81 sur 4481. Copier les scripts de run dans un dossier voisin nommé a81 avec accès à Playwright. Exécuter depuis ce dossier `EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 node mesa.cjs motion movie`, puis depuis la racine `bash ../a81/film.sh`. Le rendu image par image comporte [1 026 images à 16 i/s](run/film.json). La dernière reste affichée 23 ms après les 64,102 s de son. Le [contrôle de corrélation](run/sync.json) compare des fenêtres de 400 ms à 12 kHz. Les deux ralentis sont muets après leur première lecture. Ce film ne représente pas les performances sur téléphone.

### Lecture complémentaire

[Essai V80](run/isolated80.json) et [essai V81](run/isolated81.json) successifs sous Chromium 156, ANGLE Mesa llvmpipe logiciel, trois fils, sur le même hôte partagé. Le [script](run/isolated.cjs) lit le master de la Cour sur l’horloge Web Audio et dessine le moniteur Quad en paysage 568 × 320, sans capture ni passages en compact. Après la première image, le débit vaut 20,12 puis 7,79 i/s. Les intervalles médians, p95 et p99 passent de 39,9 / 84 / 168,1 ms à 105,8 / 215 / 439,4 ms. Le chœur coûte sensiblement plus cher sur ce moteur. Fluidité Android sur appareil réel non vérifiée.

[Relecture du film](run/review.cjs) à vitesse normale sur une fenêtre Chromium de 390 × 844. Les 1 026 images ont été présentées sans perte lors de cet essai. Les vues de la coda montrent les voix encore actives après le dernier grave, puis les mâchoires au repos.
