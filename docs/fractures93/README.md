# Orphéon · La symphonie des fractures

[Voir les films et les planches](https://madec01.github.io/Way/docs/fractures93/) · [Lancer Boss 1](https://madec01.github.io/Way/#boss1) · [Lancer Attraction 2](https://madec01.github.io/Way/#attraction2)

## Ce qui change

Point de départ V92, commit 2817f42. La cité de cette version utilisait les modèles de V91. Les quatre nouveaux lots remplacent les maillages de la scène Classique. Les anciens fichiers restent dans le dépôt pour les vues et références historiques. L'exporteur, des fonctions de dessin Blender, les repères longitudinaux, la projection, les matériaux du moteur et les analyses temporelles sont partagés. La reconstruction vise les modèles de la ville. Elle ne remplace ni le ciel procédural, ni les images de secours sans WebGL, ni la pochette.

Le commit 01af804 introduit la ville et le pilotage des tonneaux sur Boss 1. Le commit d98ec81 applique ensuite la rotation au Théâtre d'Attraction 2. Le commit 261a6bc termine la reprise des rues, change le regroupement des instances et ajuste la priorité des réglages. 7cc8cc6 adapte les tests des supports et du masque aux nouveaux pivots. Le commit 43892a8 partage la réservation des tours entre le jeu et l’Atelier.

## Conduite et sources

- **0–22,49 s** · [Rue inversée](../../art/rues93.blend). Pression vers 0,365 s, retour du piston haut, pince et trois cordes tendues en deux moitiés dès 4,4685 s, rame et dalles réversibles. Le cadran se sépare en trois secteurs et revient en place. Les pavillons à douze nervures encadrent une boucle, avant la rotonde.
- **22,49–51 s** · [La place](place.md). Le maillet frappe, deux groupes de plaques se séparent, la façade devient clavier. [Maquette assemblée](../../art/place93-scene.blend).
- **51–88,89 s** · [Le viaduc](arche.md). Les timbales, lyres et pavillons entourent les deux travées qui se défont puis reforment le passage. [Maquette](../../art/arche93-scene.blend).
- **88,89–122,15 s** · La rue revient sur quatre faces. Les tronçons changent de sens à 92,5832, 96,3066, 99,9944 et 104,0725 s. Des bielles relaient l'appel de cuivres de 107,3539 à 111,0474 s. Les couronnes de turbine cèdent le champ au chef. [Déroulement](../../rues93.js).
- **122,15 s–fin** · [Le Maestro](couronne.md). Les quartiers se rassemblent autour d'un axe. La réponse passe par la timbale puis par les cuivres. Les trois secteurs du cadran se rejoignent et se présentent de profil au coucher du soleil. [Maquette](../../art/couronne93-scene.blend).

Pour reconstruire les modules de rue, lancer depuis la racine avec Blender 4.3.2

```sh
blender -b -t 2 --python-exit-code 1 -P offline/rues93-blender.py -- "$PWD"
```

[Modélisation et clés](../../offline/rues93-art.py) · [Export](../../offline/rig-export.py) · [Rendu](../../metropolis.js) · [Signaux](../../tracks/boss1/orchestra.json). Les pivots hiérarchiques sont échantillonnés à 25 poses par canal. Le jeu interpole les matrices locales à partir du temps du morceau. Les étages réagissent aux données de percussion et de basse existantes. Aucune piste séparée ajoutée.

## Caméra

Les longues phrases engagées avec le pouce effectuent un tour à partir de 2,55 s disponibles. Les plus courtes inclinent puis redressent la ville. Un double Flow partage un seul axe. Le tonneau lancé se termine même si le doigt se relève. La direction vient du côté du Flow et sa phase du temps audio. C'est une figure assistée. Les appuis ne déplacent pas les zones tactiles. Le choix global Immersifs · 360° prime sur les réglages locaux, y compris si l'intensité tactile est nulle. L'horizon stable et le décor fixe restent sélectionnables. Le mode doux conserve la rotation locale choisie.

[310 départs sur les partitions des deux morceaux](turns.csv) · [Test des angles](run/turns.mjs) · [Cadences simulées](../../barrel.test.js). La colonne turns donne le sens du tour demandé. Le test vérifie l'angle à mi-parcours après une pression dans Session. Les deux côtés des doubles sont recensés. Le test supplémentaire de réservation dans l’Atelier a été ajouté après la suite initiale. Les images du théâtre et de Boss 1 montrent des instants successifs, avec maintiens simulés.

## Vérification et limites

- [Manifeste V92](before.txt) · [Manifeste V93](after.txt) · [Écarts](delta.txt). Le dossier de preuves est exclu de son propre manifeste.
- [Replays V92](gestures92.json) et [V93](gestures93.json) identiques octet pour octet. Trois titres, cinq difficultés, six couples de disposition et assistance, trois portées. Le banc [actual.cjs](../cosmos83/perf/actual.cjs) vérifie les gestes, les scores, les résultats et les clés après rechargement. La passe de réglage graphique suivante porte sur les façades, la caméra et les tests.
- [Suite initiale](test.log) · [Reprise ciblée](retest.log). Deux tests sur 1 209 identifiaient encore les anciens maillages V91. Ils ciblent désormais les articulations des nouvelles sculptures. Les 56 contrôles relancés incluent ces deux cas. Aucun changement de partition ou de moteur de jugement.
- [Surfaces](visibility.csv) · [Calcul](run/visibility.mjs). Rasterisation CPU des triangles effectivement soumis, en caméra douce ou stable. Les deux dernières colonnes estiment le recouvrement par les têtes de notes Normal ou RIFT. Les rubans complets, textes, transparences et l'éclairage ne sont pas inclus. Chaque ligne concerne le groupe entier, pas exclusivement le visage ou le feutre. Les lignes à zéro existent aussi pour les automates absents du champ. La comparaison avant et après regroupement des tours donne le même CSV.
- [Profils](profiles.json) · [Migration locale](migration.txt) · [Cadence](mesures.md). La V92 a été mise à jour, puis une installation volontairement incomplète a laissé la V93 disponible hors ligne. Un premier essai sous forte charge avait expiré.
- Les films sont des captures WebGL calculées par pas fixes avec [capture.cjs](run/capture.cjs) puis montées avec [le master](run/films.sh). Le bandeau de progression est redessiné. Les Flow sont maintenus au centre, sans simulation du score ni des réactions à chaque frappe. Les comparatifs utilisent le mode Doux. Les vues diagnostiques isolent le maillage, la caméra ou une pièce. Les contrôles visuels portent sur des images clés et des suites d'images de chaque acte, pas sur une lecture humaine intégrale du film.
- Deuxième passe sur l'orientation des haut-parleurs, le centrage des anneaux, les facettes de métal, le contact du feutre en qualité réduite, la position du premier batteur en portrait, les cordes et la timbale du chef. Les planches de repérage incluent des prises intermédiaires. Le champ étroit peut encore couper une partie du bras à 22,47 s. Le chef reste petit dans la salle des turbines. Les surfaces du plafond utilisent un reflet stylisé, sans seconde caméra. Les contacts contrôlés ne prouvent pas l'absence de toute intersection. Aucun téléphone Android physique n'a servi au banc.

## Refaire les vérifications

Les scripts de capture demandent Chromium, Playwright et un contexte WebGL 2. Pour travailler hors du dépôt, copier les scripts de capture dans un dossier vide où Node résout Playwright. Servir la V91 sur localhost:4791 et la révision actuelle sur localhost:4793. Le banc de versions attend également un dossier ../ref92 qui contient la révision de référence. Les commandes suivantes partent de la racine du jeu.

```sh
node --test
node docs/fractures93/run/turns.mjs
node docs/fractures93/run/visibility.mjs
node docs/fractures93/run/update.cjs
node docs/fractures93/run/seek.cjs
CPU_ONLY=1 node docs/cosmos83/perf/actual.cjs . /tmp/gestures93.json
TRACK=boss1 PARALLEL=1 node docs/fractures93/run/real.cjs 93 wide light
```

La commande de rendu prend version, identifiant, série, format, cadence et liste de secondes facultative. Pour obtenir les planches, copier aussi le fichier check. Les séries shots et dense emploient la liste check. Les deux séries roll, la série final et shots phone emploient les temps de boards.py. La comparaison emploie la série ab de V91 et une série coda à 8 i/s depuis 135 s. Le film V93 emploie movie à 8 i/s. Les séries clay et frozen sont à 5 i/s. La série mark contient 63 vues à partir de 3 s, également à 5 i/s.

```sh
node "$captures/capture.cjs" 93 boss1 movie wide 8
node "$captures/capture.cjs" 93 boss1 shots wide 1 "$(cat "$captures/check")"
bash docs/fractures93/run/films.sh "$captures"
```

[Contrôle WebGL de l’Atelier](seek.json) · [Script](run/seek.cjs). Pour les deux morceaux, la différence de l’uniforme de caméra avec et sans maintien atteint exactement un demi-tour au milieu du premier long Flow. Elle reste nulle en horizon stable. Après l’aller-retour de 70,94 s à 131,6 s et deux recherches intermédiaires, le moniteur retrouve la même empreinte. Les compteurs de ressources reviennent aux mêmes valeurs entre les deux dernières séries de changements de monde. Ce contrôle ne mesure pas toute la mémoire du navigateur.
