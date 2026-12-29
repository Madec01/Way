# WAY • RIFT

[Jouer](https://madec01.github.io/Way/) · [Atelier](https://madec01.github.io/Way/#atelier) · [Réglages](https://madec01.github.io/Way/#reglages) · [Installer et mettre à jour](https://madec01.github.io/Way/install.html)

Balayer la pochette, toucher une miniature ou utiliser les flèches du clavier pour changer de morceau. **Préécoute** lance un extrait de 15 secondes. Chaque changement de titre lance son extrait en fondu jusqu’à ce que tu coupes le son ou quittes la bibliothèque. **Jouer** lance un décompte de trois temps avant le morceau.

[Profil](https://madec01.github.io/Way/#profil) affiche les records existants par difficulté et par mode. Les grades, le meilleur combo et les totaux de parties et de gestes réussis sont comptabilisés localement depuis la V16, à la fin des morceaux complets. Dans **Réglages**, tu peux installer ou mettre à jour le jeu et choisir un rendu graphique allégé.

Boss 1, Boss 3, Mywork et 28012022 · Remastered ont chacun une analyse hors ligne et trois partitions. La PWA conserve les morceaux et difficultés déjà ouverts sous réserve de place disponible. Après une mise à jour, les ouvrir une première fois en ligne. Commencer en paysage. Sélectionner Accessible, Normal ou Expert pour jouer le morceau entier. Pour Boss 1, le bouton Extrait manuel donne accès à une interprétation alternative des 30 premières secondes, sans record. Les anciens records et les niveaux stockés dans IndexedDB sont conservés. Les nouveaux records sont séparés par difficulté.

**Quand frapper ?** Le cercle coloré reste sur la cible. Le cercle blanc rétrécit autour de lui. Frapper quand les deux se rejoignent et que la cible s’illumine. Ce repère suit le temps du morceau avec le réglage de décalage visuel.

- Toucher le point bleu au contact avec le repère.
- Couper la bille rouge en traversant son centre dans le sens de la flèche.
- Maintenir la bille dorée et relâcher à la fin du décompte.
- Attraper la bille violette (∿), puis garder le doigt sur le bord lumineux de sa traîne qui se déforme avec la mélodie. Relâcher à la fin ou trancher si une flèche finale apparaît.

Les gestes nécessitent un écran tactile pour les combinaisons à deux mains. La souris permet de tester une main. La pause est accessible par P. Les vibrations sont facultatives et dépendent de l’appareil.

**Une main** se choisit sur l’accueil à la place de **Deux mains**. Sélectionner gauche ou droite. Trois repères apparaissent du côté du pouce choisi. Toucher le repère coloré au bon moment, couper les rouges selon leur flèche et suivre les Flow en glissant horizontalement. Les frappes qui se chevauchent ou sont trop proches sont retirées sans décaler les autres. Le mode active Flow solo et sépare les records de chaque main. Revenir à Deux mains restaure la préférence précédente. L’Atelier garde la partition d’origine.

**Flow solo** est activé par défaut sur l’accueil. Les autres frappes disparaissent pendant le Flow et la traîne se termine automatiquement si elle a été suivie. Un intervalle de 800 ms du même côté et 550 ms de l’autre permet de replacer les doigts. Décocher cette case pour retrouver la chorégraphie complète et les anciens records. L’Atelier teste toujours la partition intégrale.

Un contact direct sur une bille visible l’active dès son approche. Le repère fixe accepte aussi une anticipation de 500 ms. Après le temps, une bille peut rester jusqu’à 550 ms, moins si le geste se termine ou si une autre bille arrive sur le même repère. En dehors de la fenêtre habituelle, un geste correct rapporte moins de points et conserve le combo. Les coupes et maintiens nécessitent toujours leur geste.

## Mouvements automatiques

Dans **Réglages**, choisir **Immersifs** pour les virages, les ouvertures et les rotations à 360° sur les drops. **Doux** atténue les mouvements et garde l’horizon à l’endroit. **Désactivés** revient au décor précédent, avec ses pulsations musicales. Les mouvements tactiles de Fusion et Freestyle se règlent séparément en pause.

Le décor suit la grille réelle du morceau, même sans toucher l’écran. Les billes et les repères restent indépendants de la caméra. Le rendu léger remplace les tours complets par des inclinaisons. La préférence système de réduction des animations désactive ces mouvements.

## Fusion · Billes + mix

Choisir **Fusion** pour jouer la même partition que dans **Jouer** avec les effets tactiles de Freestyle. Les difficultés, le choix de la main, Flow solo, le score et les records restent communs aux deux modes. Les essais dans l’Atelier et l’extrait manuel conservent le mix classique.

- Toucher une bille bleue la valide immédiatement. Facultatif, garder le doigt posé et déplacer la bille de côté ou faire un cercle autour du point de contact pour faire tourner le décor et moduler le son. Relâcher avant la prochaine frappe du même doigt. Le score reste celui du contact initial.
- Une frappe déplace brièvement la balance. Une double frappe élargit la stéréo.
- Une coupe incline le décor, accentue les aigus et dirige le son dans le sens du geste. Un maintien ajoute de la réverbération.
- Le doigt qui suit un Flow contrôle aussi la balance et les filtres. Entre les billes, glisser librement ou écarter deux doigts. Pour toucher la prochaine bille, lever le doigt puis le reposer.
- À l’approche d’un drop marqué dans la partition, le champ stéréo s’élargit puis le mix revient au centre sur l’impact. La rotation de la caméra est limitée et les cibles gardent leur position.

Dans **Pause**, les curseurs règlent les effets et le mouvement, comme dans Freestyle. Le calibrage reste accessible dans les réglages de l’accueil.

L’accueil utilise quatre vues WebP rendues à partir des décors du jeu. La boucle 3D démarre à la première partie et s’arrête au retour au menu. Les barres audio ne sont animées que pendant la préécoute.

## Freestyle · Résonance

Choisir l’un des quatre titres puis **Freestyle**. Le morceau joue sans score ni billes. Un casque stéréo facilite l’écoute des côtés. Commencer à volume modéré.

| Geste | Effet |
|---|---|
| Glisser horizontalement | Atténuer le canal opposé et incliner le décor |
| Monter ou descendre | Éclaircir le son ou filtrer les aigus et faire ressortir les graves |
| Écarter deux doigts | Atténuer le centre et ouvrir le décor |
| Rapprocher les doigts | Rétablir le centre |
| Tourner deux doigts | Faire pivoter le décor et balayer la balance |
| Maintenir deux doigts | Ajouter progressivement de la réverbération |
| Relâcher | Revenir progressivement au mix d’origine |

Dans **Pause**, ajuster séparément les effets audio et les mouvements du décor. Les réglages sont conservés sur l’appareil. Le mixage agit sur la lecture en cours, sans réécrire les MP3, les partitions ou les records. Le bouton **Jouer** utilise toujours la sortie classique.

À 100 % d’intensité sonore et d’écartement, le traitement Mid/Side restitue uniquement la différence des deux canaux, en opposition de phase. Un passage mono ou une écoute en mono peuvent donc devenir silencieux. Le réglage initial de 85 % conserve une partie du centre. Le panoramique simule la rotation avec deux canaux.

Le test Chromium `node resonance-check.cjs http://localhost:4148/` vérifie le traitement audio avec OfflineAudioContext, les interactions tactiles sur les quatre titres, le retour au jeu classique et le chargement hors ligne. Démarrer le serveur avec `python -m http.server 4148` à la racine du dépôt.

## Calibrage

En pause ou en fin de partie, le jeu propose **Ajuster le toucher** après au moins huit frappes bleues si leur décalage médian est suffisamment stable et significatif. Le réglage reste facultatif et local. Pour le vérifier indépendamment du morceau, utiliser le test dans Réglages.


Écouter deux clics puis taper les huit suivants dans Réglages. Appliquer le décalage tactile proposé. Un nombre positif après une frappe indique un geste tardif. Le réglage Image seule retarde le dessin quand on le pousse vers +. Aucun des deux réglages ne déplace la partition. Recalibrer en changeant de sortie audio.

## Atelier

1. Choisir un titre et une difficulté sur l’accueil ou ouvrir un MP3/WAV local. Pour un morceau personnel, importer ensuite son analysis.json et sa partition .rift.json produits par les [outils hors ligne](offline/README.md). L’audio local reste sur l’appareil.
2. Choisir une mesure, une phrase ou une section. Utiliser les clics pour comparer les gestes au son. Le mode de comparaison superpose la génération ou la référence manuelle.
3. Enregistrer avec les deux touches pendant l’écoute ou placer des gestes sur l’onde. Sélectionner une bille pour la déplacer, saisir une fin de maintien, modifier la direction ou dessiner un ruban puis appliquer. Les losanges signalent les faibles confiances.
4. Verrouiller les passages à garder. Régénérer dans la zone choisie restaure la base automatique sur les portions libres. La génération complète s’effectue sur ordinateur. Tester ici lance le passage, Jouer tout lance le morceau.
5. Enregistrer sous un nom distinct et exporter en JSON. Le projet reste dans ce navigateur. Garder séparément l’audio et la partition. Le chargement v1 convertit les anciens rubans en mémoire. Exporter une copie avant d’écraser un projet existant.

## Vérification

Servir avec `python3 -m http.server 4312`. Avec Node 22+, lancer `npm test`. Avec Playwright et Chromium installés, lancer `node atelier-check.cjs` puis `node rift-check.cjs`. Ajouter `SAMPLE=1` pour la référence manuelle ou une URL en argument pour la version publiée. Le premier lancement de la PWA nécessite une connexion. Tester le catalogue avec `node catalog-check.cjs http://localhost:4312/`. Versionner le cache dans sw.js à chaque livraison.

[Rapport musical et tests](VALIDATION.md) · [Données Boss 1](tracks/boss1) · [Schéma v2](offline/rift.schema.json)

Les images rift.png et orb.png ont été générées pour le projet. Barlow est sous OFL. Le [runner précédent](https://madec01.github.io/Way/runner.html) et sa [documentation](RUNNER.md) restent disponibles en ligne. Three.js est sous licence MIT. Les MP3 fournis ne sont pas placés sous la licence des outils.

## V14 · Immersion

La partie utilise deux surfaces indépendantes. WebGL 2 affiche les décors 3D sous le canevas des gestes. Le menu, les appareils sans WebGL 2 et les appareils configurés pour réduire les animations gardent le fond illustré. La résolution du décor et la diffusion des lumières s’adaptent si les images prennent trop de temps à calculer.

Les arches de Boss 1 s’ouvrent sur une ville, Boss 3 traverse un canyon de lave, Mywork suit les vagues et 28012022 · Remastered passe entre les anneaux d’un trou noir. Les sommets, les matériaux et la trajectoire sont construits dans worlds.js et voyage.js. La position de la caméra dans le parcours est exprimée par le défilement du monde. Le calcul utilise directement le temps du morceau, les battements, les fréquences et les drops. Le décor ne modifie ni les dates des gestes ni les coordonnées tactiles.

## V15 · Sensations

Les touches font éclater la bille en fragments, les coupes séparent ses deux moitiés et les doubles frappes créent une onde entre les mains. Le Hold concentre des étincelles. Les traînées suivent les doigts et la vitesse des gestes. En Flow solo, le doigt peut reprendre le courant dans les 200 ms après une brève perte de contact. Le retour haptique dépend du navigateur et du réglage Vibrations. Aucun son de frappe ne se superpose à la musique.

La jauge d’Euphorie se remplit en fonction de la précision. Sept gestes parfaits suffisent. Un raté retire une demi-unité. Une fois la jauge pleine, le prochain accent proche ou battement lance un bonus ×2 d’environ six secondes. Seul le décor accélère. Les nouveaux points sont comparés aux records existants qui restent enregistrés. La précision et le grade de D à S+ restent indépendants du multiplicateur.

L’écran de résultats distingue le taux de réussite par geste et la précision chronologique. Les barres basses désignent les passages à reprendre. Les boutons « Travailler » relancent jusqu’à deux segments avec un temps de préparation. L’entraînement ne modifie aucun record. Pour le tester dans Chromium avec des erreurs simulées, lancer `SAMPLE=1 SOLO=1 PRACTICE=1 node rift-check.cjs http://localhost:4312/`.
