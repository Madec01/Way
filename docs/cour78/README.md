# La Cour solaire · Carnet de réalisation

[Jeu](https://madec01.github.io/Way/#finalbattle) · [Comparateur interactif](https://madec01.github.io/Way/docs/cour78/) · [Les seuils](seuils.mp4) · [Final intégral à partir de 214 s](titan.mp4) · [Mesures](mesures.md) · [Suivi](suivi.md)

## Mise en scène

Le maître du temps est le MP3 de Final Battle Drop, 247,760 s décodées. Les commandes et les transports restent ceux du jeu. V76 désigne le commit 6c4f0d9. Le départ des travaux est la V77, 59c75c4. La V77 a entre-temps extrait l’exporteur et le lecteur de poses partagés avec Boss 1.

| Temps du master | Signal et mouvement | Retenue et sortie |
|---|---|---|
| 0 – 63,658 | **Sanctuaire endormi**. Des dalles gravées sous des arcs bas. Réveil de 4 à 14,234 s. Les premiers filets d’or découpent les caissons. Les masques érodés ou taillés dans un bloc émergent à l’entrée des voix. | 0 à 8 puis 42 à 50 s sans figure. Les grandes épaules et les oiseaux restent réservés aux salles suivantes. La première clé de voûte se soulève. |
| 63,658 – 104,904 | **Nef des voix**. Les arcs prennent naissance sur les épaules des porteurs. Le chant à gauche et le chœur à droite actionnent les yeux et les mâchoires. Les cordes ouvrent les lancettes. Les pétales de la rosace s’ouvrent de 69 à 82 s, stationnent, puis se referment de 91 à 94 s. Coupole en fin de nef. | Retrait des figures de 94 à 97 s. Sortie de la nef sur le vide. |
| 104,904 – 134,660 | **Procession**. Piles dans l’abîme, culées inclinées, escaliers et corps sculptés au-delà de la passerelle. Les ibis passent entre les ouvrages de 113,151 à 118,355 et de 120,771 à 126,510 s. | L’or décroît à partir de 130 s, la voûte se dégage. |
| 134,660 – 183,658 | **Éclipse**. Silence jusqu’à 136,260 s. Aucune porte à cette coupure. L’escalier, les panneaux vitrés et les voussoirs se séparent. Retour du même mécanisme astral. Les vols de 146,200 à 150,500 et de 162,474 à 168,183 s passent sous le disque. | Aucun visage de 137 à 175 s. Les pièces réintègrent leurs pivots de 178 à 183,658 s. La cour paraît derrière la porte. |
| 183,658 – 247,760 | **Cour solaire**. Gradins en croissant, piliers périphériques et plateformes à ciel ouvert. La porte à 194,248 s libère l’axe du troisième vol de la seconde moitié, jusqu’à 200,300 s. | Respiration sans visage de 202 à 211 s. Les parois cèdent la place au temple. La dernière ouverture et le retour au calme sont détaillés ci-dessous. |

Les cinq drops Normal sont à 63,658, 104,904, 183,658, 194,248 et 223,808 s. Leurs positions sont lues dans les effets de la variante en cours. Les portes approchent fermées, prennent leur course sur les 420 dernières millisecondes et sont ouvertes au repère. Le déplacement des salles est calculé dans le repère longitudinal du moteur. La loi lente reste à 5,4 unités/s, la loi mobile reprend flight et les accélérations existantes. Seuls les axes des blocs, les retraits des volumes et les vues sur les contreforts créent l’impression de déviation.

## La dernière porte

| Plage en secondes | Action préparée dans Blender |
|---|---|
| 214 – 220,480 puis attente | Retrait de lumière et apparition partielle de l’armature orbitale avec deux lueurs. Le visage du titan reste absent. La clé de la porte reste une sculpture Atlas distincte. |
| 223,180 – 225,700 | Séparation des anneaux du fond. Le portrait et son trône entrent ensemble à 223,808 s, une seule fois. La rampe reveal est complète à 225,700 s. |
| 223,808 – 227,600 | Réveil du masque V76, ouverture des paupières, activation des rayons. Le dépliage des ornements se prolonge de 224 à 230 s. |
| 227,600 – 229,400 | Dégagement des épaules. |
| 229,400 – 235,900 | Course des bras et des récepteurs du portique, en réponse au dernier ibis. |
| 235,900 – 241 | Entrée des cordes, déploiement des sept rémiges de chaque aile avec retard progressif de la racine à la pointe. |
| 241 – 247,760 | Inclinaison finale des orbites, apaisement de la lumière. Le dernier geste se détache devant le métal sombre. |

Les courses interviennent dans des fenêtres de phrase. Le canal nommé brass du masque hérité est une ouverture chorégraphiée au dernier seuil, y compris lorsque les cuivres se taisent. Les enveloppes indépendantes restent lues à 25 Hz. Les voix et kicks viennent de choir.json. Les accents brefs propagent un front lumineux dans la pierre. La basse soulève la voûte par ses articulations tandis que les appuis restent fixes. Les cuivres orientent les aigrettes. Les phases cumulées gear et spin sont celles des percussions et du synthé, avec interpolation avant bouclage. Les bois et le contour mélodique modulent l’altitude des six vols. Le piano réveille les gravures et l’air module le ciel.

## Atelier de sculpture

[Scène Blender](../../art/sanctuary.blend) · [Atlas](../../art/atlas.blend) · [Injecteur de poses](../../sanctuary.js) · [Implantation et champ d’exposition](../../precinct.js) · [Matrices](../../tracks/finalbattle/sanctuary.json) · [Maillages](../../tracks/finalbattle/sanctuary.bin)

Depuis la racine, avec Blender 4.3.2, dans une copie propre, exécuter les commandes suivantes. La première reconstruit toute la scène. Modifier les sources avant de l’exécuter pour ne pas perdre de retouche manuelle.

```sh
blender -b -t 3 -P offline/sacred-blender.py -- "$PWD"
node --test sanctuary.test.js sacred-score.test.js sentinels.test.js
node --test precinct.test.js
npm test
```

Le constructeur recharge le vocabulaire géométrique de sentinels-blender.py. basilica-art.py conserve Atlas, les charnières des portes et leur clé. precinct-art.py dessine les espaces, faces-art.py décline les six familles, sun-art.py donne le visage et la couronne V76, titan-art.py apporte le trône et les anneaux. bird-art.py fournit les ibis. Dans Blender, isoler une collection, puis parcourir les images 1 à 49. Elles représentent les courses unitaires des articulations. Le jeu combine ces courses indépendamment, selon le temps musical.

rig-export.py échantillonne une image sur deux. Chaque pivot porte une matrice locale ou 25 poses. Le lecteur compose les matrices en ordre parent-enfant. Chaque sommet transporte une position en millièmes, une normale signée, la matière, le pivot et le grain. Le métal et la pierre partagent ces attributs compacts. Le shader reconstruit patine, reflets rasants et incandescence. Le bruit et le relief des matériaux de travail Blender ne sont pas interprétés comme des nœuds WebGL. Les variantes allégées réutilisent les mêmes hiérarchies. Les copies sont groupées par modèle et côté vocal avec un maximum de 14 par envoi.

La lecture des notes alimente un champ doux de 8 × 8 cellules sous la couche des gestes. Origines, destinations et points du ruban sont mémorisés à part, par objet et taille d’écran. Le champ est recomposé au temps du master et appliqué avant le halo du décor. Les couleurs, les zones et la projection des notes restent celles du mode Classique.

## Protocole visuel

Les images du comparateur emploient le lecteur de décor et le dessinateur de gestes du jeu, à 568 × 320 et 320 × 568, caméra douce et éclat 85. Les maintiens en cours reprennent la convention de contact idéal du moniteur Atelier. La simulation réutilise la partition Normal Duo réellement obtenue et la variante RIFT Quad pour les passages chargés. Les deux vidéos sont des rendus hors temps réel à 8 images/s. Le montage des seuils montre les quatre secondes centrées sur chacun des cinq premiers repères narratifs, y compris le silence de 134,660 s. Le final est continu. Ne pas utiliser la cadence des vidéos comme mesure de performance.

Les preuves figurent dans docs/cour78 et ne font pas partie du précache de l’application. Les rapports d’intégrité ne contiennent ni stems ni transcriptions privées.
