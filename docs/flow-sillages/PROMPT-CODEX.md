# RIFT · Flow violets, sillages et relais à deux pouces

Dans Madec01/Way, réalise et teste cette évolution dans le véritable atelier d’entraînement de RIFT. Le dossier docs/flow-sillages de la branche codex/flow-sillages contient le prototype de référence. Pars de la version actuelle du jeu. La référence du kit est la V127, commit f69cee3. Vérifie les changements survenus depuis et conserve le travail récent.

**Objectif de jeu.** Les pouces doivent pouvoir danser sur la musique. Le joueur lit son prochain mouvement en amont, garde les yeux sur le parcours et passe d’une main à l’autre sans temps mort. La difficulté vient du rythme et de la coordination. Un pouce peut dessiner un huit imparfait et réussir.

## 1. Périmètre et décisions validées

- Intègre ces comportements dans les exercices du jeu. Utilise les modules et le rendu existants. La démo autonome sert à comparer les sensations. Ne remplace pas l’application par cette page et ne crée pas un deuxième atelier.
- Commence par lire practice.js, practice-art.js, orbs.js et tunnel.js ou leurs équivalents actuels. Retrouve la définition des exercices, le calcul des trajectoires, le rendu des matières, les entrées multipoints et le jugement. Vérifie ce que partagent les modes.
- Conserve les billes existantes, leurs codes couleur, symboles et fonctions. Écarte les cinq variantes expérimentales Cross, Pulse simple, Charge, Impact et RIFT Breach. Ne crée aucune nouvelle variante de bille. Conserve les exercices existants, dont Écho si présent, Bounce, Slice Bounce, chaîne mixte et Hold + frappes. Flow Pulse reste un Flow. Ne supprime aucun contenu du jeu sur la base de son nom seul.
- Ne régénère aucune partition. Préserve toutes les difficultés et variantes, les positions, les timings, les trajectoires, les durées, les contrôles, le master, la calibration, les scores, les records et les clés de stockage. Ne change pas le jugement classé ni les autres modes. Les nouvelles tolérances restent propres aux exercices concernés. Si un rendu est partagé, isole les changements par contexte et teste les autres usages.
- Calcule et compare les empreintes des fichiers musicaux et de partitions avant et après. Vérifie également l’intégrité des données de gestes si elles sont intégrées à des fichiers modifiés.

## 2. Rails violets en forme de sillage

Crée un ruban d’énergie violet, finement texturé et vivant, dans la matière des billes de RIFT. Observe le Miroir de la démo en mouvement. À vitesse normale, on doit voir en un regard où chaque pouce ira ensuite.

- Prolonge la trajectoire à venir depuis la profondeur du monde jusqu’au niveau du pouce. Essaie environ quatre temps d’anticipation, puis ajuste à la densité et à la perspective. Préserve le tracé exact de référence.
- Fais varier la largeur et la densité de fibres translucides autour de l’axe. Quelques filaments plus clairs s’entrelacent doucement dans le violet. Garde un centre perceptible jusque dans les virages. Une texture animée ne doit jamais déplacer la cible tactile.
- Élimine les bords parallèles rigides, les capsules, les gros tubes opaques, le point lumineux terminal et les flèches décoratives. Respecte les symboles indispensables sur les autres gestes.
- Distingue nettement la trajectoire à suivre et le sillage déjà parcouru. Après le contact, laisse la matière en retrait à ses positions successives. Elle s’effile, se disperse puis disparaît progressivement. Essaie une persistance de 1,3 à 1,7 seconde avant ajustement. Au changement de direction, l’ancienne courbe doit encore exister. Aucune queue rigide qui pivote en bloc avec la bille.
- Préserve le contraste des notes suivantes. Réduis d’abord les grains, le halo et les couches secondaires si deux traces se superposent. Évite les flashs et la saturation blanche.
- Les rails arrivent directement à hauteur des pouces. Désactive par défaut le curseur déporté sur rail. Laisse l’aide facultative si elle existe. Le doigt peut masquer le contact, jamais le prochain virage. Fais réagir doucement la matière juste autour du pouce pour confirmer l’appui.
- Vérifie Miroir, Slalom, Dialogue, Indépendants, leur enchaînement, les variations de largeur, les croisements visuels et les changements de direction. Conserve les exercices Flow du prototype compatibles avec l’atelier.

## 3. Relais en trois temps et continuité musicale

La vitesse normale est celle de la musique. Chaque relais est une seule phrase continue.

| Temps | Main qui agit | Ce que le joueur doit ressentir |
| --- | --- | --- |
| 1 | Le premier pouce appuie sur sa position et part vers le centre. | Le départ coïncide avec l’accent. |
| 2 | Les deux pouces se rejoignent près du centre. Le second reprend immédiatement. | Un transfert continu avec deux contacts distincts. |
| 3 | Le second pouce atteint sa position extérieure. | Cette arrivée peut déjà lancer le retour. |

Prévois deux points de passage voisins afin que les pouces ne se heurtent pas. Autorise un bref chevauchement ou un léger décalage. Le prototype essaie jusqu’à 205 ms entre les deux contacts avec une fenêtre de passage liée au tempo. Ajuste après essais réels. Vérifie l’identité des contacts et leur progression. Un doigt unique qui traverse l’écran, deux doigts immobiles et une suite de taps sans glissement doivent échouer.

