# RIFT — MY BOY · Le volcan vivant
## Mission Codex — Refaire la traversée psychédélique et l’animation du Phénix

Dans **Madec01/Way**, réalise cette refonte de My Boy de bout en bout. Interviens sur le décor 3D, l’animation et la mise en scène de Classique, en Original et en Evolution, ainsi que dans leur aperçu dédié. Lis les instructions du dépôt et vérifie les changements intervenus depuis la référence V121. Préserve les travaux récents hors périmètre.

Tu peux employer plusieurs agents spécialisés en animation Blender, architecture, chorégraphie musicale, rendu et validation. Une seule direction artistique supervise le résultat. Regarde les séquences assemblées à vitesse normale. Livre une version jouable, les sources éditables, les preuves et la publication après validation.

## 1. La décision artistique

**Je veux foncer à travers un couloir volcanique vivant, psychédélique, qui joue les guitares autour de moi.** Il s’effondre, tourne, se replie, se déchire, se retourne et se réassemble en rythme. Les transformations passent réellement devant, derrière, au-dessus et sous le joueur.

Conserve le scénario de The Last Phoenix. Une voix m’appelle. Je découvre que ce que je prenais pour une montagne est une créature prisonnière. Elle me transmet sa flamme. J’ouvre mes propres ailes, nous nous libérons et, à la fin, mon ombre prend la place de la sienne.

Le volcan et le Phénix partagent la même anatomie. Une nervure dorée reconnaissable traverse les strates de la grotte, les rémiges de la mère, le cœur et mes propres ailes. Un mouvement d’épaule peut soulever une paroi entière. Un coup de tête peut faire éclater la voûte.

Vise environ **65 % de conduits transformables, 20 % de salles monumentales et 15 % d’ouvertures sur le paysage**. Ce sont des repères de composition, à ajuster aux phrases. Réserve le grand ciel durable aux dernières secondes après 189,130 s.

Résous les deux défauts simultanément. Je veux un couloir qui m’enveloppe et une aventure qui change constamment de géographie. Alterne virages, puits, torsions, détours sous une aile, descentes, passages sous pression, ouvertures et remontées. Évite le retour à l’ancienne route rectiligne bordée d’arches identiques.

## 2. Périmètre intouchable

- Aucune modification du master, des partitions, des arrangements, des gestes, des timings, des trajectoires, des durées, des contrôles, du jugement, du scoring, des records, des fantômes ou de la calibration. Aucun geste nouveau.
- Préserve toutes les difficultés et variantes existantes, Voyage, Duo, Quad, Flow Solo, main gauche et droite, Original et Evolution. N’altère aucun autre morceau ou mode.
- Avant et après, compare les SHA-256 du master, des partitions et des sources musicales. Compare aussi les gestes après arrangement pour les variantes produites en mémoire. Garde les clés et versions des records. Ne lance aucune régénération de chorégraphie.
- Rendu WebGL temps réel sur téléphone. Préserve Éclat, horizon stable, caméra fixe, mouvement réduit, qualité légère et atténuation locale derrière les notes. Ne déforme jamais les gestes ou le plan tactile. Aucun film en fond, aucune séquence de captures utilisée en remplacement de la 3D.
- Lis les données musicales en lecture seule. La scène suit le temps absolu du master déjà recalé. Préserve l’intégration des événements Evolution, notamment Breach. Une réussite renforce localement la réponse. Une erreur laisse l’histoire avancer à l’heure prévue.

## 3. Audit de départ et éléments à remplacer

Examine `myboy-world.js`, `flight119.js`, `myth119.js`, `phoenix119.js`, `strata119.js`, `horizon119.js`, `score100.js`, `tracks/myboy/sync.json`, `art/phoenix.md`, `docs/myboy/phoenix/README.md` et leurs dépendances. Les constats suivants portent sur la V121. Vérifie-les sur la branche courante.

