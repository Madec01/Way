# My Boy · Conduite des interprètes

Le master dure 202,56 s. Le fichier `sync.json` fournit 37 repères, 7 001 notes et 8 103 mesures à 40 Hz déjà alignées. La scène est évaluée en secondes du master. Un retour en arrière reconstruit les poses des corps et des mèches. Aucun déplacement de la partition jouable.

## Choix vocaux

J’ai réécouté le master sur les passages 10–32, 42–49, 86–96, 140–151 et 194–198 s. Les échos recouvrent le début de plusieurs consonnes. Les contacts suivants sont des points de jeu facial estimés, contrôlés à l’écoute et comparés à l’enveloppe Lead Vocals. La mesure RMS est celle du mix mono sur 24 ms, arrondie en dBFS. Elle inclut les instruments.

| M puis B (s) | Niveau du mix | Lead Vocals au pas de 25 ms le plus proche |
|---|---|---|
|15,915 / 16,210| −22 / −21 | 209 / 175 |
|26,730 / 27,075| −22 / −21 | 131 / 176 |
|145,395 / 145,715| −30 / −28 | 66 / 98 |

Je conserve ces six repères. Chacun impose 38 ms de fermeture au milieu d’une transition plus large. Les minima voisins de 16,255 et 27,015 restent décalés de quelques dizaines de millisecondes. Le MIDI donne la hauteur du chant et ne permet pas de confirmer une consonne. Le regard suit les appels « Hello », la respiration entre les voix et la descente vers la corniche. La forme de la bouche s’arrondit sur « It’s you » et « Come on » puis s’étire sur « Feel me ». Les replis des paupières combinent effort, respiration et clignements individuels. L'émail et la langue sont des détails de surface liés à l'ouverture de mâchoire. Les iris suivent le maillage texturé des portraits.

Le canal Backing Vocals est un bus commun. Le relais est un choix de mise en scène. Les échos d’introduction restent sans seconde chanteuse. Roux prend les phrases de 43,5–46,6, 48,72–49,23 et 54,15–57,25 s. Elle ouvre la réponse de 157,95 s avant de la confier à Cendre vers 159,7 s. Même partage vers 183,6 s, puis Roux répond à 186 s et Cendre à 188,74 s. Les échos finaux laissent Ohra seule. Les enveloppes coupent toute réponse muette.

## Conduite musicale et conséquences attendues

| Temps du master | Source et préparation | Contact, geste et trace |
|---|---|---|
|0–10,650| Basse, nuque à 10,080, souffle et lead | Ohra émerge du basalte, regarde le joueur, arrondit la fin du « Hello » |
|15,950–27,500| Appel, reprise du regard, tension du sternum | Deux contacts sur « My boy », repli de la main sur la corniche avant le cri |
|32,710| Accord et grosse caisse, armement vers 32,570 | Plongée d’Ohra puis premier moulinet. Sa main ouvre la première faille. Reprises à 33,554 et 34,059 laissant l’évent ouvert |
|42,700–54,278| Cuivres de l’armure de Roux, réponse vocale et guitare | Traction sur la paroi puis reprise latérale. La chute de lave reste découverte |
|65,080–75,850| Entrée de Cendre, épaules chargées, préparation à 75,710 | Guitare et kick réunissent les trois têtes, puis les moulinets partent à contresens. L’orgue se disloque |
|86,670–105,370| Appels du lead, arrêt des relances, tension des basses | Retour aux visages et aux gradins. Le lac devient le point d’appui du geste suivant |
|108,210| Armement du trio à 108,070, accord et kick communs | Plongée et mèches qui repartent latéralement. Les plaques du lac s’écartent et la faille reste ouverte |
|119,040–129,820| Tenues aiguës de guitare, réponse retardée de Roux | Arcs lents puis attaque latérale du groupe rapide, suspension de Cendre et éventails de lave |
|129,820–140,430| Montée dans le registre aigu puis descente | Second sommet à 137,400, rapprochement des panaches, retombée des cheveux et regard d’Ohra |
|140,430–151,350| Retour du lead doux, syllabes à 145,395 et 145,715 | Détente du visage, paupières, cendres. Silence des partenaires |
|151,350–162,140| Cri et réponses, grande flexion à 162,000 | Coup commun guitare et kick, rupture du sommet. Les mèches en voûte culminent vers 165,5 et se referment à 166,7 |
|172,970–183,750| Relais du lead à Ohra, Roux et Cendre tiennent le riff | Un seul fouetté à 183,700. Le signal de scène de 183,750 n’ajoute aucun geste |
|185,950–202,560| Riff puis arrêt à 189,130, souffle et dernier appel | Le corps freine avant les pointes des cheveux. Les paupières se ferment à 198,030 devant la montagne éventrée |

Les résonances de cordes et de vents sont très faibles. Leurs RMS de référence sont de 0,0129 et 0,0073 contre 0,1456 pour la guitare. Leur contribution à l’air et à l’éclairage reste contenue. Les attaques de batterie pilotent séparément les impulsions courtes, les cassures et la dispersion des braises. La basse alimente la charge lente.

## Du riff à la rotation