À 120 BPM, les trois repères s’enchaînent à 0, 0,5 et 1 seconde. Évite les arrêts au centre. Applique cette logique aux autres mouvements enchaînés, en respectant les divisions musicales. Si une distance est trop grande à tempo élevé, réduis d’abord l’amplitude des exercices générés. Propose la demi-vitesse en entraînement. Ne ralentis jamais le master pour compenser.

Utilise l’horloge musicale absolue, la grille réelle et le décalage déjà appliqué par le jeu. Un événement reste en phase après pause, reprise, repositionnement ou perte d’images. Évite tout deuxième décalage de calibration.

## 4. Figures sans rail et tolérance

Pour un S, un huit, une orbite, une spirale ou une vague, montre la silhouette attendue et le sens du mouvement avant le geste. Laisse le joueur dessiner naturellement. Aucune bille à poursuivre sous le doigt. Évalue chaque pouce indépendamment par phrase, avec un retour bref et compréhensible.

- Conserve un historique horodaté par contact. Lisse le bruit, rééchantillonne selon la distance parcourue, tolère une taille différente, un décalage spatial et une vitesse irrégulière. Les quatre temps de la démo sont une base pour les exercices synthétiques.
- Pour le huit, reconnais deux boucles de sens opposés avec un retour près du croisement. Accepte les boucles inégales. Rejette un cercle unique, un S et un simple balayage.
- Pour le S, cherche deux courbures latérales opposées et une progression globale. Accepte une inclinaison modérée. Rejette la diagonale, le cercle et le huit.
- Pour l’orbite, cherche un tour cohérent. Pour la spirale, vérifie aussi l’évolution du rayon. Pour les vagues et allers-retours, compte les changements de direction utiles selon le motif.
- Respecte le sens lorsqu’il fait partie de la consigne. Tolère les petites dérives et une brève perte de suivi. Une erreur locale ne doit pas annuler toute la phrase suivante. Garde une amplitude et une durée minimales pour exclure les tremblements et les gestes au hasard.
- Préserve la liberté du Libre orange. Dans les exercices à points numérotés, respecte l’ordre et laisse le trajet intermédiaire libre. Ne mélange pas le jugement d’une figure libre avec celui d’un rail guidé.
- Utilise formes.js comme point de départ. Affine les seuils avec des traces de vrais joueurs. Les tests synthétiques du kit ne prouvent pas à eux seuls la qualité de toutes les reconnaissances.

## 5. Intégration et validation

Commence par Miroir, Relais, S et Huit dans le moteur du jeu. Observe ces quatre exercices à vitesse normale puis termine l’ensemble. Tu peux répartir le travail entre agents pour le rendu, la reconnaissance et les tests. Garde une direction unique et contrôle les résultats ensemble.

Respecte les préférences de mouvement réduit, d’éclat, de son, de caméra et de qualité. Gère deux contacts simultanés, les annulations tactiles, les doigts qui changent de hauteur, la rotation de l’écran et les reprises. Purge les anciennes traces à la relance. Réutilise les tampons graphiques, plafonne le nombre de points et adapte le coût des fibres au profil. Vise 60 images par seconde sur Android. Mesure les temps de trame réels et précise le matériel utilisé.

Avant livraison, exécute les tests du dépôt et ceux du kit. Ajoute des tests des vrais modules intégrés, des contre-exemples pour chaque figure et des relais trop précoces ou trop tardifs. Vérifie portrait et paysage, petit écran, 96, 120 et 140 BPM, vitesse normale et réduite. Filme une séquence avec deux contacts visibles, un virage serré où la queue reste en place, deux relais successifs, un huit décalé accepté et un balayage refusé. Distingue les simulations des essais physiques. Corrige les défauts observés. Livre les modifications sur une branche de travail avec un bilan des tests, les empreintes, les captures et les limites restantes. Ne publie pas sur la branche principale ou GitHub Pages sans demande explicite.

## 6. Utiliser le kit

Depuis la racine du dépôt, lance un serveur statique local avec `python3 -m http.server 8000`, puis ouvre `http://localhost:8000/docs/flow-sillages/`. Pour une page autonome utilisable hors ligne, lance `node docs/flow-sillages/build.cjs`. Le script embarque les textures orb.png et prism116.webp du dépôt.

- index.html et atelier.js contiennent 26 exemples tactiles, la démonstration automatique, le métronome et l’option de fichier musical local.
- matiere.js reprend les textures de RIFT. sillage.js dessine le rail. formes.js compare les gestes.
- `node docs/flow-sillages/test-formes.cjs` exécute les cas S et huit sans dépendance.
- `node docs/flow-sillages/test-atelier.cjs` utilise Playwright et Chromium installés localement. CHROMIUM_PATH peut pointer vers un navigateur existant. Un argument facultatif indique le chemin du fichier HTML autonome. Le test simule les entrées de 26 exercices, trois tempos, deux vitesses et deux modes de pilotage puis contrôle les dimensions de quatre fenêtres.

Le kit ne contient ni partition de production ni master. La référence décisive reste le jeu manipulé avec deux pouces, en rythme.