| Problème observé | Travail demandé |
|---|---|
| Les vallées ouvertes et le ciel occupent trop longtemps le champ. Les pics et les jets latéraux reviennent en rangées. | Remplace les tronçons répétitifs par des volumes habitables dessinés à la main. Garde les sommets lointains comme repères visibles par les brèches. |
| Le passage autour de 132 s enveloppe enfin la caméra. | Utilise-le comme référence de profondeur pour le niveau. Invente des silhouettes et des transformations différentes pour chaque acte. |
| Le Phénix reste souvent de face, ailes étalées, entre ses chaînes. | Garde son identité. Reprends ses poses, ses appuis, sa résistance aux entraves, son poids et sa façon de s’adresser à nous. |
| Les battements et le vent utilisent notamment des phases fixes de 0,82 et 0,87 cycle/s. Le regard et la respiration comportent des oscillations périodiques. | Remplace les cycles dominants par une conduite de gestes liés aux phrases réelles. Garde une inertie secondaire discrète lorsque la matière doit encore se stabiliser. |
| Les ailes du joueur sont parentes de la caméra et restent cadrées dans les coins. | Crée une véritable posture de vol avec thorax de référence, attaches, plongées, repli et battements asymétriques. |
| Les chaînes sont affichées sur des fenêtres de temps distinctes et la prison change de site. | Assure une continuité spatiale compréhensible. Montre comment les entraves se prolongent, passent derrière les parois ou réapparaissent dans le miroir. La rupture définitive se produit à 162,140 s. |
| La vague d’éruptions à 183,750 s commence hors champ. Dans la référence, la caméra est vers Z = −553 et le premier sommet activé vers Z = −546, déjà dépassé. | Recalcule les emplacements et l’anticipation à partir de la trajectoire finale. Le premier impact doit être visible à l’accent. Vérifie le cadrage projeté et les occultations, puis confirme par la vidéo. |

Débranche les anciens tronçons remplacés, leurs mises à jour et leurs chargements inutiles. N’empile pas deux environnements. Garde les sources historiques, les licences et tout asset encore utilisé ailleurs. Aucune chanteuse humaine, aucun retour des anciens modèles.

## 4. Travail Blender obligatoire

Réutilise `art/phoenix.blend`, `art/strata119.blend`, `art/basin119.blend` et leurs scripts de fabrication. Inspecte d’abord les sources et les modifications locales. Travaille sur des copies versionnées si la génération risque d’écraser des retouches. Conserve les nouvelles scènes, matériaux, armatures, pivots, actions, scripts d’export, LOD et commandes de reconstruction.

### Le corps de la mère

La référence documente 94 os et 17 actions. La priorité est la qualité du mouvement visible. Vérifie comment les pistes sont exportées et combinées. Dans la référence, chaque sommet reçoit l’influence d’un seul os. Pour le cou, les attaches et les grandes plumes qui doivent plier, adapte le format et le chargeur si nécessaire, ou prépare des chaînes articulées et des déformations précalculées adaptées au mobile. Contrôle le résultat exporté de très près.

- **Riff lourd.** Le thorax prend de l’élan, le cou se contracte, le crâne plonge, le bec marque l’accent, puis la crête fouette l’air. Les épaules, les rémiges et les chaînes encaissent avec des retards différents. Termine par un retour amorti. Crée des variantes frontales, latérales et asymétriques.
- **Riff rapide.** Prépare dans Blender un headbang circulaire. Le bec décrit une ellipse, les cervicales se décalent successivement, la crête et les plumes prolongent l’arc. Préserve une anatomie crédible. N’effectue pas une rotation complète du crâne sur son axe. Réserve ce geste à une phrase qui le justifie.
- **Chant et regard.** Articule le bec et la gorge sur la voix réelle indépendamment des gestes de tête. Fais regarder le joueur, une entrave qui cède ou une ouverture, avec des pauses volontaires. Dans le passage intime, la respiration et les paupières doivent suffire à exprimer la transmission.
- **Vol.** Anime prise d’air, poussée vers le bas, flexion du poignet, retard des extrémités, retour replié, plané, virage, vrille et plongée. Fais correspondre l’accélération du corps à la poussée. La trajectoire et les poses doivent fonctionner ensemble.
- **Matière.** Les plumes se hérissent en groupes, les tiges se courbent, les pointes suivent avec inertie et les couches glissent les unes sur les autres. Prépare le détachement et la réintégration de certaines plumes. Évite les plaques de carton et les intersections avec le corps.

