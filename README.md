# WAY • RIFT

[Jouer](https://madec01.github.io/Way/) · [Atelier](https://madec01.github.io/Way/#atelier) · [Réglages](https://madec01.github.io/Way/#reglages) · [Installer et mettre à jour](https://madec01.github.io/Way/install.html)

### V83 • Attraction 2, l’Éveil de l’Œil cosmique

[Classique](https://madec01.github.io/Way/#attraction2) · [Voyage](https://madec01.github.io/Way/#attraction2-voyage) · [Films et comparaison V82/V83](https://madec01.github.io/Way/docs/cosmos83/) · [Sources Blender, reconstruction, tests et limites](docs/cosmos83/README.md)

Le réglage **Éclat · Attraction 2** dose le décor animé. La réduction des animations, le décor fixe et le mode léger restent disponibles. Les gestes et les clés de record sont inchangés.

### V82 • Flow à deux pouces et traversée rapide de Boss 1

Pendant un Flow, la caméra garde le mouvement du pouce qui trace. Le Tap de l’autre main conserve son score et son effet local sans impulsion supplémentaire. Suivre la traîne jusqu’à son terme suffit, sauf si une coupe finale est indiquée. Un léger écart en fin de geste ou une sortie anticipée peuvent rapporter une partie des points. Un simple maintien immobile ne suffit plus sur une courbe mobile.

[Comparaison vidéo de Boss 1](https://madec01.github.io/Way/docs/Boss1-V82.mp4) · V81 en haut, V82 en bas. Trois extraits du moteur calculés à 16 images/s, à 4, 33 et 65 secondes. Le parcours 3D passe de 440 à 1 351 unités de longueur environ. La caméra ralentit à l’approche des monuments uniques. Les notes et le parcours sonore gardent les mêmes horaires.

Le test `node flow-benchmark.mjs` nécessite le commit V81 en local. Il rejoue chaque Flow Normal sans coupe finale des trois titres séparément, en Duo et Quad, portrait et paysage. Sur ces 160 simulations à 60 Hz, le suivi au centre réussit 160 fois dans les deux versions. Avec 140 ms de retard et un écart vertical de 68 % du rayon, on passe de 128 à 160 réussites. Avec une sortie 220 ms en avance, on passe de 0 à 152 réussites, avec crédit partiel selon la précision. Immobile, on passe de 20 à 0. Ce sont des trajectoires synthétiques, pas des taux de réussite de joueurs.

Pour rejouer les interactions à deux doigts dans Chromium avec Playwright, servir le dépôt puis lancer `node flow-comfort-check.cjs http://localhost:4282/` en adaptant le port. Le contrôle utilise les événements tactiles simulés et une horloge Web Audio pilotée sur les trois vrais morceaux.

### V81 • Final Battle Drop, Le Chœur des Titans

En Classique, la procession rejoint les gradins du Grand Chœur et le sanctuaire du titan. Les voix et les accents graves animent séparément les mâchoires et les cous jusqu’au dernier accord. Les sections V78 et V76 décrivent les versions historiques.

[Comparateur, traversée et gros plans](https://madec01.github.io/Way/docs/choir81/) · [Dossier de validation](docs/choir81/README.md)

### V80 • Boss 1, dialogues instrumentaux

[Jouer à Boss 1](https://madec01.github.io/Way/#boss1) · [Comparer les dix arrangements](docs/Boss1-V80.csv)

Les réponses de cuivres entre 1 min 11 et 1 min 20, le dernier appel avant les voix à 1 min 49 et les claviers à 43 s permettent de comparer les arrangements. Les dix partitions conservent leurs Flow et leurs maintiens. Le score de chaque nouvelle partition commence séparément. Les records précédents restent archivés.

| Duo ou Quad | Gestes | Taps et coupes sur batterie ou percussions avant → après | Taps et coupes sur cuivres avant → après |
|---|---:|---:|---:|
| Accessible | 100 | 22 → 10 | 3 → 6 |
| Normal | 182 | 48 → 18 | 6 → 16 |
| Expert | 263 | 83 → 52 | 9 → 22 |
| RIFT | 340 | 104 → 80 | 14 → 25 |
| Voyage | 168 | 48 → 17 | 3 → 15 |

La commande `node offline/voices.mjs chemin/vers/Boss1-stems-midi.analysis.json --boss-only` utilise l’analyse privée alignée sur le master. Elle régénère les dix arrangements et les repères visuels compacts de `ensemble.js`. Les attaques conservent les temps des stems. Une note MIDI à moins de 55 ms précise la hauteur. Deux sources à moins de 24 ms peuvent partager une double frappe.

La progression de la cité intègre la densité instrumentale entre les repères fixes du parcours. Les deux ouvertures restent à 22,49 et 122,15 s. Le mode stable limite les mouvements. ZEN et les passages de Boss 1 en Mix utilisent le temps local du master. LIVE pondère les accents par les niveaux du mix. Chronofall conserve son extrait de 30 secondes et ses 23 actions avec un arrangement distinct.

### V79 • Boss 1, Orphéon

[Jouer à Boss 1](https://madec01.github.io/Way/#boss1) · [Comparer les cinq tableaux et regarder les traversées](https://madec01.github.io/Way/docs/city79/) · [Dossier de fabrication et preuves](docs/city79/README.md) · [Mesures](docs/city79/mesures.md)

Sélectionner **Classique**, **3D adaptative**, **Caméra douce**. À 22,490 s, les conduits de la rue débouchent sur la place. À 51 s commence le pont des percussions. Dans la chambre mécanique à partir de 88,890 s, les turbines s’écartent et la porte se lève à 122,150 s. La caméra passe sous le bras du Maestro à 131,600 s. Décocher la réduction de mouvement pour la traversée 3D. La caméra fixe conserve le premier tableau.

La chaîne Orphéon reconstruit [la scène Blender](art/city.blend) et les deux fichiers city du décor. Le plan de 94 implantations et les pilotes des animations sont dans [metropolis.js](metropolis.js). Depuis la racine avec Blender 4.3.2 et Node 22 ou plus récent, lancer

```sh
blender -b -t 3 --python-exit-code 1 -P offline/city-blender.py -- "$PWD"
blender -b art/city.blend -t 3 --python-exit-code 1 -P offline/city-verify.py -- "$PWD"
node --test city*.test.js orchestra.test.js
npm test
```

### V78 • Final Battle Drop, la Cour solaire

[Jouer](https://madec01.github.io/Way/#finalbattle) · [Comparer V76 et V78](https://madec01.github.io/Way/docs/cour78/) · [Voir la dernière phrase](docs/cour78/titan.mp4) · [Fabrication et recette](docs/cour78/README.md)

Choisir **Classique**, **3D adaptative** et **Caméra douce**. Le nouveau décor s’étend sous les pas du joueur, de la crypte à la plateforme solaire. Le réglage **Éclat · Final Battle Drop** ajuste les lumières. Le profil 3D allégé conserve les articulations. Le décor léger, la réduction des animations et la caméra fixe ont leurs propres chemins de secours.

### V77 • Boss 1, la Cité symphonique

[Jouer à Boss 1](https://madec01.github.io/Way/#boss1) · [Voir le pont et les deux drops](docs/city.mp4) · [Ouvrir les modules Blender V77](https://github.com/Madec01/Way/blob/59c75c4/art/city.blend)

Choisir **Classique** et **3D adaptative**. La vidéo monte trois extraits du master avec les notes Normal en prévisualisation, à 20 images/s. La caméra fixe conserve le premier tableau. Le mouvement réduit raccourcit les distances entre quartiers tout en conservant les deux rendez-vous du master.

| Master | Quartier | Repère visuel |
|---|---|---|
| 0 s | Ville endormie | Les membranes s’enfoncent dans les façades. Les pavillons de cuivre se répondent. |
| 22,49 s | Avenue des résonances | Les deux immeubles coulissants dégagent la voie sur le premier drop. |
| 51 s | Pont symphonique | Les balanciers frappent les peaux. Les haubans se déploient au-dessus de la chaussée. |
| 88,89 s | Cœur mécanique | Les turbines encadrent la tour du chef. Ses bras préparent le rappel des façades. |
| 122,15 s | Renaissance de la cité | Les battants libèrent la vue sur le chef. Sa tour se soulève au passage de la caméra avant la traversée des hélices sur les toits. |

#### Reconstruire le décor

Pour reconstruire uniquement les anciennes travées V77 avec Blender 4.3.2 et la bibliothèque V75 `art/orchestra.blend`, lancer `blender -b -t 3 --python-exit-code 1 -P offline/bays-blender.py -- "$PWD"`. Le script écrit `art/bays.blend`, `tracks/boss1/bays.bin` et `bays.json`. Les modules sont séparés dans la scène de travail. Le plan d’implantation en travées de 16 mètres, les variantes miroir, les éclairages et le niveau de détail sont dans `city.js`.

Le jeu lit les 127 attaques graves, les percussions et les commandes des cuivres de `orchestra.json`. Les signaux complémentaires à 25 Hz sont déjà fournis dans `city-motion.json`. Leur reconstruction facultative nécessite les sources privées de Boss 1, FFmpeg, NumPy et SciPy. Lancer `python offline/city-score.py DOSSIER_STEMS Boss1-stems-midi.analysis.json`. Aucun fichier audio individuel supplémentaire à télécharger en jeu.

`node --test city*.test.js` vérifie les contrôles instrumentaux, les rendez-vous musicaux et les enveloppes des principaux assemblages sur neuf poses. Ce contrôle par échantillonnage ne couvre pas toutes les combinaisons possibles d’articulations.

### V76 • Final Battle Drop, la Cour solaire

[Jouer](https://madec01.github.io/Way/#finalbattle) · [Voir la révélation avec les gestes et le master](docs/solar-court.mp4) · [Ouvrir les sculptures Blender](art/sanctuary.blend)

Choisir **3D adaptative**. Le curseur **Éclat · Final Battle Drop** atténue les reflets et l’énergie des sculptures sans changer les couleurs des gestes. Essayer 40 % et Horizon stable pour une traversée plus douce. Le décor léger et la préférence système de réduction des animations conservent les panoramas de secours. La caméra fixe conserve le décor immobile de la nef.

| Début sur le master | Tableau | À observer |
|---|---|---|
| 0 s | Sanctuaire endormi | Les gravures et les yeux se réveillent avant la première voix. |
| 63,658 s | Nef des voix | Le masque s’élève, les deux rangées chantent et la rosace s’ouvre. |
| 104,904 s | Procession des titans | Les piliers s’inclinent et les oiseaux traversent la nef sur les cordes. |
| 134,660 s | L’Éclipse | Les vitraux se disloquent et les marches se séparent avant la recomposition. |
| 183,658 s | Cour solaire | Les portes s’ouvrent à nouveau à 194,248 s puis à 223,808 s. Le titan apparaît une seule fois. |

Les repères correspondent aux transitions musicales. Les transformations commencent en amont. L’extrait de 222 à 231 s montre les gestes de la partition Normal, sans saisie, en caméra douce. Les images ont été calculées une à une à 24 images/s. Le clip ne mesure pas la cadence du téléphone.

#### Fabrication et vérification

Depuis la racine, avec Blender 4.3, Python, NumPy, SciPy et FFmpeg, pour reproduire les modèles et les courbes à partir des pistes sources privées et de l’index MIDI recalé de la V74 :

```sh
blender -b -t 3 -P offline/sacred-blender.py -- "$PWD"
python offline/sacred-score.py "$STEMS"
node --test sanctuary.test.js sacred-score.test.js sentinels.test.js
```

Le fichier Blender regroupe les études articulées par collection. Les images 1 à 49 prévisualisent les mouvements de chaque mécanisme. En jeu, chaque articulation possède sa propre phase. Le constructeur réutilise la sculpture Atlas, la relie aux pivots et échantillonne les matrices locales sur 25 poses. Le fichier sanctuary.json décrit les hiérarchies et les commandes. Dans sanctuary.bin, chaque sommet occupe 12 octets pour la position, la normale, le matériau, le pivot et la patine. Les versions allégées partagent les mêmes articulations. Les vitraux et les pierres emploient un éclairage simplifié sur mobile.

Le moteur évalue les poses au temps absolu du master. Le grave module la voûte, les percussions entraînent les engrenages, les cuivres articulent les couronnes, les cordes déplacent les verrières et le clavier souligne les gravures. Les synthés et la hauteur mélodique pilotent les rotations. Les voix et les kicks réutilisent choir.json. L’ouverture des mâchoires suit l’enveloppe vocale, sans transcription phonétique. Les grandes entrées et les vols sont mis en scène à la main aux repères musicaux.

### V75 • La cité symphonique

[Jouer à Boss 1](https://madec01.github.io/Way/#boss1) · [Voir le pont en musique, de 1 min 08,15 s à 1 min 14,15 s](docs/orchestra.mp4)

En 3D adaptative, les enceintes, les cuivres et les tambours suspendus traversent les cinq quartiers de Boss 1. Deux murs de haut-parleurs s’écartent à 22,49 s et 122,15 s. Le clip isole le décor en caméra douce. Les partitions de jeu restent inchangées.

Le modèle [Blender](art/orchestra.blend) contient dix groupes articulés. Le moteur les anime selon le temps absolu du master. Le niveau du stem Brass fait réagir les pavillons. Les notes MIDI commandent les pistons et la coulisse avec une correspondance stylisée. Le mouvement des membranes suit 127 attaques graves détectées dans Drums. Les 218 coups de mailloche proviennent du MIDI Drums et Percussion recoupé avec les pistes audio. Une frappe à moins de 70 ms d’un kick est réservée aux enceintes. La séparation reste une estimation.

Pour reconstruire depuis la racine avec Blender 4.3, FFmpeg, NumPy et SciPy, utiliser le répertoire privé des dix stems originaux et leur analyse combinée avec les MIDI. Le jeu charge uniquement le maillage et les données de mouvement pour ce décor.

```sh
blender -b -t 3 -P offline/orchestra-blender.py -- "$PWD"
python offline/orchestra.py "$STEMS" "$ANALYSE_MIDI_STEMS"
node --test orchestra.test.js
```

### V74 • Les portes du chœur

[Final Battle Drop](https://madec01.github.io/Way/#finalbattle) · [Traversée en vidéo, de 3 min 01,15 s à 3 min 07,15 s](docs/atlas-gates.mp4)

En 3D adaptative, la voûte s’ouvre progressivement sur les remparts, les vitraux, le sanctuaire et la cour solaire. Des statues surélevées se tournent vers le joueur. Sur les cinq drops, les battants de cuivre s’écartent et la tête sculptée de face se soulève avec la traverse. Elle chante sur l’enveloppe la plus forte des deux voix et s’estompe avant d’entrer dans la partie centrale de l’écran.

La vidéo isole le décor en caméra douce. Les portes et leurs statues partagent le modèle Blender de la nef. Les partitions et les zones tactiles restent inchangées.

### V73 • La nef des voix

[Final Battle Drop](https://madec01.github.io/Way/#finalbattle) · [Extrait du décor avec le master, de 3 min 21,85 s à 3 min 27,85 s](docs/atlas.mp4)

En graphismes 3D adaptative, deux rangées de statues de profil bordent la nef. Les kicks font basculer les têtes. L’ouverture des mâchoires suit l’enveloppe du chant principal à gauche et des chœurs à droite. Les phonèmes ne sont pas transcrits. L’extrait montre le décor seul en caméra douce. Le décor léger et la réduction des animations conservent les panoramas de secours.

Le fichier [atlas.blend](art/atlas.blend) contient une travée et ses instances. Pour reconstruire le modèle depuis la racine du dépôt, exécuter `blender -b -P offline/sentinels-blender.py -- "$PWD"` avec Blender 4.3.2. Cette commande remplace le fichier Blender et le maillage compact. Le moteur anime les pivots au temps du master. Pour recalculer les courbes avec NumPy, SciPy et FFmpeg, exécuter `python offline/choir.py /chemin/prive` sur les trois exports Drums, Vocals et Backing Vocals alignés sur le master. Aucun de ces stems n’est distribué.

### V72 • Signature MaDeC Games

L’intro dure quatre mesures (7,68 s). Le logo RIFT arrive sur la reprise des basses à 3,84 s. Si la lecture automatique est bloquée, choisir **Avec le son**. Le bouton **Passer** reste accessible dès le début.

Musique de l’intro — [Liquid Flame](https://opengameart.org/content/liquid-flame) par Of Far Different Nature, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Extrait du MP3 original de 149,760 à 157,440 s, niveau réduit de 2 dB et fondus d’entrée et de sortie. La licence concerne cet extrait musical uniquement.

Sur la pochette centrale, maintenir 320 ms pour écouter, relâcher pour arrêter. Le bouton Préécoute permet toujours de lancer les 15 secondes en mains libres. Si le navigateur débloque le son seulement au relâchement, toucher la pochette pour arrêter cet extrait.

### V69 • Interprétation musicale

[Boss 1](https://madec01.github.io/Way/#voyage) · [Attraction 2](https://madec01.github.io/Way/#attraction2-voyage) · [Final Battle Drop](https://madec01.github.io/Way/#finalbattle-voyage)

Les quatre difficultés et Voyage ont chacune une partition Duo et une partition Flow Solo. Les nouveaux records sont séparés des anciens, consultables dans Profil. La version V69 conserve les rubans préparés précédemment et recompose les frappes et coupes autour des instruments. Voir le [rapport musical](V69.md) pour les choix de phrasé, la méthode et les limites.

### V67 • Accueil MaDeC Games

La sélection principale, le Mix et les défis utilisent les trois morceaux avec stems et MIDI déjà traités. Les autres morceaux restent dans le dépôt avec leurs partitions. Pour changer de titre, balayer la pochette ou toucher une pochette voisine. L’introduction est réservée à la première ouverture de la session et peut être passée. Un accès direct au morceau ouvre le jeu sans introduction.

### V66 • Deux nouveaux Voyages

[Final Battle Drop](https://madec01.github.io/Way/#finalbattle) propose quatre difficultés avec des arrangements Solo et Duo. [Voyage sur Final Battle Drop](https://madec01.github.io/Way/#finalbattle-voyage) traverse cinq tableaux, de la Veillée des cendres à l’Éclipse impériale. Six enveloppes à 20 Hz pilotent les lumières et les ouvertures. [Voyage sur Attraction 2](https://madec01.github.io/Way/#attraction2-voyage) fait alterner nappes tenues, Flow en miroir, relais et frappes sur les trois drops. Les anneaux réagissent aux instruments.

Dans LIVE, **Mes 11 stems** accepte l’archive Stems originale de Final Battle Drop ou ses onze MP3 ensemble. Ils sont vérifiés et regroupés localement en six pupitres, décodés à 24 kHz pour limiter la mémoire. Le mix reconstitué peut différer du master. Sans import, LIVE utilise les trois bandes du master. L’Atelier lit les événements dérivés des stems et des MIDI. Les fichiers sources privés ne sont pas inclus.

Pour reconstruire les Voyages, lancer `node offline/orbit.mjs` et, avec les onze MP3 extraits et le rapport privé `stems.analysis.json` produit par `offline/stems.py`, `python offline/finalbattle.py /chemin/prive`. Le script vérifie l’empreinte du master et utilise FFmpeg et NumPy.

### V65 • Attraction 2

[Jouer à Attraction 2](https://madec01.github.io/Way/#attraction2). Les quatre difficultés proposent chacune un arrangement Duo et un Solo. Les attaques des stems et les notes MIDI affinent les frappes et la forme des Flow. Cinq enveloppes instrumentales échantillonnées à 20 Hz animent le décor. Le master reste inchangé.

Dans LIVE, choisir **Mes 5 stems**, puis le ZIP Stems original d’Attraction 2 ou ses cinq MP3 extraits ensemble. Le navigateur vérifie et recale les pistes localement à chaque chargement. Sans fichiers, les trois bandes du master restent disponibles. Les mix enregistrés avec les cinq instruments demandent de rattacher les mêmes pistes pour être rejoués.

L’Atelier affiche les événements des dix sources dans les nouveaux projets. Pour écouter une piste seule, rattacher le ZIP dans **Sources** et cocher **Écouter**. Les archives, fichiers MIDI et stems individuels restent hors du dépôt. Les données dérivées publiques contiennent notamment les hauteurs, durées et instants des notes.

Pour régénérer les données avec les copies privées recalées, lancer `node offline/attraction.mjs /chemin/aligned/stems.analysis.json`, puis `python offline/attraction-lights.py /chemin/aligned`. Vérifier avec `node --test attraction.test.js` et `ZIP="/chemin/Stems.zip" node attraction-check.cjs http://localhost:4211/`.

### V62 • Chronofall

[Les toits du temps](https://madec01.github.io/Way/#chrono) propose les trente premières secondes du master de Boss 1, avec 23 gestes et un record indépendant. En paysage, toucher à gauche pour sauter, maintenir sur la longue arche, toucher à droite pour frapper, balayer vers le bas pour glisser ou vers la droite pour traverser une barrière. Au drop de 22,49 s, toucher les deux côtés ensemble. Au clavier, utiliser Espace, J, ↓, → et K.

Le héros, les ennemis et le rendu par instances de [Chronofall](https://github.com/Madec01/run/tree/3e12135/src) sont adaptés de la V0.1.0 de MaDeC. La course utilise le temps de sortie audio, les calibrations RIFT et une partition dédiée dans `chrono/run.js`. Les obstacles matérialisent les gestes jugés au rythme. Les erreurs cassent le combo et la course continue. Commandes de vérification disponibles avec `npm test` et `node chrono-check.cjs http://localhost:4211/` dans un environnement doté de Chromium et Playwright.

![Saut dans la cité](docs/chrono-jump.jpg)
![Double frappe](docs/chrono-drop.jpg)

### [Rhythm Flight](https://madec01.github.io/Way/#flight) • Archive V61

Choisir **Arcade** pour diriger le vol avec un joystick invisible. Le point de contact sert de neutre. Un écart de 50 pixels donne la vitesse maximale. Maintenir le décalage pour continuer le virage et revenir au neutre ou lever le pouce pour freiner. **Assisté** ajoute une correction légère vers la courbe pendant le mouvement. **Direct** conserve le déplacement relatif de la V59.

Dans **Laboratoire**, comparer les trois profils sur Boss 1 de 0:15 à 0:35. Le mode **Libre** retire les obstacles, les figures, le guidage et le score. **Drop** conserve le parcours de la difficulté choisie. Au bilan, toucher un autre profil pour rejouer ou choisir **Garder** pour mémoriser le dernier profil essayé. Les essais ne changent pas les records.

Pouce droit pour piloter, pouce gauche pour les figures facultatives. Toucher la zone gauche (40 % de l’écran) quand la bille rejoint son socle, ou appuyer sur Espace. Bleu pour un tonneau, or pour un looping. Les figures chargent la résonance et sont comptées séparément. Désactiver Figures pour piloter sur tout l’écran.

Dans Réglages de vol ou en pause, la sensibilité règle la distance parcourue et l’inertie amortit les petits mouvements. Les valeurs initiales sont de 70 % et 65 %. Les sensibilités plus basses de la V57 sont conservées.

Garder le doigt posé. Suivre la courbe pendant un Glide. Quand la flèche passe du bleu à l’or, donner une impulsion dans son sens. Un Dash se joue en une poussée, le Slalom en plusieurs changements de côté. Le Dive alterne ponts et remontées. En Thread, viser la fente des portes mobiles sur le temps.

**Essayer les drops.** Dans l’Atelier de Boss 1, choisir Rhythm Flight, puis l’une des quatre boucles dans « Ma partition » et lancer Boucle 3D. Ces extraits comparatifs de 20 secondes en Normal restent indépendants des modifications locales.

| Extrait retenu | Geste simulé sur la courbe | 280 ms en avance | Immobile |
|---|---:|---:|---:|
| 15–35 s, A | 19/19 | 6/19 | 4/19 |
| 115–135 s, B | 20/20 | 6/20 | 2/20 |

Le test rejoue les coordonnées du doigt à 60 Hz. Il mesure la discrimination du jugement, sans évaluer le confort humain. Le vol complet conserve les raccords aux phrases précédentes et suivantes.

Le réglage Dynamique engage les ailes dans le virage puis incline la caméra. Le champ de vision s’ouvre sur les accélérations et les deux drops. Les horizons Stable et Souple restent disponibles dans Réglages de vol.

[Décoller sur Boss 1](https://madec01.github.io/Way/#flight) · [Ouvrir l’Atelier](https://madec01.github.io/Way/#atelier)

Sélectionner **FLIGHT** sur l’accueil. Glisser un doigt dans n’importe quelle direction. Lever le doigt stabilise le vaisseau et permet de replacer le pouce. Les flèches du clavier et la souris fonctionnent aussi. La caméra peut changer à tout moment. Essayer Poursuite pour voir les ailes, Cockpit pour se glisser dans les passages. Les tirs sont automatiques. Zen désactive le classement.

![Sortie du tunnel à 22,49 secondes](docs/flight/drop.jpg)

[Tunnel](docs/flight/tunnel.jpg) · [Poursuite](docs/flight/spires.jpg) · [Portrait](docs/flight/portrait.jpg) · [Atelier](docs/flight/atelier.jpg)

**Parcours.** Le master dure 147,45 secondes. Les onze sections passent des tours aux tunnels et aux gorges, jusqu’à l’ascension finale. Les deux ouvertures à 22,49 et 122,15 secondes suivent les drops. Le guide ajoute deux filets lumineux. Il se coupe dans le menu. L’horizon stable supprime le roulis de la caméra. Régler la sensibilité, le lissage et l’inversion verticale dans Réglages de vol.

| Difficulté | Passages | Anticipation du guide |
|---|---:|---:|
| Accessible | 111 | 3 s |
| Normal | 143 | 2,85 s |
| Expert | 181 | 2,7 s |
| RIFT | 202 | 2,55 s |

**Construction.** Exécuter `node offline/flight.mjs /chemin/prive/Boss1-stems-midi.analysis.json` depuis la racine avec Node 24 pour reproduire [flight.json](tracks/boss1/flight.json) et les registres MIDI agrégés de l’Atelier. Le générateur utilise l’analyse du master et les phrases instrumentales, leurs hauteurs, tenues et attaques. Les figures et les changements de quartier sont composés pour Boss 1. Le vol charge uniquement le master et les données de parcours. Les sources de travail restent privées.

**Pilotage.** Les coordonnées locales vont de −1 à 1, Y positif vers le bas. [La même courbe](flight-path.js) sert à l’affichage, au jugement et à l’édition. Le moteur intercale les franchissements aux instants exacts du master parmi les échantillons de suivi à 120 Hz. Le rayon est la tolérance du centre du vaisseau. Les volumes, la courbe et le dégagement des ailes sont testés séparément. Le centre doit passer à moins de 41 % du rayon pour un Perfect. Dash, Slalom et Dive demandent aussi un déplacement orienté dans les dernières 295, 245, 215 ou 175 ms selon la difficulté. Le Glide tient compte du suivi entre les passages. Les collisions utilisent une enveloppe de 0,54 unité autour du vaisseau et des volumes simplifiés propres à chaque structure. La progression longitudinale est intégrée à 50 Hz à partir des basses, attaques et drops, puis interpolée en fonction du temps du master. Le bilan pondère les passages à 75 % et le suivi à 25 %. Les séries augmentent le score. Les anciens records restent archivés.

**Création.** Avec Boss 1 sélectionné, ouvrir Atelier → Rhythm Flight. Choisir la difficulté et la plage de travail. Modifier une courbe, un passage ou un effet puis appliquer. « Suivre ce MIDI » ajuste les points existants à partir du registre choisi. Les verrous protègent aussi les raccords des courbes. Boucle 3D joue les modifications locales sans établir de record. Exporter les quatre vols ensemble pour partager le JSON. Les modifications restent dans ce navigateur et n’affectent pas le niveau officiel.

**Vérification.** Lancer `npm test`, puis `python3 -m http.server 4211` et dans un autre terminal `node flight-check.cjs` avec Chromium et Playwright. Ce dernier contrôle injecte un doigt simulé sur une horloge pilotée pour parcourir le niveau entier. Il vérifie aussi la reprise, les deux caméras, le changement de format et le record. Il ne mesure pas les performances d’un téléphone réel. Le vol nécessite WebGL 2.

### V51 • Boss 1, Flow à quatre directions

La flèche sur la bille violette indique le mouvement à venir, même en mode une main. Suivre la traîne en gardant le pouce posé. Le premier retournement conserve son tracé. Aucun autre geste ponctuel pendant un Flow, avec 550 ms de marge de chaque côté.

En Duo ou Quad, dès Normal avec Flow Solo désactivé, les deux pouces descendent ensemble à 22,48 s, remontent à 98,11 s et redescendent à 133,22 s. À 36,73 s, commencer avec le pouce droit vers la gauche, puis reprendre avec le gauche à 39,74 s. Le trajet inverse commence à 80,14 s. En Accessible et Flow Solo, chaque traîne se joue avec un seul pouce.

Pour reconstruire la partition à partir des arrangements instrumentaux V49 conservés, exécuter `node offline/flow51.mjs` à la racine. Les records V51 sont séparés des précédents.

### V49 • Deux voix sur Boss 1

Le [mode classique](https://madec01.github.io/Way/#boss1) lit les huit partitions finales de [polyphony.json](tracks/boss1/polyphony.json). Le premier Flow reste celui de la V48. En Duo dès Normal, saisir le synthé à droite et frapper la percussion à gauche vers 22,49 s. Les deux pouces se libèrent avant le deuxième drop à 122,15 s. En Solo et en Accessible, les longs rubans restent isolés. Les anciens records restent dans le profil.

| Difficulté | Duo | Flow Solo | Frappes superposées aux huit phrases en Duo |
|---|---:|---:|---:|
| Accessible | 73 | 73 | 0 |
| Normal | 203 | 174 | 18 |
| Expert | 329 | 272 | 32 |
| RIFT | 392 | 320 | 46 |

Le dernier chiffre compte les gestes indépendants strictement à l’intérieur des rubans, une seule fois par frappe. Les vibrations intégrées au ruban ne comptent pas comme gestes.

#### Principes pour les futurs morceaux

1. Repérer les accents à protéger et les phrases emblématiques sur la carte temporelle du master. Réserver les mains nécessaires avant de placer les accompagnements. Laisser de la place aux relâchements.
2. Choisir une voix par main. Conserver les motifs courts compatibles, puis doser les réponses de l’instrument libre selon la difficulté. En Solo, faire entendre les accents à travers la lumière et le toucher du ruban.
3. Dériver les courbes de la hauteur et la vitesse du phrasé. Limiter la vitesse latérale et éviter les demi-tours. Protéger les passages déjà approuvés par un test de trajectoire.
4. Conserver la provenance des gestes. Vérifier la faisabilité et tester chaque arrangement sur le morceau complet. Livrer la partition terminée sans remplacer à nouveau les gestes sur le téléphone.

Pour reproduire Boss 1, lancer depuis la racine avec Node 24 `node offline/polyphony.mjs /chemin/prive/Boss1-stems-midi.analysis.json`. Le plan, les instruments, les bornes et les exceptions de drops sont spécifiques à ce titre. Les fichiers d’analyse privés restent hors du dépôt. Chaque geste référence son instrument, sa piste et son événement. Pour les doubles manuels, le champ `cue` signale une attribution déduite des attaques voisines dans une fenêtre de 43 ms. L’Atelier affiche l’instrument du geste sélectionné. Les enveloppes `force` et les positions relatives `ribbonAccents` pilotent le rendu et le retour tactile.

Vérifications avec `npm test`, puis `node boss1-check.cjs` et `node flow-duo-check.cjs` contre un serveur local sur le port 4211.

### V48 • Résonance de la cité

Dans [Boss 1](https://madec01.github.io/Way/#boss1), ouvrir **Réglages → Boss 1 · Résonance**. Choisir la portée du pouce, la réaction lumineuse et la rotation. La caméra globale stable ou fixe reste prioritaire. En 360°, les longs Flow peuvent faire tourner la ville si les mouvements tactiles sont réglés à 50 % ou plus. Les cibles restent fixes par rapport à l’écran.

Suivre la traîne dans la moitié basse. En cas de perte de contact, retoucher la traîne dans les 200 ms. Les marques du morceau, les prises de l’Atelier, le son et les records restent inchangés. Le mode léger conserve les ondes et les déchirures. Les façades réagissent en 3D adaptative.

Tests locaux avec un serveur HTTP sur le port 4211 et Chromium installé dans /usr/bin/chromium. Lancer `npm test`, `node boss-pulse-check.cjs` et `node flow-duo-check.cjs`.

### LIVE

**LIVE** remplace Freestyle. Pour Boss 1, l’ouverture de la scène télécharge à la demande les [six groupes publics](LIVE-AUDIO.md) issus de dix exports. Les nombres en secondes sur les cristaux annoncent les premières entrées. Le mix reconstruit est environ 3,2 dB plus doux que le master. L’appareil peut le garder hors ligne après le premier chargement, dans la limite du cache disponible. Les autres morceaux proposent trois bandes du master clairement identifiées.

- Toucher un cristal pour un accent, le maintenir pour un solo et le relâcher pour revenir au dosage précédent.
- Glisser verticalement pour régler la présence. Rapprocher deux doigts pour fermer le mix et les écarter pour ouvrir le paysage.
- Balayer horizontalement pour relancer le mix sur le prochain temps détecté. « Libre » raccourcit cette transition. « Mix initial » ramène tous les groupes à leur niveau de référence.
- Cocher « Enregistrer » avant d’entrer, puis mettre en pause et choisir « Garder la prise » ou « Exporter JSON ». Après un retour en arrière, le premier nouveau geste remplace la suite de la prise en cours. Les prises déjà sauvegardées restent disponibles dans le sélecteur de mix.
- Pour rejouer, sélectionner une prise ou importer son JSON depuis la scène du même morceau. Les fichiers contiennent uniquement la signature et les commandes horodatées. Le relief visuel et les mouvements sont dérivés des commandes et des niveaux audio en respectant les préférences locales. « Mix initial » permet de reprendre la main.

Pour vérifier les commandes et les performances enregistrées sur la scène LIVE, lancer `node stage-check.cjs`.

### V43 • Flow duo

Sur les huit morceaux, choisir **Duo** ou **Quad** puis **Flow duo**. Le bouton violet bascule entre les deux styles. Le jeu conserve une préférence Solo enregistrée et active Flow duo par défaut sur une nouvelle installation. À une main, les deux voix sont ramenées à un seul ruban.

- **Deux pouces** indique deux rubans parallèles. Faire le même geste des deux côtés.
- **Relais** indique le côté qui reprend la phrase. Poser le second pouce sur la nouvelle bille au temps indiqué. Le premier peut rester appuyé pendant le passage.
- **Flow solo** conserve la phrase sur un seul côté. Les phrases alternent entre les pouces en Duo et Quad.

[Essayer sur Boss 1](https://madec01.github.io/Way/#boss1). Le premier ruban gauche commence à 4,47 s, le premier double à 22,48 s et les deux premiers changements de main à 39,74 s et 83,16 s. Les longues phrases musicales remplacent une partie des frappes. Les anciens records restent dans le profil.

Pour reconstruire les trajectoires, exécuter `node offline/long-flows.mjs /chemin/prive/Boss1-stems-midi.analysis.json`. Les autres pistes utilisent les phrases des analyses existantes. Seuls les points de jeu normalisés, leurs dates, les types de mouvement et les empreintes des masters sont inclus dans `flow-lines.json`.

### V42 • Boss 1

[Ouvrir Boss 1 en Normal](https://madec01.github.io/Way/#boss1). Le choix de la difficulté charge la nouvelle chorégraphie. **Flow solo** réserve les deux pouces pendant le tracé. En mode une main, le jeu adapte la piste Solo au côté choisi.

| Difficulté | Duo et Quad | Flow solo |
| --- | ---: | ---: |
| Accessible | 100 | 102 |
| Normal | 254 | 251 |
| Expert | 440 | 416 |
| RIFT | 512 | 492 |

Les variantes Solo répondent aux phrases par des gestes avant ou après le ruban. Le nombre de gestes peut donc augmenter. Les records des anciennes partitions restent dans le profil. Voyage conserve ses scores. L’extrait suit la sélection et le tutoriel utilise des passages de Normal.

Pour reproduire les arrangements, utiliser `node offline/boss1.mjs /chemin/prive/Boss1-stems-midi.analysis.json` avec l’analyse combinée et calée de Boss 1. Seul le fichier de gestes `tracks/boss1/arrangements.json` est produit. Le master, les lumières et les effets proviennent du niveau Voyage.

### V41 • Boss 1 — Voyage

[Ouvrir Voyage](https://madec01.github.io/Way/#voyage) ou sélectionner **Voyage** sur la fiche Boss 1. Cette variante utilise la précision Normal et possède ses propres records. Elle propose 298 gestes en Duo et Quad, 216 à une main. Le bouton **Normal** retrouve la partition précédente. Le master reste identique. Les six courbes de lumière et la partition suffisent au jeu.

### V40 • Atelier V3

[Guide de création](ATELIER-V3.md) · [Analyse locale des stems et MIDI](offline/STEMS.md)

Superposer les prises, comparer les corrections et décliner le projet en quatre difficultés, à deux mains ou en Solo. Le master seul reste utilisable.

### V39 • Atelier V2

Dans **Atelier**, déplace le curseur de la forme d’onde pour prévisualiser le tunnel et les billes du niveau. **Pistes** agrandit la chronologie. **Prise live** ouvre la prise en direct au curseur avec 1,5 s d’élan. La barre du haut permet de revenir dans le morceau. Rejouer un passage ajoute une couche de gestes, les prises brutes restent disponibles dans le fichier.

1. Ouvre **Tempo et moments** depuis l’Atelier ou depuis **Créer**. Lance l’écoute et tape **TAP BPM** sur chaque temps en commençant sur le premier temps d’une mesure. Active **Métronome** pour comparer les clics à la musique. Ajuste le BPM, le nombre de temps par mesure et le premier temps par pas de 10 ms. Vérifie le début et la fin. La boucle de quatre mesures reprend au début de la mesure choisie.
2. Dans **Moments**, touche un bouton pour marquer un instant ou maintiens-le sur toute une phrase. Sélectionne un repère pour préciser l’instrument, l’intention, l’importance, le début et la fin. **Appliquer** reporte les repères dans la timeline. Les boutons du tunnel permettent aussi de les ajouter en jouant.
3. Depuis la pause, **Télécharger la prise** produit le JSON des gestes et des repères. Depuis l’Atelier, **Exporter** inclut la partition du projet. Les fichiers ne contiennent pas le son. L’import se fait par **Ouvrir JSON** avec le même morceau sélectionné.

Le bloc `musicMap` contient `grid` (BPM, `anchor` en secondes, `meter` en temps par mesure et méthode) et `moments` (type, début, fin, texte et importance de 1 à 3). L’estimation conserve la carte de battements d’origine. Un calage manuel ou tapé crée une grille à tempo constant sans déplacer les gestes enregistrés. Pour un morceau à tempo variable, conserve la grille d’origine et indique les changements dans les repères.

### V38 • Créer en direct

Sur la pochette du morceau, touche **Créer** puis **Enregistrer**. Joue dans le tunnel avec un ou deux doigts. La moitié de départ définit la main. Touche brièvement pour un Tap, balaie pour une coupe, maintiens au moins 250 ms pour un Hold ou trace un mouvement pendant au moins 450 ms pour un Flow.

**Pause** permet de reprendre, de tester la partition ou de télécharger le fichier `*-live-*.rift.json`. Le jeu conserve la dernière prise de chaque morceau sur cet appareil à la pause et à la fin, dans la limite du stockage disponible. Télécharge les prises à garder avant de recommencer. Aucun son ni geste n’est envoyé automatiquement.

Pour retravailler une prise, sélectionne le même morceau puis **Atelier → Ouvrir JSON**. La liste `notes` respecte le temps de récupération de chaque main. Pour retrouver les coups rapprochés, utilise `take.strokes` dans le fichier original. Chaque `sourceId` de forme `live-i` désigne le geste d’indice i. Les points sont normalisés sur l’écran, avec le temps en secondes sur le morceau, compensation tactile déjà appliquée. Les gestes interrompus portent le marqueur `interrupted`. L’empreinte audio identifie le mix.

### V37.1 • Flow vivant, mondes, profil et Mix

**Flow** — Attrape la bille violette et garde le doigt sur le cœur lumineux de la traîne. Elle dévoile jusqu’à 1,12 seconde de mélodie. Le chevron décalé indique la direction si le pouce masque la courbe. Il ne faut pas le toucher. Les changements de direction marqués déclenchent une courte vibration sur les appareils compatibles. Le tracé, les vibrations et le jugement partagent les mêmes positions musicales.

**Mondes** — La cité de Boss 1 se construit au passage du joueur, Mywork plonge sous la surface et le vent de Desert 3 soulève le sable. Des créatures lumineuses traversent plusieurs mondes. Le décor converge vers les portails et les deux environnements se superposent dans Fusion. Le mode léger utilise des panoramas issus du rendu 3D. Les mouvements réduits restent disponibles.

**Profil** — Les parties complètes avec score, Mix compris, donnent 1 XP par geste réussi. Les anciens résultats du profil comptent aussi. Les six succès rapportent chacun 40 XP. Les déblocages modifient seulement l’apparence. Le défi quotidien se renouvelle à minuit UTC et vaut 100 XP une fois par jour. Pour l’essayer, ouvre **Profil** puis le défi. Les médailles des pochettes indiquent le meilleur grade à partir de C pour la difficulté sélectionnée.

**Fantôme** — Les nouvelles parties complètes enregistrent localement le détail du meilleur score par configuration. Au prochain essai, le compteur indique la différence sur les gestes déjà jugés, même si les deux doigts sont arrivés dans l’ordre inverse. Les anciens scores globaux restent conservés séparément. Le compteur se masque dans **Réglages**.

**Mes Mix** — Sélectionne trois titres et un mode dans **∞ Mix**, saisis un nom puis touche **Enregistrer**. Le menu **Mes Mix** restaure le mode et les morceaux dans leur ordre. Le niveau et les commandes restent ceux de l’accueil. Les Mix et leurs fichiers optionnels utilisent IndexedDB sur cet appareil. Effacer les données du site les supprime.

**Fusion** — Le moteur privilégie les débuts et fins des phrases détectées. Il ajuste la longueur des extraits de quatre temps au maximum autour de la cible. Régénère les repères après une analyse avec `node offline/mix-phrases.cjs`. En option, dans **Entrées instrumentales**, ajoute une piste isolée par morceau. Exporte-la avec les mêmes silences, le même début et la même durée que le MP3. Le jeu vérifie la durée à 80 ms près, mais ne peut pas détecter une erreur de placement interne. L’instrument cède la place au mix complet en quatre temps. Aucune piste n’est envoyée au serveur.

### V33 • Mix et mondes vivants

Choisis la difficulté, les zones et l’aide Flow solo sur l’accueil. Touche **∞ Mix** puis sélectionne trois morceaux différents. Le premier trio proposé depuis Boss 1 réunit Boss 1, Mywork et EVI 6, autour de 130 BPM.

- **Voyage** enchaîne les trois titres complets. Deux portails révèlent les paysages suivants. La durée du fondu respecte les gestes en fin et début de morceau.
- **Fusion** alterne neuf extraits de 24, 16 puis 32 temps par morceau. La sélection privilégie les accents et les drops. Deux pistes se superposent pendant quatre temps si leurs tempos sont proches, un temps sinon. La hauteur et la vitesse des MP3 restent intactes. Les maintiens et les rubans qui traverseraient un raccord sont écartés.
- Le combo et le score suivent le parcours entier. Les records sont séparés par trio ordonné, mode, difficulté, zones et aide. **Carte** ouvre les cinq étapes d’entraînement d’un seul morceau.

Le mix charge et décode les trois pistes avant le décompte. Les MP3 restent séparés. Web Audio programme les entrées, les sorties et les fondus sur une horloge commune. La scène utilise le temps local de son morceau, les gestes utilisent le temps global. Les images des portails et du mode allégé sont issues des 40 scènes 3D. Pour les régénérer, lancer le serveur local puis `node bake-scenes.cjs http://127.0.0.1:4195/` avec Playwright et Chromium.

### V32 • Gestes et Flow solo

Sur **Boss 1**, touche **Tutoriel · 45 s** pour essayer 18 gestes en Duo avec les fenêtres de la difficulté Accessible. La leçon suit le MP3 original et ne modifie aucun record.

Chaque morceau possède désormais quatre partitions Solo. Avec les dépendances Python de l’analyse installées, exécuter `python offline/solo.py tracks/boss1` ou `python offline/solo.py` pour tout le catalogue. Le script lit les partitions V30 et les analyses locales, sélectionne les phrases à tracer puis restitue des attaques mélodiques et rythmiques dans les espaces disponibles. Les fichiers `tracks/<morceau>/solo/*.rift.json` partagent le MP3, le spectre et les événements de décor de la version complète. Sur Boss 1, le mode Solo propose 185 gestes en Normal et 342 en RIFT. Les anciens records restent dans le profil.

En Expert et RIFT, les Parfaits consécutifs donnent un bonus croissant de 10 points par geste à partir du deuxième, plafonné à 200 avant multiplicateur. Le décor prend des teintes dorées en Euphorie. La Transe colore progressivement le monde en turquoise et magenta et retombe doucement après une erreur.

### V31 • Voyage

Choisis un morceau puis touche **Carte** à côté du nombre de gestes. Les cinq cartes permettent de commencer une étape en entraînement, avec la difficulté et les commandes choisies. Une phrase commencée avant la frontière peut se terminer après celle-ci. Les entraînements ne modifient pas les records. Pour jouer tout le voyage, utilise **RIFT** sur la fiche du morceau.

| Morceau | Itinéraire |
|---|---|
| Boss 1 | Cité néon → Lanternes → Pont suspendu → Sanctuaire → Toits au soleil levant |
| Boss 3 | Lave → Basalte → Géodes de glace → Forge → Îlots après les cendres |
| Mywork | Houle → Coraux → Méduses → Cathédrale engloutie → Voiliers |
| 28012022 | Débris → Chantier orbital → Voiles solaires → Saut gravitationnel → Lunes |
| Desert 3 | Dunes → Tempête → Temple → Pyramides et éclipse → Balises stellaires |
| Attraction 2 | Hélices → Satellites → Anneaux → Champ magnétique → Fleurs astrales |
| EVI 6 | Nef → Orgues → Vitraux → Rosaces → Ailes de lumière |
| Zen | Îles → Bambous → Lotus → Lanternes → Cerisiers |

**3D adaptative** affiche les volumes en temps réel. **Horizon stable** garde le trajet sans tonneaux. **Décor léger** et la réduction des animations utilisent des panoramas issus du même moteur, avec fondu entre étapes. **Décor fixe** reste sur la première vue du morceau ou sur celle de l’étape choisie.

Les dates de transition sont définies dans `itinerary.js` et alignées sur les accents ou les temps réels. `landmarks.js` construit les volumes à la demande. Pour recalculer les 40 panoramas depuis les sources, lancer `python -m http.server 4195 --bind 127.0.0.1` puis `node bake-scenes.cjs` avec Playwright et Chromium installés.

### Partitions V30

Les huit morceaux proposent quatre difficultés. Accessible laisse de l’espace entre les gestes. Normal introduit les accords à deux pouces. Expert ajoute des attaques mélodiques secondaires et des séquences plus serrées. En RIFT, les rôles rythmiques et mélodiques changent de main toutes les 32 pulsations lorsque les pouces sont libres. Expert et RIFT partagent les mêmes tolérances tactiles.

Pour la partition intégrale, sélectionne **Quad** ou **Duo** et décoche **Flow solo**. En mode une main, les accords sont adaptés. Le compteur de l’accueil indique le nombre de gestes réellement joués.

| Morceau | Accessible | Normal | Expert | RIFT |
|---|---:|---:|---:|---:|
| 28012022 · Remastered | 173 | 335 | 457 | 636 |
| Attraction 2 | 172 | 337 | 447 | 638 |
| Boss 1 | 104 | 221 | 297 | 403 |
| Boss 3 | 179 | 340 | 496 | 598 |
| Desert 3 | 240 | 375 | 525 | 652 |
| EVI 6 | 216 | 407 | 520 | 681 |
| Mywork | 195 | 404 | 538 | 677 |
| Zen | 190 | 334 | 461 | 603 |

Les anciennes partitions restent dans chaque dossier de morceau. Les nouvelles sont dans le sous-dossier `v30/`. Les records antérieurs restent consultables sous **Profil** avec la mention V29. Les scores de la V30 sont enregistrés séparément.

### Aides et effets

Dans **Réglages → Aide visuelle** ou en pause pendant une partie, choisis **Chiffres et cercles** (par défaut), **Cercles seuls** ou **Billes seules**. La lumière se resserre vers le cœur de la prochaine bille. Deux 1 se jouent ensemble. Ce choix reste sur l’appareil.

En 3D adaptative, les paysages évoluent en cinq étapes calées sur les battements et les changements de section. Sur Desert 3, traverse les dunes, la tempête, les ruines, l’éclipse et la nuit étoilée. Choisis **Horizon stable** pour éviter les rotations. **Décor fixe** fige le paysage.

La **Transe** enrichit les traînées à 10 réussites, ajoute des particules à 25, transforme les matières à 50, dessine des aurores à 75 et illumine le paysage à 100. Les effets dépendent des réglages de rendu et de mouvement.

**Résonance** est un maintien blanc qui se termine sur un accent. Garde le doigt posé jusqu’au signal de relâchement pour envoyer une onde lumineuse. Le barème reste celui des maintiens dorés. Essaie Boss 1 en Normal vers 21 secondes.

Balayer la pochette, toucher une miniature ou utiliser les flèches du clavier pour changer de morceau. **Préécoute** lance un extrait de 15 secondes. Chaque changement de titre lance son extrait en fondu jusqu’à ce que tu coupes le son ou quittes la bibliothèque. **RIFT** lance un décompte de trois temps avant le morceau.

[Profil](https://madec01.github.io/Way/#profil) affiche les records existants par difficulté et par mode. Les grades, le meilleur combo et les totaux de parties et de gestes réussis sont comptabilisés localement depuis la V16, à la fin des morceaux complets. Dans **Réglages**, tu peux installer ou mettre à jour le jeu et choisir un rendu graphique allégé.

Boss 1, Boss 3, Mywork, 28012022 · Remastered, Desert 3, Attraction 2, EVI 6 et Zen ont chacun une analyse hors ligne et quatre partitions. La PWA conserve les morceaux et difficultés déjà ouverts sous réserve de place disponible. Après une mise à jour, les ouvrir une première fois en ligne. Commencer en paysage. Sélectionner Accessible, Normal, Expert ou RIFT pour jouer le morceau entier. Pour Boss 1, le bouton Extrait manuel donne accès à une interprétation alternative des 30 premières secondes, sans record. Les anciens records et les niveaux stockés dans IndexedDB sont conservés. Les nouveaux records sont séparés par difficulté.

**Quelle bille jouer ?** Le repère blanc **1** est prioritaire, le **2** annonce la suite. Deux **1** se jouent simultanément. **1 › 2** signifie que les deux gestes se succèdent dans la même zone. Le rang est commun aux deux mains et se met à jour dès la prise d’un maintien ou d’un Flow. Les billes en retard restent rattrapables après avoir cédé la priorité. En Quad, chaque zone a son propre axe d’arrivée.

**Quand frapper ?** Le cercle coloré reste sur la cible. Le cercle blanc rétrécit autour de lui. Frapper quand les deux se rejoignent et que la cible s’illumine. Ce repère suit le temps du morceau avec le réglage de décalage visuel.

- Toucher le point bleu au contact avec le repère.
- Couper le cristal rouge en traversant son centre dans le sens de la flèche.
- Maintenir l’anneau doré et relâcher à la fin du décompte.
- Poser le doigt au début du ruban violet (∿), puis suivre la portion lumineuse sur le tracé déjà visible. Relâcher à la fin ou trancher si une flèche finale apparaît.

Les gestes nécessitent un écran tactile pour les combinaisons à deux mains. La souris permet de tester une main. La pause est accessible par P. Les vibrations sont facultatives et dépendent de l’appareil.

**Une main** se choisit sur l’accueil dans le menu des zones. Sélectionner gauche ou droite. Trois repères apparaissent du côté du pouce choisi. Toucher le repère coloré au bon moment, couper les rouges selon leur flèche et attraper la bille violette puis suivre sa traîne en hauteur et sur les côtés. Les frappes qui se chevauchent ou sont trop proches sont retirées sans décaler les autres. Le mode active Flow solo et sépare les records de chaque main. Revenir à Duo ou Quad restaure la préférence précédente. L’Atelier garde la partition d’origine.

**Flow solo** est activé par défaut sur l’accueil. Les autres frappes disparaissent pendant le Flow et la traîne se termine automatiquement si elle a été suivie. Un intervalle de 800 ms du même côté et 550 ms de l’autre permet de replacer les doigts. Décocher cette case pour retrouver la chorégraphie complète. L’Atelier teste toujours la partition intégrale.

Un contact direct sur une bille visible l’active dès son approche. Le repère fixe accepte aussi une anticipation de 500 ms. Après le temps, une bille peut rester jusqu’à 550 ms, moins si le geste se termine ou si une autre bille arrive sur le même repère. En dehors de la fenêtre habituelle, un geste correct rapporte moins de points et conserve le combo en Accessible et Normal. En Expert et RIFT, il interrompt le combo. Les coupes et maintiens nécessitent toujours leur geste.

## Mouvements automatiques

Dans **Réglages** ou en pause, le menu **Caméra** propose **Immersifs · 360°** par défaut pour les rotations complètes sauf en Accessible, où l’horizon démarre stable. Un choix explicite prime sur les réglages par défaut. Avec **Horizon stable**, l’horizon reste droit même pendant les gestes, les couleurs continuent de suivre la musique et le défilement garde une vitesse constante réduite. **Décor fixe** arrête le défilement. **Doux** autorise de petites inclinaisons. Le choix reste enregistré sur l’appareil.

Le décor suit la grille réelle du morceau, même sans toucher l’écran. Les billes et les repères restent indépendants de la caméra. Le rendu léger remplace les tours complets par des inclinaisons. La préférence système de réduction des animations désactive ces mouvements.

## RIFT, ZEN et Quad

**RIFT** conserve les points et les records. **ZEN** garde les billes et les réactions du décor sans afficher de jugement ni enregistrer de score. Les deux modes envoient le morceau directement au volume général, sans filtre, effet stéréo ou réverbération. Les effets audio tactiles sont réservés à Freestyle.

**Quad · 4 zones** place deux repères par pouce en conservant la main, l’instant et la durée de chaque geste. Sur certaines paires de bleues, une lueur apparaît dans la seconde zone après la première frappe. Glisse vers elle ou frappe les deux séparément. Le Flow quitte les repères et suit la hauteur de la mélodie comme en Duo. Les records Quad sont séparés de ceux de **Duo · 2 zones**. Les nouvelles installations démarrent en Quad et les installations existantes conservent leur sélection.

En caméra immersive, garde une bleue sous le doigt pour tourner le décor. Une coupe rouge ouvre une déchirure de lumière dans le sens du geste sans incliner la caméra. Les séries prolongées déclenchent une montée progressive en **Transe** avec des traînées plus longues et un affichage discret. La pause permet de régler les mouvements tactiles et, sur les appareils compatibles, la durée des vibrations. Les maintiens et les Flow suivis vibrent en rythme.

## Freestyle · Résonance

Choisir l’un des huit titres puis **Freestyle**. Le morceau joue sans score ni billes. Un casque stéréo facilite l’écoute des côtés. Commencer à volume modéré.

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

Les images rift.png, orb.png et les quatre pochettes WebP de la V25 ont été générées pour le projet. Les pochettes de Desert 3, Attraction 2, EVI 6 et Zen sont indépendantes des images intégrées aux MP3. Barlow est sous OFL. Le [runner précédent](https://madec01.github.io/Way/runner.html) et sa [documentation](RUNNER.md) restent disponibles en ligne. Three.js est sous licence MIT. Les MP3 fournis ne sont pas placés sous la licence des outils.

## V14 · Immersion

La partie utilise deux surfaces indépendantes. WebGL 2 affiche les décors 3D sous le canevas des gestes. Le menu, les appareils sans WebGL 2 et les appareils configurés pour réduire les animations gardent le fond illustré. La résolution du décor et la diffusion des lumières s’adaptent si les images prennent trop de temps à calculer.

Les arches de Boss 1 s’ouvrent sur une ville, Boss 3 traverse un canyon de lave, Mywork suit les vagues et 28012022 · Remastered passe entre les anneaux d’un trou noir. Desert 3 traverse les dunes, Attraction 2 les orbites entrelacées, EVI 6 une nef aux piliers lumineux et Zen des îles flottantes. Les sommets, les matériaux et la trajectoire sont construits dans worlds.js et voyage.js. La position de la caméra dans le parcours est exprimée par le défilement du monde. Le calcul utilise directement le temps du morceau, les battements, les fréquences et les drops. Le décor ne modifie ni les dates des gestes ni les coordonnées tactiles.

## V15 · Sensations

Les touches font éclater la bille en fragments, les coupes séparent ses deux moitiés et les doubles frappes créent une onde entre les mains. Le Hold concentre des étincelles. Les traînées suivent les doigts et la vitesse des gestes. En Flow solo, le doigt peut reprendre le courant dans les 200 ms après une brève perte de contact. Le retour haptique dépend du navigateur et du réglage Vibrations. Aucun son de frappe ne se superpose à la musique.

La jauge d’Euphorie se remplit en fonction de la précision. Sept gestes parfaits suffisent. Un raté retire une demi-unité. Une fois la jauge pleine, le prochain accent proche ou battement lance un bonus ×2 d’environ six secondes. Seul le décor accélère. Les nouveaux points sont comparés aux records existants qui restent enregistrés. La précision et le grade de D à S+ restent indépendants du multiplicateur.

L’écran de résultats distingue le taux de réussite par geste et la précision chronologique. Les barres basses désignent les passages à reprendre. Les boutons « Travailler » relancent jusqu’à deux segments avec un temps de préparation. L’entraînement ne modifie aucun record. Pour le tester dans Chromium avec des erreurs simulées, lancer `SAMPLE=1 SOLO=1 PRACTICE=1 node rift-check.cjs http://localhost:4312/`.
