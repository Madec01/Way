# My Boy · The Last Phoenix

Point de départ **6881768**, V118. La route de Classique et l’aperçu myboy.html instancient le même monde Three.js. Le film de contrôle ne fait pas partie du programme.

## Lecture du master

La sortie décodée contient 9 722 880 échantillons par canal à 48 kHz, soit 202,560 s. Le conteneur MP3 annonce 202,584 s. Les 37 repères du fichier sync.json restent les repères historiques. L’alignement des sources est déjà appliqué. Le tempo nominal de 178 BPM ne sert pas à reconstruire les temps. La scène échantillonne les données de score100.js au temps visuel fourni par le jeu, sans ajouter de délai. Pour les voix, le seuil lead > 0,1 échantillonné toutes les 25 ms donne notamment 10,425–32,750, 42,675–76,150, 86,200–97,450 et 140,150–149,000 s. Le bec reçoit directement l’enveloppe, indépendamment de la flexion du cou. Les syllabes ne sont pas transcrites.

Les 63 poses de caméra sont décrites dans [camera.csv](camera.csv). Le regard part vers −Z, avec Y vertical. Les tangentes harmoniques de flight119.js évitent les dépassements aux changements de sens. Les distances sont exprimées en unités du monde. Les traits verticaux délimitent des événements, pas des coupes de caméra.

![Plan et coupe de la traversée](flight.png)

| Acte | Mise en scène et occultations |
|---|---|
| I · 0 | Les strates de la grotte enferment le regard. Les bords bougent à 3,25. La paupière s’ouvre entre 10,425 et 10,84 pendant le retrait de la paroi à 10,48. La traversée passe derrière la voûte, puis les braises remontent à 27,50. |
| II · 32,71 | Le plancher s’ouvre. Le puits masque la vallée jusqu’au rideau de 42,70. Une ombre précède une aile derrière la crête bifide. |
| III · 65,08 | La tension se propage jusqu’aux épaules. Les ailes sollicitent les chaînes à 75,85. La trajectoire passe sous l’aile puis remonte derrière le dos. Les roches dérobent la mère au regard pendant le trajet vers le lac. Le mode réduit évite le tour du regard. |
| IV · 97,47 | La tête du double bouge sous les plaques alors que la vraie tête se calme. La caméra traverse le miroir à 108,21. Les sommets tournent, les coulées serpentent. La plume prend le relais à 119,04. Le vortex de 129,82 dévoile le cœur à 137,40. |
| V · 140,43 | Dans la caldeira, le recul des deux valves encadre le front de la mère. La flamme passe du front au premier plan à 145,45. L’ignition parcourt les ailes du joueur à 151,35. Dernière mise en tension à 156,63. |
| VI · 162,14 | La chaîne se brise et la couronne bascule. Les deux oiseaux quittent le cratère. La mère traverse la couche de nuages, vrille puis répond au chant. La nuée se rassemble à 180,90. L’éruption progresse de crête en crête à partir de 183,75. |
| VII · 189,13 | Deux ombres. Le dernier regard à 194,40 accompagne une dispersion par parties du corps. La plume rejoint les ailes à 198,03. L’ombre agrandie du jeune reste seule jusqu’aux résultats. |

## Fabrication

Blender 4.3.2, Node 24, Python et matplotlib pour le plan. Lancer depuis la racine dans une copie de travail. Les générateurs d’art réécrivent leurs propres fichiers Blender et binaires. Aucune partition n’est à régénérer.

```sh
blender -b -t 2 -P art/phoenix.py
blender -b -t 2 -P art/strata119.py
blender -b -t 2 -P art/basin119.py
python3 offline/map119.py
node offline/cache-index.cjs
node offline/cache-index.cjs --check
sha256sum --quiet -c docs/myboy/phoenix/before.sha256
cmp docs/myboy/phoenix/{before,after}.sha256
npm test
```

- [phoenix.blend](../../../art/phoenix.blend) et [notice du rig](../../../art/phoenix.md). Le squelette de 94 os et les 17 actions sont chargés par phoenix119.js depuis tracks/myboy/phoenix.bin ou phoenix-lite.bin. Les déformations de huit sommets sont comparées à Blender dans chaque profil.
- [strata119.blend](../../../art/strata119.blend) regroupe les six lieux avec leurs caméras. Un centième de seconde par image. strata119.js lit les pistes rigides de strata119.bin ou strata119-lite.bin. Une texture de matrices par lieu transmet les transformations du basalte et des plaques aux sommets. Les volumes sont préfracturés.
- [basin119.blend](../../../art/basin119.blend) fournit les deux reliefs, le maillon et les éclats. basin119.js décrit les plages du tampon basin119.bin. Le moteur instancie les crêtes, les maillons alternés et les débris. horizon119.js ajoute les coulées, la lumière, les braises et le ciel. Les textures basalt, melt et embers sont réemployées.
- myth119.js assemble les groupes, suit les ancrages animés, place la flamme, les ailes et les ombres. Les maillons suivent une courbe de tension échantillonnée, sans solveur physique. La nuée partage le modèle Ember avec des poses et des échelles différentes. Les deux ombres partagent le gabarit Glider à des échelles différentes. Ce sont des silhouettes projetées, pas des ombres dynamiques du squelette. Les nuages utilisent un plan texturé. Le reflet est un double allégé, et non un deuxième rendu complet du paysage.
- La géométrie des sept actes est chargée en parallèle à l’entrée dans le morceau et conservée pour les retours arrière. Les groupes hors séquence ne sont plus dessinés. Le changement de profil et la sortie libèrent les ressources du monde. La caméra fixe interdit tangage et roulis. Le mode 360° conserve les impulsions du jeu.