### Les ailes du joueur

Anime les deux chaînes épaule, coude, poignet et rémiges. Donne-leur un repère de corps cohérent avec la trajectoire du joueur, indépendant des petites corrections de cadrage. Elles se replient pour franchir un étranglement, passent au-dessus de nous, frôlent une paroi, en arrachent quelques éclats lors d’un contact préparé et sortent naturellement du champ pendant une plongée. Elles peuvent revenir à des hauteurs différentes. Protège le centre de lecture dans les deux orientations.

### Les cinq grands ensembles à modéliser et animer

1. **Voûte de plumes.** Deux ailes monumentales forment les murs et le plafond. Chaque rangée possède de vraies charnières ou des déformations. Une onde passe de la base aux pointes, l’ouverture laisse voir un second volume derrière.
2. **Broyeur volcanique.** Couronnes décentrées de crocs d’obsidienne, contre-rotations, extension et retrait des dents, ouverture réelle sur la trajectoire. Les éléments doivent avoir une épaisseur et un revers visibles.
3. **Vague de destruction.** Préfracture des pans de sol, murs et plafond. Anime la fracture de proche en proche depuis l’horizon, le passage autour du joueur et la reconstruction des mêmes pièces dans une autre configuration. Rends les trajectoires déterministes.
4. **Kaléidoscope de magma.** Miroirs minéraux à plusieurs profondeurs, triangles volumétriques articulés, nervures de lave, groupes de symétries qui se forment et se brisent sur des axes distincts. Limite les reflets coûteux par des doubles géométriques contrôlés.
5. **Galerie repliée.** Un même couloir devient visible au-dessus, puis à gauche et à droite. Les quatre directions tournent et se rejoignent dans une ouverture commune. Prévois des raccords géométriques crédibles avant, pendant et après la fusion.

Crée au moins deux scènes d’ensemble Blender avec la trajectoire et le champ de vision du jeu. L’une pour la mère enchaînée et les ailes qui forment la voûte, l’autre pour la sortie de caldeira et les premiers plans de la poursuite. Les transformations structurantes doivent être lisibles avec les émissions, la brume et les particules coupées. Le moteur peut orchestrer et interpoler les clips, propager les impulsions et calculer les effets secondaires légers.

## 5. Conduite des sept actes

Durée décodée de référence **202,560 s**, tempo nominal **178 BPM**. Vérifie les 37 repères et les instruments dans les données courantes. Les commentaires historiques liés aux chanteuses ne décrivent plus la mise en scène attendue. Conserve les temps des quatre grandes reprises. L’anticipation précède l’attaque, l’impact se lit sur l’attaque et les conséquences continuent après elle.

### I — La gorge du volcan · 0 à 32,710 s

Dès la première image, le joueur entre dans une gorge étroite de basalte laqué. Le sol, la paroi gauche et le plafond défilent à des vitesses apparentes différentes. La trajectoire contourne un pilier. À 3,250 s, les bords de certaines strates se soulèvent comme des plumes. Les premières guitares réveillent des nervures d’or sous la roche.

Vers 10,080–10,650 s, ouvre un œil doré enchâssé dans la paroi, avec une vraie paupière soulevant la roche. Son regard suit notre dépassement. Aux réponses vers 15,950 et 21,350 s, les rangées de rémiges se soulèvent alternativement au-dessus et sous nous. Fais comprendre que les parois appartiennent à une créature sans révéler sa forme complète.

