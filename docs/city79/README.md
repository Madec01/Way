# Orphéon • Boss 1, Classique, V79

[Jouer](https://madec01.github.io/Way/#boss1) · [Comparer en portrait et paysage](https://madec01.github.io/Way/docs/city79/) · [Matrice de recette](matrice.md) · [Performances](mesures.md) · [Plan et coupe](plan.svg) · [Conduite](story.md)

Les références sont [la V77](https://github.com/Madec01/Way/tree/59c75c4) dans une copie séparée et [la V78 de départ](https://github.com/Madec01/Way/tree/58aee4c). L’ajout de Final Battle Drop en V78 reste en place. Pour voir le voyage, sélectionner Classique, 3D adaptative et caméra douce. Le profil stable réduit la profondeur apparente. La caméra fixe garde la rue. Le mode léger 2D et la préférence système de réduction des animations restent disponibles.

## Lecture des images

| Temps du master | Paysage V77 puis V79 | Portrait V77 puis V79 | Décor seul et étude des masses |
|---|---|---|---|
| 6 s | [Rue](wide0.jpg) | [Rue](portrait0.jpg) | [Nu](79barewide0.jpg) · [Gris](79claywide0.jpg) |
| 24,6 s | [Place](wide1.jpg) | [Place](portrait1.jpg) | [Nu](79barewide1.jpg) · [Gris](79claywide1.jpg) à 24 s |
| 70,1 s | [Pont](wide2.jpg) | [Pont](portrait2.jpg) | [Nu](79barewide2.jpg) · [Gris](79claywide2.jpg) à 70 s |
| 105 s | [Chambre](wide3.jpg) | [Chambre](portrait3.jpg) | [Nu](79barewide3.jpg) · [Gris](79claywide3.jpg) |
| 126 s | [Maestro](wide4.jpg) | [Maestro](portrait4.jpg) | [Nu](79barewide4.jpg) · [Gris](79claywide4.jpg) |

Vidéos continues avec gestes et audio provenant uniquement du MP3 existant. [La place](place.mp4) de 16,800 à 32,300 s, [le pont](pont.mp4) de 67 à 75,125 s, [le départ et le survol](maestro.mp4) de 114,700 s à la fin, [passage stabilisé](stable.mp4) de 126 à 134,500 s. Rendu calculé image par image à **8 i/s** dans Chromium avec les chemins render, voyage et orbs du jeu. Les instants exacts entre deux images sont contrôlés séparément. Vues du terrain sans le menu ni le HUD HTML. Les contacts sur notes longues sont simulés sur leur trace. La capture ne reproduit ni un score réel ni toutes les réactions à une partie parfaite. Le master du jeu garde ses octets. Seuls les extraits vidéo utilisent une piste AAC.

[Paysage complet](normalwide.jpg) · [Portrait complet](normalportrait.jpg) · [RIFT Quad](quadwide.jpg) · [Quad portrait](quadportrait.jpg) · [Fenêtres par option](protect/density.json). Les 34 images de chaque planche Normal suivent la liste times de [run.cjs](run.cjs). Les fenêtres de trois secondes servent à choisir les arrêts sur image. Le point culminant en RIFT Quad contient 15 gestes à partir de 45,309 s. Le double Flow de 22,4839 à 25,9995 s reste distinct du coup de 22,47 s et de l’onde de 22,490 s. La prise de vue utilise la portée normale.

## Atelier de construction

Ouvrir [city.blend](../../art/city.blend) avec Blender 4.3.2. Les études sont espacées de 64 unités pour l’édition. L’axe Y local porte la hauteur, Z se dirige vers le spectateur. Un parent de présentation fait pivoter l’ensemble pour l’atelier Blender. Les rigs hiérarchiques portent les courbes locales. Le placement définitif et les phases musicales sont pilotés par [metropolis.js](../../metropolis.js). Les rectangles du [plan](plan.svg) englobent les courses et les vides. Ils sont calculés sur 15 combinaisons par emplacement. Dans [volumes.txt](volumes.txt), la dernière colonne mesure le dépassement arrière par rapport à la marge de retrait. Les bornes englobantes ne prouvent pas à elles seules la séparation des solides.

- [Quais et cœur](../../offline/boulevard-art.py), [façades](../../offline/facade-art.py), [pont](../../offline/viaduct-art.py), [direction](../../offline/director-art.py).
- [Fabrication](../../offline/city-blender.py), [export](../../offline/rig-export.py), [contrôle après réouverture](../../offline/city-verify.py), [matrices](../../tracks/boss1/city.json), [géométrie indexée](../../tracks/boss1/city.bin).
- [Signaux](../../tracks/boss1/orchestra.json) et [courbes](../../tracks/boss1/city-motion.json), [horloge des phrases](../../city-score.js), [jeu instrumental](../../orchestra.js), [GPU](../../rig.js), [composition du fond](../../voyage.js). Aucun nouveau stem n’est nécessaire.

Depuis la racine, Node 22 ou supérieur et Blender 4.3.2. Les deux premiers appels régénèrent puis relisent les sources. Exécuter dans une copie de travail propre pour préserver les éditions manuelles.

```sh
blender -b -t 3 --python-exit-code 1 -P offline/city-blender.py -- "$PWD"
blender -b art/city.blend -t 3 --python-exit-code 1 -P offline/city-verify.py -- "$PWD"
node docs/city79/plan.mjs
node docs/city79/clearances.mjs
node docs/city79/viaduct-check.mjs
python docs/city79/director.py
node --test city*.test.js orchestra.test.js
npm test
```

[Journal de reconstruction](recreated.txt). 3 936 objets, 24 collections et 208 actions. 25 poses locales de chaque pivot relues à partir du fichier livré, écart maximal inférieur à 0,0000051. Une deuxième construction dans un dossier vide avec uniquement les scripts nécessaires a reproduit les deux exports à l’octet près. Les maillages allégés conservent les mêmes pivots. Le format contient les positions locales en millimètres, normales, indice matière, articulation et patine. Les indices sur 16 bits sont vérifiés avant livraison. L’exporteur commun n’active la nouvelle simplification que sur demande.

Les bibliothèques antérieures [city V77](https://github.com/Madec01/Way/blob/59c75c4/art/city.blend) et [orchestra](../../art/orchestra.blend) ont été ouvertes ([inventaire](inspection77)). Les anciennes travées sont toujours utilisées hors Classique. Leurs octets sont conservés sous bays.bin et bays.json. Le constructeur [bays-blender.py](../../offline/bays-blender.py) réutilise district-art, maestro-art et bridge-art. L’export Orphéon est autonome.

## Intégrité

[Avant](avant.txt) · [Après](apres.txt) · [Comparaison](integrite.txt) · [Contrôle](integrity.py). Le manifeste de départ couvre les 728 chemins suivis. La vérification accepte seulement les sources graphiques, les tests, la documentation et les références de livraison listés. Les preuves de ce dossier sont exclues de leur propre empreinte. Les deux nouveaux exports graphiques remplacent city.bin et city.json. Le master de 147,45351473922904 s conserve son SHA-256 `22f5de98d67af840e6a48e45cb414f5eda066918774b485cbd56726b73ab44aa`.

Trois séries de résultats strictement identiques, [V77](protect/actual-77.json), [départ V78](protect/actual-before.json), [V79](protect/actual-after.json). Le [test navigateur](protect/actual.cjs) expose le chargeur uniquement dans son serveur de test. Il utilise generated, loadTrack, instrumentalArrangement, voyage.rift.json et voices.json édition 69, puis capture la session après transformation. Sérialisation JSON dans l’ordre réel, sans tri des notes. Le contrôle porte aussi sur les temps et points de Flow, les effets, les entrées, la sortie des jugements, le combo et les scores. 15 chargements sur trois titres, 270 rejeux logiques, 90 clés de records dans un profil vierge. Les essais avec les véritables horloges sont distincts.

## Reproduire les preuves

Les scripts de recette décrivent l’environnement de validation et ne sont pas chargés par le jeu. Utiliser un dossier de travail voisin de way, deux worktrees ref77 et start79 aux commits de référence, Python 3 avec NumPy et Pillow, FFmpeg, ImageMagick, Playwright et Chromium sous /usr/bin/chromium. Copier les harnais et leur sous-dossier protect dans ce dossier. Placer un lien protect/ref vers ref77. Lancer les scripts actual.cjs, worker.cjs, configs.cjs et smoke.cjs depuis protect avec le répertoire du jeu et un nom de sortie JSON en arguments. Lancer materialize.mjs puis dens.mjs au même endroit. Servir la V77 sur 4377 et la candidate sur 4379. Depuis le dossier de travail, utiliser node real.cjs 77 puis 79 pour les mesures et node run.cjs 79 suivi de cap, quad, bare, clay, stable, film, under ou resources. Utiliser bash movies pour le montage. Les évaluations de performances excluent les captures. Les études grises passent par un shader de diagnostic et le masquage de mécanismes mobiles uniquement dans le navigateur de capture.

[Partie de contrôle](partie.jpg) · [Chargement et frappes](chargement.txt) · [Contrôle des sources locales](protect/alias.json). Le profil vierge démarre en Quad. Lors du premier essai, les coordonnées Duo n’ont donné aucun point. Le contrôle final cible les quatre zones du mode effectivement sélectionné, via des événements PointerEvent dans le navigateur. Les frappes pilotées par le temps de sortie audio ont donné 3 561 points au terme de la fenêtre enregistrée. La capture montre le score intermédiaire. Les chronométrages complets sans frappe sont aussi réalisés en Quad. Les films et comparaisons Normal ont été préparés en Duo.
