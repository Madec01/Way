# Orphéon • V91

[Visionneuse](https://madec01.github.io/Way/docs/orpheon91/) · [Partie](https://madec01.github.io/Way/#boss1) · [Voyage](https://madec01.github.io/Way/#voyage)

Le joueur parcourt une voie développée de 1 350,93 unités. Les musiciens appartiennent aux ouvrages. Pour voir la différence, regarder le bord du tambour et la pile gauche entre 69,5 et 72,08 s. Après le coup, le dessus du bras échappe au cadre, puis on retrouve le second pupitre par l’ouverture entre les câbles.

[![Approche](captures/91boss1checkswide15.jpg)](viaduc-ab.mp4)
[![Contact](captures/91boss1checkswide18.jpg)](viaduc/dessous.jpg)
[![Relais](captures/91boss1checkswide20.jpg)](viaduc/contrepoids.jpg)

## Les films

- [66–77 s](viaduc-ab.mp4) et [118–135 s](pont-ab.mp4) montrent la V89 à gauche et la V91 à droite. Même master, une seule piste audio par film, Normal Quad, caméra douce, 568 × 320 par vue, 12 images/s.
- [Traversée entière](orpheon.mp4) en 1 180 images, 8 images/s et 147,453 s de son issu du MP3 fourni.
- [Avancée seule](frozen.mp4) avec les poses de 70,78 et 125,8 s, sur les mêmes segments que les deux comparatifs.
- [Articulations seules](fixed.mp4) avec les stations de 69,77 et 124,68 s, puis [relief neutre](clay.mp4) en mouvement, de 68 à 74 et de 124 à 130 s. Le ciel et les couleurs ne servent pas à juger les contacts.
- [Vraie partie locale](captures/localboss1play.jpg), [pause, reprise, retour et Atelier](local.log), [moniteur à 70 s](captures/localboss170.jpg).

Les films proviennent du rendu WebGL du jeu échantillonné hors temps réel. Entrées simulées au centre, maintien idéal, HUD simplifié, sans particules de réussite. La couche 2D d’ambiance est désactivée sur les films et dans deux des quatre séries de contrôle. Les billes utilisent la partition et le rendu du jeu. Les instants exacts entre les images sont documentés par les captures et mesures. Inspection de suites d’images et des géométries dans le moteur, sans écoute humaine ni essai tactile sur téléphone.

## Implantation et seconde passe

[Table des stations, attaques, projections, occultations et chronologie](placement.md) · [Contrôles du viaduc](viaduc.md) · [Pont et mécanismes du Maestro](pont.md)

1. Dans la tranchée, les soufflets et les onglets s’appuient sur des fourches. La transmission haute au repère 53 reprend le registre 1 de 4,4685 s. La prise de pression de la tour précède l’ouverture du pavillon de 16,9109 s. [Tranchée](captures/91boss1checkswide0.jpg) · [Tour](captures/91boss1checkswide1.jpg)
2. Sur la place, le [contact à 22,47 s](captures/91boss1checkswide3.jpg) et le [départ de la rotonde à 22,49 s](captures/91boss1checkswide4.jpg) restent distincts. La façade de clavier conserve les 25 liaisons et contrepoids, dont les [neuf leviers à 42,7653 s](captures/91boss1checkswide9.jpg). Les clés sont des index mécaniques. La superposition des deux départs de Flow rend le centre du marteau moins lisible en portrait.
3. Le viaduc sépare une [première chambre](captures/91boss1checkswide12.jpg), le lourd traversant et l’agile. La suspension a reculé de 678 à 647 pour dégager 68,17 s. La deuxième pile a avancé dans la vallée de 754 à 773 et la harpe est élargie à droite. La compression se transmet en aval avec 135 ms de retard mécanique sur la pile du lourd, 91 ms sur la première. La peau simplifiée présentait un décalage central de 0,17 unité. Sa surface est maintenant protégée à l’export. La réponse de 71,15 s est petite dans le lointain. À 58,94 s le feutre quitte le champ en portrait stabilisé.
4. [Salle des turbines](captures/91boss1checkswide32.jpg). À 109,1981 s les pavillons dominent et on ne peut pas encore lire le regard du Maestro. La portée du monument atteint 230 unités. Les ouvertures des deux cages et les gestes commandés par direct() révèlent progressivement le chef.
5. [Premier ordre](captures/91boss1checkswide37.jpg) · [Second ordre](captures/91boss1checkswide40.jpg) · [Toits](captures/91boss1checkswide48.jpg). Le buste est reculé à 1 193,504 et l’épaule prolongée pour conserver le passage sous le bras à 1 184. La visière a été rehaussée pour dépasser le bras à 125,86 s. Les volets ont reculé de quatre unités, avec une transmission de 180 ms à la rive opposée. Le visage sort du cadre avant que le bras ne passe au-dessus de la caméra. Le dernier volet reprend le synthé de 144,437 s.

## Rendu et contrôles

Le chemin actif passe par rift.js, tunnel.js, voyage.js et orchestraMesh dans metropolis.js. Le placement ancien de platforms89.js reste disponible aux tests historiques. Seule la conduite du chef est réutilisée. La scène utilise les matrices communes de rig.js, au plus 48 articulations, 144 vecteurs et 14 instances par soumission. Le rail est regroupé en un lot. Les autres pupitres ont leur propre pose. Les racines restent aux coordonnées de stations91.js. Chaque profondeur brute vaut S − D(t) avant mise à l’échelle. Correction de la dernière tranche infinie du fond qui produisait 11 stations non finies. Suppression du liseré et du multiplicateur spécifiques des pupitres. Le chef partage la brume de la ville.

[Profils WebGL](profiles.log) et [réduction des animations](reduce.log) donnent par dessin le test de profondeur, ses bits, l’écriture, la complétude du framebuffer et la présence d’une cible hors écran. Profondeur active sur 16 bits en haute qualité et 24 en compact sur la machine testée. Les modèles écrivent dans le même tampon. Le fondu d’entrée lointain conserve l’écriture de profondeur. Le réglage fixe reste à la pose initiale. Les chemins léger et mouvements réduits conservent leur rendu de secours sans ces maillages. [Retours arrière et trois cycles de changement de morceau](seek.log) couvrent Boss 1, Final Battle Drop, Zen et Attraction 2. Le retour à 70,94 s retrouve la même empreinte d’image.

[Performances](perf.md) · [Tests](full.log) · [Mise à jour, échec simulé et reprise hors ligne](update.log)

## Intégrité

Base propre 587e185c84733067755fb6742694f13e013fb68a, version servie V90. La référence de comparaison demandée est la V89. Le master de 147,45351473922904 secondes conserve le SHA-256 `22f5de98d67af840e6a48e45cb414f5eda066918774b485cbd56726b73ab44aa`. [Avant](before.txt) · [Après](after.txt) · [Différences](delta.txt). Le répertoire des preuves est exclu du second manifeste.

| Partition | Duo | Flow Solo |
|---|---:|---:|
| Accessible | 100 | 93 |
| Normal | 182 | 146 |
| Expert | 263 | 209 |
| RIFT | 340 | 259 |
| Voyage | 168 | 137 |

Les [résultats V90](gestures90.json) et [V91](gestures91.json) du banc de replay sont identiques octet pour octet, y compris les configurations Quad et les 90 clés de records dans un profil de test. Chaque difficulté compte 18 essais, soit 90 essais Boss 1 et 270 en comptant les deux autres titres.

## Reproduction

Depuis la racine du dépôt avec Blender 4.3.2, Node 24, Chromium, Playwright, Python 3 et FFmpeg.

~~~sh
for pack in siege91 viaduc91 pont91; do
  blender -b -t 2 --python-exit-code 1 -P offline/$pack-blender.py -- "$PWD"
done
blender -b art/viaduc91.blend -t 2 --python-exit-code 1 -P offline/viaduc91-scene.py -- "$PWD"
npm test
node docs/orpheon91/run/metrics.mjs mounts
node docs/orpheon91/run/metrics.mjs
node docs/orpheon91/run/seek.cjs
CPU_ONLY=1 node docs/cosmos83/perf/actual.cjs . /tmp/gestures91.json
python docs/orpheon91/run/manifest.py
~~~

Servir V89, V90 et V91 à la racine sur les ports 4789, 4790 et 4791. Le test update.cjs utilise une copie V90 dans ../ref90. Copier les scripts de capture de run et le fichier check dans un dossier de travail vide avec Playwright accessible. Lancer bash docs/orpheon91/run/shots.sh puis films.sh avec ce dossier comme argument. Pour les deux lectures de mesure, lancer real.cjs avec 90 puis 91 et les arguments wide light, avec TRACK=boss1, PARALLEL=1, LP_NUM_THREADS=1, EGL_PLATFORM=surfaceless et LIBGL_ALWAYS_SOFTWARE=1. Exécuter proof.py avec le même dossier. Les médias de preuve et fichiers Blender ne font pas partie du cache de jeu.