À 27,500 s, les cendres remontent, le passage se comprime et la voûte se met en tension. On aperçoit le vide entre les plaques du plancher.

### II — Le broyeur et la chute · 32,710 à 65,080 s

**32,710 s — Le conduit se fracture sur tout son pourtour.** La première plaque cède exactement sur le riff. Les autres s’arrachent en cascade, tournent autour du joueur et se réassemblent en cheminée verticale. On tombe entre les masses. Les chocs de 33,600 et 34,100 s se répondent sur deux faces opposées.

La cheminée débouche dans le broyeur. Les couronnes de crocs se décalent, s’imbriquent et ouvrent un vrai dégagement. La proximité des pointes, les dessous des lames et la parallaxe donnent la sensation de danger. Vers 42,700 s, un rideau de lave se fend, laissant voir brièvement une vallée gigantesque.

Vers 54,300 s, une ombre traverse les parois avant le passage d’une aile au-dessus de nous. Utilise cette aile comme transition. Ses plumes envahissent progressivement la vallée et referment une galerie courbe vers la prison. Évite vingt secondes de survol sans élément proche.

### III — La prison vivante · 65,080 à 97,470 s

Découvre d’abord un maillon à portée de main, puis suis la chaîne jusqu’à l’épaule. À 71,300 s, la mère s’arc-boute. La tension progresse jusqu’aux attaches. Montre la résistance des pics et le poids des maillons.

**75,850 s — Le Phénix frappe le riff et bâtit le tunnel avec ses ailes.** Prépare l’ouverture en amont. L’impact de tête, la secousse des chaînes et le premier déplacement massif des plumes doivent être perceptibles dès l’accent. La grande ouverture peut se poursuivre après. Les ancrages résistent encore.

Passe sous une aile, au ras de sa face interne, puis entre les deux voûtes qui jouent la guitare. Sur les phrases suivantes, varie coups latéraux, contractions et headbang circulaire. À chaque geste majeur, une onde passe dans les plumes du plafond et atteint le sol. Vers 86,670 s, les oiseaux de braise apparaissent aux réponses vocales. Ils conduisent le joueur vers un passage de plus en plus calme.

Évite que les chaînes s’évanouissent à vue vers 89 s. Fais passer le joueur derrière un support, montre le prolongement de la chaîne dans la roche ou laisse la perspective assurer la sortie.

### IV — La faille psychédélique · 97,470 à 140,430 s

À 97,470 s, découvre le lac noir dans une chambre circulaire. La mère s’apaise, son reflet tourne la tête indépendamment. Les plaques du miroir frémissent à 101,350 s. À 105,370 s, les reflets commencent à sortir de la surface. Suspends le mouvement juste avant la fracture.

**108,210 s — On passe à travers le miroir.** Les plaques se retournent et dévoilent leurs revers. Un second couloir surgit au plafond. Puis les deux murs latéraux s’ouvrent sur deux autres trajectoires. Les quatre galeries tournent sur des axes décalés. Leurs fragments s’écartent, traversent la profondeur et s’assemblent autour d’une seule issue.

À 119,040 s, la plume guide suit le contour du solo. Chaque changement important de hauteur tire une rangée de lames à sa suite. Les attaques fines se propagent le long de leurs arêtes. Les parois se nouent et se dénouent autour de la caméra en dessinant une double hélice.

À 129,820 s, le kaléidoscope accélère. Les motifs cessent d’être symétriques, explosent par secteurs puis convergent. Conserve la force visuelle de la traversée autour de 132 s. À 137,400 s, les couches du vortex découvrent un cœur de magma dont on voit battre les volumes internes. Ralentis jusqu’à l’immobilité à 140,430 s.

### V — La transmission · 140,430 à 162,140 s

Protège cette respiration. La chambre est sombre, les volumes restent lisibles. Derrière le cœur ouvert, la mère s’approche, suit le joueur du regard puis baisse le bec. Fais sentir un changement de poids et de respiration. Une série de poses expressives remplace le balancement automatique.