## Périmètre

Les manifestes avant et après couvrent 191 fichiers dont le MP3, les analyses, les variantes, les partitions, le moteur de jugement et les trajectoires intégrées aux modules partagés. La liste fait foi. Les fichiers d’interface, la mise en scène, les miniatures et le cache peuvent changer. Le Mix dispose de copies séparées de ses anciennes images sous tracks/myboy/mix. Seul le chemin de ces images change dans mixer.js.

Les anciens modules et exports restent versionnés pour les tests de fabrication, les licences et la reproductibilité historique. La traversée, l’aperçu et le cache actif ne dépendent plus de crossing116, singers112, acting105, hands105, dance113, diction107, route105, divas100, des modèles humains, textures de tête et de cheveux, ni de l’ancien terrain. Le générateur d’intégrité filtre aussi les fichiers historiques de My Boy. Le chargement de secours utilise la pochette volcanique sans personnage. Aucun effacement de stockage local.

## Reproduire les contrôles

Dans une session X11 avec Chromium, Playwright et FFmpeg, servir la racine sur le port 4798 et garder une copie de 6881768 dans ../v118.

```sh
node offline/verify119-variants.cjs http://localhost:4798/ /tmp/matrix.json
node offline/verify119.cjs ../v118 /tmp/upgrade.json
node offline/bench119.cjs http://localhost:4798/ /tmp/after
bash offline/movie119.sh ../Phoenix /tmp/movie119 12
```

Le film utilise la vraie session et les deux canevas de Classique, en remplaçant le temps de rendu dans le navigateur de contrôle. Les gestes ne sont pas joués dans ce film. Les images sont calculées hors temps réel, puis le master est ajouté par FFmpeg. Le mode noFire éteint les jets, braises, rehauts émissifs et effets optiques. L’éclairage de lecture des volumes est conservé. Les mesures de performance proviennent de parties séparées avec horloge audio et rafraîchissement libres.

## Contrôles et limites

- Le premier passage de la suite a validé 1 307 tests. Le suivant a validé 1 308 tests avec la nouvelle vérification du passage derrière la queue. Les huit contrôles de trajectoire et des volumes ont aussi été exécutés séparément. Le préchargement de la pochette, l’attente du contrôleur de cache et la remontée du reflet ont été ajustés au cours des contrôles finaux.
- Échantillonnage à 30 Hz des six groupes de roche de Blender. La plus petite distance à la caméra est de 0,632 unité dans le puits à 23,33 s en qualité normale et 1,031 dans la grotte à 16,9 s en qualité légère. L’axe des chaînes reste à plus de 4,81 unités. Les extrémités suivent les attaches jusqu’à la rupture. Ce contrôle ne démontre pas une absence générale d’intersection des particules, plumes ou maillons entre eux.
- Une première trajectoire effleurait la queue vers 84,7 s. Après recul du passage, l’échantillonnage complémentaire des triangles de la mère à 20 Hz sur 81–91 s donne un minimum de 2,72 unités. Le test de non-régression vérifie les sommets à 30 Hz sur cette fenêtre.
- La première passe masquait le reflet avec une surface de lave. La surface est abaissée avant le lac. Le reflet remonte avec les fragments au lieu de disparaître en plein champ. Le second contrôle reprend les images de 108 à 111,5 s dans le film. La mère se rapproche davantage pendant la transmission et les jets reculent pour dégager le front.
- Les contrôles visuels portent sur des images successives en jeu et des planches de poses. Il n’y a pas eu de séance avec écoute humaine continue des trois prototypes sur téléphone. Les chiffres de débit ne sont pas une mesure de latence tactile. Aucun Android physique disponible. Voir les [mesures CPU et la matrice des variantes](../../perf119.md).
- Contrôle complémentaire avec offline/smoke119.cjs sur les quatre autres titres du catalogue. Boss 1, Attraction 2, Final Battle Drop et Robotic Dance Battle passent le démarrage sans chargement du Phénix ni erreur de script observée. Aucun titre Mind n’est proposé par ce catalogue.
- En portrait à caméra fixe, la première position de l’ombre finale la coupait au bas du cadre. La projection avance maintenant de 16 unités dans ce profil pour préserver le regard horizontal. Le film utilise l’horizon stable et les captures portrait la caméra fixe.
- Lors de la migration locale, le contrôleur de la V118 a parfois signalé une connexion trop lente avant de permettre l’activation au lancement suivant. Le test a confirmé le passage en V119, la conservation de la valeur 87123 et des deux décalages de calibration, ainsi que l’éviction des dix anciennes entrées en cache. Les deux derniers réglages de caméra et de reflet n’ont pas tous été présents lors de chaque essai. Les écarts de temps de rendu dépendent aussi de la charge des processus concurrents.
