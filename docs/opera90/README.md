# RIFT V90 · Attraction 2 — Le Théâtre du regard

[Jouer](https://madec01.github.io/Way/#attraction2) · [Voyage](https://madec01.github.io/Way/#attraction2-voyage) · [Salle de projection](https://madec01.github.io/Way/docs/opera90/)

## Preuves visuelles

- [Traversée de 166,25 s](attraction2.mp4) · [Rideau 48–64](drop48.mp4) · [Retournement 96–112](drop96.mp4) · [Galerie dans l’iris 140–fin](drop140.mp4) · [Durées FFprobe](durations.txt).
- [V89 à gauche et V90 à droite](comparison.jpg) à 4,4 / 40,89 / 56,076 / 58,602 / 58,77 / 58,829 / 101 / 105 / 120 / 147,968 / 148,884 / 164 s. [Sans puis avec l’Œil](absence.jpg) à 4,4 / 40,89 / 56,076 / 105 / 148,884 / 166 s.
- [Paysage](sequence.jpg) à 1 / 40,89 / 41,81 / 42,72 / 43,64 / 56,076 / 58,602 / 58,77 / 58,829 / 94 / 101 / 103,864 / 105 / 108,452 / 120 / 147,968 / 148,884 / 152 / 164 / 166 s. [Portrait RIFT allégé](portrait.jpg) à 1 / 41,81 / 56,076 / 58,602 / 58,77 / 94 / 101 / 105 / 120 / 147,968 / 148,884 / 164 s.
- [Volumes sans couleur](volumes.mp4), trois fenêtres de 21 s à partir de 40, 96 et 143 s. [Étude des doigts](hands.jpg) en lumière de contrôle. Vues du moteur sans les notes à [40,89](detail0.jpg), [56,076](detail1.jpg), [58,77](detail2.jpg), [103,38175](detail3.jpg), [148,884](detail4.jpg) et [166,24 s](detail5.jpg). [Miniature agrandie](miniature.jpg).

Les films sont des rendus hors temps réel de tunnel.js avec la session Normal Quad, les maintiens simulés et un HUD simplifié. La traversée et les clips utilisent le master existant réencodé en AAC pour le MP4, à vitesse normale, 8 images/s. Le diagnostic muet utilise 6 images/s. Les planches aux instants exacts complètent ces cadences trop basses pour isoler les contacts à la milliseconde. L’inspection a porté sur des images successives, des positions précises et les passages dans Chromium. Il n’y a pas eu de validation à l’oreille sur casque physique.

## Mise en scène et reprises

| Acte | Construction et contrôle |
|---|---|
| I | Le globe V89 occupe une niche solidaire, indépendante du ballet. Les rails s’ouvrent après 4,39 s. Premier souffle à 14,95928 s, traction au plafond à 20,46838 s. Le test des coins inclut le rayon de départ de 3,85 unités. |
| II | Les quatre attaques de 40,88977 à 43,64432 s progressent de 11 à 6,15 unités. Le premier essai répétait un doigt. Les variantes apportent un deuxième doigt, un marteau et une main repliée. Le soufflet et le bouton du rideau ont été recalés. |
| III | L’expression de 56,076 s se superpose aux contractions détectées sans modifier leurs sources. Les deux maxima de 58,602 et 58,82946 s encadrent la réouverture de 58,77 s. Les touches, la passerelle et les escaliers alternent. Les machinistes préparent les panneaux pendant le double Flow puis sept mains libèrent sept attaches. |
| IV | La dalle s’ouvre à 103,864 s. Les travées d’escaliers masquaient le basculement des touches. Elles alternent désormais avec elles. Trois relais à 104,776 / 107,532 / 108,452 s révèlent les revers. Le canal du poignet reprend la transformation du montant. Le profil réduit utilise des modules dédiés pour conserver la prise. |
| V | Les quatre moulures s’écartent à 147,968 s. Les deux iris partagent leur contraction à 148,884 s. La première passe formait des bandes orange trop larges. Les couleurs suivent maintenant la même fonction de stries que le globe. Les plans de même pose sont instanciés ensemble. Le dernier maintien est écrit de 164,282 à 165,1192 s. Les paupières se ferment et se rouvrent avant la fin. |

La miniature a d’abord été un motif simplifié. Le rendu définitif projette le vrai premier décor à 4,44 s sur la pupille. Une texture carrée de 176 px au plus est créée une fois par montage, sans passe récursive continue. La copie RGBA incorrecte sur la cible sans alpha affichait un disque noir. La copie RGB a été vérifiée sur le rendu final. La vue de contrôle sans Œil conserve l’architecture.

## Sources et synchronisation

[Conduite](../../theatre90.js) · [Repères et projections](stations.json) · [Moteur](../../cosmos.js) · [Mains](hands.md) · [Loges](loges.md) · [Drapés et iris](drape.md)

Les coordonnées de projection sont celles des points de contact nominaux, horizon stable, hors roulis. Le fichier distingue l’entrée, la préparation, le contact, le rangement, le passage de la station puis sa sortie théorique à −3. Une main peut être rentrée avant que sa loge ne passe. Les rails d’ouverture, le poignet chargé et les trois pinces finales ont leurs propres repères mobiles. Les mesures de pulpes et de supports portent sur les surfaces désignées, pas sur toutes les collisions possibles entre tous les triangles.

La distance dépend uniquement des secondes du master. Le calendrier distingue les trois drops des 231 kicks, conserve le seul repère intermédiaire à 84,07783 s et utilise les onze accents isolés une seule fois. La basse déplace les soufflets et trois plans décalés de 72 ms. Les 1 767 événements de synthé ont 23 hauteurs sur deux claviers. Un premier regroupement par octave confondait deux voix de l’accord de 97,08019 s. Les 144 accents secondaires commandent des impacts locaux. Les hauteurs détectées et la piste résiduelle ne démontrent pas le timbre exact des instruments.

## Contrôles et limites

- Référence V89 fa104a16d02975653b37f2c031b52fd07ec45c4e. [Avant](before.txt) · [Après](after.txt) · [Différences](delta.txt). Les 1 598 chemins initiaux sont conservés. Six fichiers existants changent. Le dossier de preuves est exclu du calcul. Master SHA-256 534f0413bb523e3d3b63fc6d070c16793d99698a545afee877d75c81dbf5b75c.
- [Gestes chargés V89](gestures89.json) et [V90](gestures90.json) identiques octet par octet. 270 cas Chromium, dont 90 pour Attraction 2. Duo et Solo donnent respectivement Accessible 140/135, Normal 265/243, Expert 343/309, RIFT 476/426 et Voyage 201/151. Les gestes, les répliques, les scores et les témoins locaux sont contrôlés, y compris Boss 1 et Final Battle Drop.
- [1 135 tests](finaltest.log) et [64 tests ciblés](targeted.log) réussis. [Déplacements dans l’Atelier](seek.json) avec retour à 58,602 s et inventaire WebGL sur trois cycles incluant Boss 1, Final Battle Drop et Zen. [Migration locale, erreur simulée et reprise hors ligne](update.log).
- [Profils](profiles.jsonl). Chaque ligne contient les mesures avec et sans mouvement réduit. Chaque relevé donne réduction, qualité, caméra, éclat, temps, dessins instanciés, code d’erreur WebGL et somme des octets. Vérifications en 320 × 568, modes léger fixe, léger stable et adaptatif doux, éclat 20/85/100. Les séquences larges utilisent 568 × 320.
- [Performances](perf.md). Les mesures des deux lectures en direct comprennent la charge variable des autres processus sur quatre cœurs. Le rendu logiciel Chromium ne tient pas 60 images/s. Les tests à 30, 60 et 120 Hz portent sur les états calculés et la reproductibilité, pas sur le débit réel. Aucun téléphone Android physique n’était disponible.

## Reproduction

Depuis la racine, Blender 4.3.2, Node, Chromium avec Playwright, Mesa, ImageMagick, Python et FFmpeg.

```sh
for rig in hands90 loges90 drape90 socket90; do
  blender -b -t 1 --python-exit-code 1 -P offline/$rig-blender.py -- "$PWD"
done
npm test
node --test *90.test.js iris89.test.js globe89.test.js cosmos*.test.js
git worktree add --detach ../ref89 fa104a16
CPU_ONLY=1 node docs/cosmos83/perf/actual.cjs ../ref89 ../gestures89.json
CPU_ONLY=1 node docs/cosmos83/perf/actual.cjs . ../gestures90.json
cmp ../gestures89.json ../gestures90.json
node docs/opera90/run/stations.mjs
node docs/opera90/run/manifest.py
node docs/opera90/run/profiles.cjs
node docs/opera90/run/seek.cjs
node docs/opera90/run/update.cjs
```

Servir la référence sur localhost:4789 et le dépôt sur localhost:4790. Copier run dans un répertoire vide extérieur au dépôt. Depuis celui-ci, exécuter les commandes suivantes.

```sh
bash render 89 attraction2 base wide 1 1,4.4,15,27,40.89,41.81,42.72,43.64,52,56.076,58.602,58.77,58.829,65,78,94,97.08,101,103.864,105,108.452,120,136,147.968,148.884,152,164,166
bash round
bash render 90 attraction2 wall mirror 1 165.22,166.24,148.884
cp 90attraction2wallmirror1.jpg 90attraction2wallwide5.jpg
convert 90attraction2wallmirror1.jpg -crop 350x270+625+238 +repage -resize 180% miniature.jpg
bash render 90 attraction2 movie wide 8
bash render 90 attraction2 clay wide 6
export LP_NUM_THREADS=1 EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 TRACK=attraction2
PARALLEL=1 node real.cjs 89 wide light
PARALLEL=1 node real.cjs 90 wide light
```

Depuis la racine, passer le dossier de captures à `python docs/opera90/run/proof.py` et à `bash docs/opera90/run/films.sh`. Le script de capture réutilise les images déjà présentes. Pour refaire un rendu, choisir un dossier neuf.