À 145,450 s, une flamme blanche se détache du front. Elle suit une trajectoire en profondeur jusqu’au joueur. À 151,350 s, découvre nos propres ailes par le déploiement des articulations et le passage de la lumière le long des plumes. À 156,630 s, les deux paires d’ailes se contractent. Le conduit se resserre autour des chaînes tendues. Laisse un bref instant de silence visuel.

### VI — La fuite dans le volcan · 162,140 à 189,130 s

**162,140 s — Les chaînes cassent et les deux oiseaux s’élancent.** Montre la rupture au point de tension, les deux extrémités qui reculent, les ancrages qui s’arrachent et les ailes qui poussent l’air. Une vague de destruction remonte le conduit. Le joueur traverse une succession de volumes en pleine métamorphose.

- **162,140–170 s.** Remontée dans la cheminée. La couronne de la caldeira se décompose. Les fragments créent un passage en spirale et défilent à quelques mètres. Une ouverture brève révèle l’altitude gagnée.
- **170–177 s.** Poursuite de la mère entre des montagnes qui s’effondrent. Sa plongée et sa vrille servent à franchir des obstacles clairement visibles. Nos ailes se replient, glissent sous un arc et se redéploient. Vers 172,970 s, donne à la mère un vrai geste de réponse vocale et un instant de profil.
- **177–183,750 s.** Des arches de lave se forment devant nous. À 180,900 s, la nuée dessine la silhouette d’un Phénix sur un fond suffisamment contrasté. Le joueur passe sous son poitrail. La nuée s’ouvre en libérant le champ sur les crêtes.
- **183,750–189,130 s.** La première crête, déjà visible et en tension, éclate sur le riff. Les suivantes s’allument en profondeur et sur les côtés. Contrôle les instants 183,500, 183,750, 184,100, 185,000, 186,500 et 188,000 s dans le vrai moteur. Ne laisse pas l’impact hors champ. Vers 185,950 s, les dernières parois s’écartent et laissent entrevoir l’aube.

### VII — Les cendres · 189,130 à 202,560 s

Le ciel s’ouvre enfin durablement. Deux ombres distinctes glissent sur les nuages. À 194,400 s, la mère se retourne une dernière fois vers nous puis se désagrège par couches, depuis les extrémités jusqu’au visage. Laisse les plumes poursuivre leur trajectoire. À 198,030 s, une dernière plume marquée de la nervure d’or passe entre nos ailes. Seule notre ombre demeure, devenue immense. Tiens la composition jusqu’au fondu normal du jeu.

## 6. Synchronisation et confort

Prépare une conduite visuelle distincte des partitions jouables avec, pour chaque geste majeur, la source instrumentale, l’anticipation, l’instant du contact, la conséquence sur le décor, le retour et le cadrage attendu. Utilise les données déjà disponibles dans `score100.js` et leurs équivalents actuels.

| Source | Réponse principale |
|---|---|
| Guitares, accents précédents et suivants, force | Thorax, cou, bec, plumes et traction des chaînes. Réserver les grands gestes aux accents structurants. |
| Solo, contour et hauteur | Déplacement de la plume guide, courbure des galeries et ouverture des lames. |
| Kick et basse | Choc local, battement du cœur, compression profonde et détente du conduit. |
| Caisse claire, percussions et aigus | Fractures localisées, retour de crocs, vibrations fines et projections brèves. |
| Voix principale et chœurs | Regard, chant physique, gorge, réponses des plumes et envol des oiseaux. |
| Synthés, nappes et silences | Réorganisation des volumes, glissements, suspension et préparation des transitions. |

Les rotations spectaculaires appartiennent d’abord aux objets et aux parois. Évite les tonneaux de caméra, les flashs plein écran, les à-coups, les motifs qui ressemblent aux Tap ou aux Flow et la brume orange uniforme. Préserve l’obsidienne presque noire, l’or et les accents de lave, avec des ombres violettes et une lumière froide rare dans le miroir.