`score100.js` retient 90 accents corporels. Aux quatre premières grandes attaques, un accord Guitar et une note Drums 36 tombent à moins de 10 ms du contact choisi. Ils ne déclenchent qu’une seule pose. Les accents trop proches sont reportés sur les mèches et le détail des épaules. Onze séquences de moulinet ont un phrasé propre dans `acting105.js`. Roux tourne souvent en sens contraire et avec une réponse plus tardive. Les extrémités prennent environ 109 à 174 ms de retard selon la mèche et l’interprète.

Le solo compte 216 entrées Guitar. L’ancienne lecture du dernier accord effaçait des tenues aiguës dès la première attaque grave. Le traitement sépare maintenant la ligne haute, notamment les notes 71 de 121,512 à 123,512 et 72 de 124,205 à 126,205. Le geste se resserre autour des attaques groupées de 129,762 à 130,267. Les sommets 83 à 134,825 et 86 à 136,762 puis à 137,439 préparent la retombée sur 84 puis 71. Les extrêmes de rotation sont composés autour de ces attaques.

Les poses Blender supplémentaires se trouvent dans `offline/acting105.py`, appelé par `offline/divas100.py`. Le jeu combine les clips du rig avec une trajectoire analytique des douze chaînes de cinq articulations. La tête et le thorax dessinent une ellipse. Les mèches font un tour complet. Une première interpolation changeait brusquement de repère près du zénith. La correction oriente chaque segment depuis son axe courant en conservant la torsion de la chaîne. Le test vérifie les quatre quadrants dans l’espace 3D, la préparation, le contact, le retard et le retour arrière, en géométrie légère et détaillée. Il ne garantit pas l'absence de toute intersection de mèche.

## Contrôle des occultations

[Mesures par interprète et par région](v105/masks.json) · [outil Playwright](../../offline/masks105.cjs)

Depuis la racine du dépôt avec le jeu servi sur localhost:4798, Chromium avec WebGL et Playwright accessibles, lancer `node offline/masks105.cjs`. Le script intercepte seulement les modules de la page de contrôle pendant cette exécution. Il démarre une partie My Boy en Normal et rejoue quatre instants avec leurs préparations et suites à ±150 ms. Il force le tampon WebGL à la taille CSS de chaque écran pour compter des pixels comparables à la résolution de l’interface. Les maillages sont ceux du mode léger. L’horizon est stable. Aucune entrée tactile en cours de jeu.

Le rendu d’identifiants remplace la sortie couleur du matériau après le déplacement des sommets. Il sépare le portrait frontal (profondeur locale supérieure à 0,38), les zones des yeux et des lèvres, les mèches et le corps. Chaque ligne donne trois nombres dans l’ordre suivant.

1. Pixels projetés dans le cadre par le maillage facial seul. Le contour inclut les yeux et la bouche. On ne calcule pas cette référence isolée pour les mèches et le corps.
2. Pixels encore identifiables après le rendu de toute la scène 3D. Une surface transparente colorée peut effacer un identifiant. Le chiffre est donc conservateur.
3. Parmi les pixels visibles de la colonne précédente, ceux recouverts par le canevas de jeu à une opacité d’au moins 50 %. Le voile uniforme d’assombrissement et les commandes DOM sont exclus. Cette mesure couvre les notes et les guides du rendu Normal sans réussite simulée.

Les lignes suivent l’ordre Ohra, Roux, Cendre. À la première fracture, seule Ohra est présente. Un zéro dans la première colonne indique qu’aucune partie de la zone frontale ne se projette. Un œil ou une bouche peut disparaître derrière une mèche ou sous la joue pendant une plongée même si le mouvement de tête est visible. Cette mesure ne garantit pas la lisibilité subjective. Elle ne segmente pas individuellement les plaques de terrain.

Le premier passage d’identifiants montrait une occultation complète du portrait d’Ohra à 32,71 s et seulement 8 pixels du portrait de Roux à 75,85 s en paysage. J’ai orienté la joue vers la corniche, retardé les longueurs et réparti la plongée entre le cou et la colonne. La reprise du cadrage a aussi déplacé les visages par rapport au calque des notes. Le comptage final permet de vérifier chaque plan séparément.

### Visages à 108,210 s, après la reprise du cadrage

Pixels isolés / visibles en profondeur / recouverts par le jeu

| Cadre | Ohra | Roux | Cendre |
|---|---|---|---|
|844x390|2996 / 1690 / 0|1592 / 1053 / 0|479 / 290 / 0|
|390x844|1299 / 732 / 0|691 / 461 / 0|210 / 127 / 0|
|320x568|879 / 493 / 0|461 / 305 / 0|139 / 88 / 0|

En paysage, les zones oculaires visibles mesurent respectivement 132, 86 et 18 pixels au contact du lac. Les lèvres restent dessinées sur 58, 67 et 19 pixels. Ce relief ne se retrouve pas sur chaque frappe. À 75,85 et 162,14 s, une partie du visage de Roux passe derrière le calque de jeu en paysage. À 162,14 s les mèches et la plongée dissimulent presque entièrement les traits de Cendre, même sans interface. La préparation est plus dégagée.
