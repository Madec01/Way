# RIFT V92 · Attraction 2 — Le Théâtre halluciné

[Ouvrir le jeu](https://madec01.github.io/Way/#attraction2) · [Voir les sept films et les planches](https://madec01.github.io/Way/docs/reve92/) · [Mesures du moteur](mesures.md)

La reconstruction concerne le décor de la scène Attraction 2 en Classique. Elle part de la V91, commit 88130716f3b8ebb97c1b2931d94b18a8c7b05f3c. L’ancienne salle avait des travées de huit unités et une vitesse de fond de 2,14 unités/s, soit environ 3,74 s entre travées. Son axe horizontal restait centré de 89 à 111 s. Les poses de Final Battle Drop ont servi de comparaison pour les changements d’échelle. Le globe, sa niche, les loges, les rideaux et la mécanique des doigts viennent du Théâtre du regard. Les nouvelles pièces sont construites dans Blender 4.3.2.

## Ce qui change

1. **Le reflet en avance**. Les doigts sous la porte finissent d’ouvrir leur prise à 4,11 s. Ceux de la salle tiennent encore le cadre à 4,39 s. Les battants laqués descendent le long des parois. Le second balcon est géométrique. À 14,95928 s, les lames du plancher et du plafond resserrent le passage. La soliste remonte par le côté jusqu’à la corde à 20,46838 s. Trois voussoirs se défont puis la main replace le dernier. La seconde passe a rapproché la scène du dessous et agrandi la fente. [Avant](avant.jpg) · [Après](actes.jpg)
2. **La salle qui se dédouble**. La loge de côté donne sur un retour à angle droit. Une main à chevalière fendue rejoint le plafond. Les quatre frappes de 40,88977 à 43,64432 s agissent sur les pivots, l'escalier et les éventails des parois. La porte se resserre vers une pupille agrandie. Les gestes d’index, de levier et de marteau reprennent les variantes des mains V90.
3. **L’éclatement**. À 56,076 s les loges s’écartent et la profondeur de l’Œil passe à 34 unités. L’arche se sépare sur la double frappe de 58,602 et 58,82946 s. La première passe la faisait sortir du champ avant la rupture. La seconde a déplacé son trajet pour rendre le soleil lisible avant le vol. Les mêmes objets constituent le tablier, puis les touches se dressent en gradins et en voûte. Cordes et escaliers prennent le relais. Les sept verrous sortent sur les accents réels de 97,86262 à 103,38175 s. [Six vues](soleil.jpg) · [Clips et construction](soleil.md)
4. **La gravité se trompe de côté**. À 103,864 s le plancher bascule, suivi des portants, des marches et des cintres. Les revers de la roue et la main qui retourne la clé ont été retravaillés après inspection. Comparer 112, 120 et 132 s sur la [planche](roue.jpg). La suspension déplace le spectateur de 0,208 unité entre 119,3 et 120,6 s. Une seule main intervient à 120 s. L'ancienne main décorative de 120,97035 s est écartée pour ce plan. La porte est remontée à partir des deux demi-soleils. Une galerie en torsion ramène le foyer sous le joueur. [Construction et contrôles](roue.md)
5. **Le clignement de l’univers**. À 147,968 s quatre prises écartent les cadres. Un retard par secteur laisse cohabiter l’ivoire et les fibres. Les pupilles se contractent à 148,884 s. La seconde passe espace les faisceaux pour dégager les tribunes. La soliste pince le stroma sur l’accord à 150,03457 s puis sur les contacts suivants. La dernière tenue de 164,282 à 165,1192 s libère la porte miniature avant le clignement. Une seule vue de la première salle est rendue dans la pupille, sans récursion. [Métamorphose et tests](ruban.md)

## Choix de vitesse et contrôle visuel

Dans le [comparatif](comparatif.mp4) les gestes, le son et les nouveaux modèles sont communs. La version du haut conserve D de la V90 et ajoute le premier plan. Celle du bas franchit 106,23 unités entre 48 et 76 s, contre 65,92, soit 61 % de plus. J’ai retenu la seconde. Les montants latéraux ouvrent plus vite le champ après le rideau et la double frappe reste lisible. Le freinage avant le rideau aide à voir les mains tirer. La pointe à 5,35 unités/s n’est pas une vitesse permanente. La distance intègre analytiquement les segments de vitesse, sans intégrateur par image. Les stations, le regard et le placement de l’arche utilisent ce même temps absolu.

Les films sont des captures hors temps réel de Chromium et du moteur du jeu avec le master local. Le script appelle les fonctions du jeu, simule les contacts tenus et redessine un en-tête simplifié. La comparaison et le [premier drop](ouverture.mp4) sont à 30 i/s. La [roue sans coupe ni halos](gravite.mp4) est à 10 i/s de 96 à 135 s. L’[éclairage neutre](argile.mp4) couvre 110 à 130 s à 8 i/s sans notes. Les extraits [deux](roue.mp4) et [trois](iris.mp4) et la [traversée complète](traversee.mp4) sont à 8 i/s. La piste dure 166,2535 s. Seule la cadence d’échantillonnage des images varie. Les films ne font pas partie du cache de jeu. [Portrait et notes RIFT Quad](portrait.jpg) · [Silhouettes sans l’Œil](sans-oeil.jpg)

Les animations utilisent les 231 kicks conservés, les attaques de percussion distinctes, 23 hauteurs réelles de synthé et les enveloppes d’Attraction 2. Les données temporelles sont en secondes du master, les lumières échantillonnées à 20 Hz sont divisées par 255. Le regard et l’éclairage restent indépendants des points gagnés. Le mode fixe immobilise le décor et le mode réduit conserve une respiration de l’Œil sans déplacement de la salle.

## Contrôles et limites

- [Manifeste initial](before.txt), [final](after.txt) et [différence](delta.txt). SHA-256 du MP3 inchangé, `534f0413bb523e3d3b63fc6d070c16793d99698a545afee877d75c81dbf5b75c`. Seuls cosmos.js, theatre90.js, sw.js et release.js ont changé parmi les 2 031 fichiers suivis initialement. Le répertoire de preuves est exclu du calcul pour éviter une référence circulaire.
- [Gestes V91](gestures91.json) et [V92](gestures92.json) identiques octet par octet. Le banc de démarrage réel vérifie trois titres, cinq arrangements, six configurations de mains et trois amplitudes, y compris les clés de record. Il ne prouve pas le confort sur un écran physique.
- [Suite du dépôt](tests.log), [repositionnement et ressources](seek.log), [profils graphiques](profiles.log), [migration locale et panne simulée de V93](update.log). Les profils incluent l’éclat à 20 et 100, les deux orientations sont contrôlées dans des captures séparées. Les [temps d’image](mesures.md) proviennent de parties complètes, avec événements simulés et horloge réelle. Aucun Android physique disponible.
- [Positions](stations.json) et [224 lectures du tampon d’identification](contacts.json). Pour 56 instants, mesure du nombre de pixels visibles et des bornes de chaque ensemble main et mécanisme sur deux formats, au repère et 270 ms avant. Profondeur active, sans notes ni post-traitement. Ce comptage inclut les supports. Une main éloignée peut être occultée derrière la loge, puis émerger. À 105 s, après la bascule, les prises sont derrière les panneaux ou hors du champ. Ce n’est pas un geste demandé au joueur. Les tests de sommets et les vues avec notes complètent ces mesures. Ils ne garantissent pas l’absence de toute intersection de triangles à chaque instant ou de toute occultation d’un doigt par une note.
- Le master est joint aux films autorisés du jeu uniquement. Aucun stem ou MIDI privé n’est ajouté.

## Reproduction

Depuis la racine du dépôt, avec Blender 4.3.2, Node, Chromium et Playwright disponibles.

```sh
for piece in foyer roue ruban soleil; do
  blender -b -t 2 --python-exit-code 1 -P "offline/${piece}92-blender.py" -- "$PWD"
done
npm test
CPU_ONLY=1 node docs/cosmos83/perf/actual.cjs . /tmp/gestures92.json
cmp docs/reve92/gestures91.json /tmp/gestures92.json
node docs/reve92/run/stations.mjs
python docs/reve92/run/manifest.py
```

Le banc utilise des serveurs HTTP locaux sur les ports 4790, 4791 et 4792 pour les versions correspondantes, et les dossiers voisins ref90, ref91, way et a92. Copier le contenu de run dans a92 pour les rendus. La comparaison s’obtient avec `bash render 92 attraction2 slow wide 30` et la variante fast. Utiliser stable wide 10, clay wide 8 et movie wide 8 pour les autres rendus, puis exécuter films.sh avec proof et sans argument. Le script real.cjs utilise les variables TRACK=attraction2, LP_NUM_THREADS=1, LIBGL_ALWAYS_SOFTWARE=1, EGL_PLATFORM=surfaceless et PARALLEL=1, suivi du numéro de version et des arguments wide light. Les scripts contacts, profiles, seek et update se lancent depuis la racine du jeu dans docs/reve92/run.

## Bilan du rendu

Sur ce banc logiciel, le profil paysage passe de 5,06 à 3,96 i/s et le profil portrait allégé de 6,55 à 5,14 i/s. La scène est donc plus rapide à traverser et plus coûteuse à afficher. Le surcoût est particulièrement visible au deuxième drop, avec davantage de surfaces en mouvement. Les deux parties de chaque version atteignent la fin du master. L’objectif de 60 i/s n’est pas atteint sur le banc. La cadence sur téléphone reste à vérifier. Les 3,4 Mio supplémentaires de géométries et matrices sont inclus dans la mise à jour du cache. Les vidéos restent à la demande dans le dossier documentaire.