Maintiens un passage central dégagé. Les pièces peuvent frôler le joueur sans traverser la caméra ni disparaître artificiellement. En mouvement réduit, diminue fortement l’amplitude des torsions et montre les transformations par le déplacement des pièces, les changements de silhouette et les ouvertures. Même en qualité légère, conserve les transformations, le regard, les attaques et les contacts principaux.

## 7. Ordre de réalisation et critères de refus

1. Capture l’état initial avec le commit de référence. Dessine la trajectoire, les sections du couloir et une chronologie des volumes ouverts ou fermés. Vérifie les silhouettes depuis la caméra réelle avant de détailler les modèles.
2. Construis trois prototypes dans le jeu autour de **70–88 s**, **104–138 s** et **156–189 s**. Regarde chacun à vitesse normale avec le master et les notes. Examine aussi les transitions au ralenti, puis avec les effets lumineux coupés. Corrige les défauts avant d’étendre le travail.
3. Termine les sept actes, leurs raccords et leurs variantes mobiles. Aucun arrêt au storyboard, aux trois prototypes ou à une démo séparée. Teste le parcours complet.
4. Si Blender ou un autre outil manque, cherche une installation compatible. Si une étape reste bloquée, précise ce qui n’a pas pu être produit. Ne présente pas un modèle provisoire ou une vidéo hors ligne comme une intégration aboutie.

Reprends la scène si le Phénix paraît encore glisser avec le corps figé, si la tête bouge sans entraîner le cou ni la crête, si les ailes restent accrochées à l’écran, si les chaînes se détachent sans cause, si les quatre reprises produisent le même effet, si un passage majeur repose sur une rotation de caméra ou si le paysage cesse d’offrir une action proche pendant la poursuite.

## 8. Vérifications et livraison

- Lance les tests de référence puis `npm test`. Adapte les outils de contrôle de `docs/myboy/phoenix/README.md` à la version actuelle. Ajoute des tests des articulations, des contacts, des dégagements de caméra, de la visibilité des impacts, de la continuité et du retour à une pose après seek. Vérifie le chargement à froid, la reprise après pause, le changement de caméra et les sauts dans l’Atelier.
- Contrôle le vrai jeu avec les notes en portrait et paysage, les passages denses, Original et Evolution, toutes les variantes disponibles, les profils d’effets et les options de mouvement. Vérifie l’absence de régression sur les autres morceaux et compare les empreintes protégées.
- Vise 60 FPS. Précharge les sections, mutualise les matériaux, prépare les variantes Blender allégées, limite les transparences et les allocations, libère les ressources inutilisées. Mesure les temps de frame, p95, p99, principaux ralentissements, triangles, appels et mémoire mesurable dans une vraie partie. Compare à la référence à conditions identiques. Distingue clairement smartphone physique, émulation, navigateur de bureau et rendu image par image.
- Fournis une traversée intégrale avec les notes et le master existant, quatre extraits avant/pendant/après les reprises, un comparatif avant/après des trois prototypes, un extrait sans effets lumineux et sept captures représentatives. Montre aussi les ailes du joueur et les gestes de tête au ralenti. Précise la méthode de capture et les limites des tests.
- Livre les chemins des sources Blender, des exports et de la conduite musicale, les commandes de fabrication, les résultats des contrôles et les limites restantes. Une fois la refonte validée, actualise la version et le cache PWA selon la procédure du dépôt, vérifie les manifestes, publie sur GitHub Pages et contrôle le déploiement. Donne le lien testable et le commit livré.

**Critère final.** Sur vingt secondes de guitare, je dois pouvoir couper les lumières décoratives et reconnaître le riff dans le mouvement du Phénix et dans la matière qui m’entoure. Quand ses ailes s’ouvrent, le monde entier doit changer de forme.
