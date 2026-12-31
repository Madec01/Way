# Robotic Dance Battle · V110

Dans Jouer ou Musiques, choisir Robotic Dance Battle. Le lien local /#roboticdancebattle lance la sélection Normal et /#roboticdancebattle-voyage ouvre Voyage. Pour la version courte, choisir Final. Le master démarre alors à 110,068 s. La première action est à 111,928 s.

Le master original fait 188,800 s décodées à 48 kHz. Son empreinte SHA-256 est 61e22181744559ee2c058df618358d6d2af921f8ee76ed7e447c205352bd1d05. Les deux scripts extraits du texte mobile ont été lus puis exécutés dans un répertoire séparé. Le JSON restauré est identique à sync.json. Les cinq BVH contrôlés ont été importés en quaternions après retrait de la pose neutre. Les ZIP des stems et des MIDI restent privés. Le jeu ne lit que le master original, les partitions et les données de scène. Voir [partition et mesures audio](../roboticdancebattle-score.md) et [danses et licences](../roboticdancebattle-danse.md). La pochette est une illustration originale générée pour ce niveau.

## Sept actes

![Sélection de captures en jeu](Actes.jpg)

La visière s'allume à partir de 2,36 s. La première épaule commande la couronne à 15,17 s. La rondelle part à 21,6 s et une deuxième caméra filme la réflexion du petit entre 25 et 31 s. Le pas est répété à partir de 30,082 s, puis le câble et le poignet se libèrent à 44,968 s. Les cinq prises alimentent le solo et le duel. L'ouvrier de droite se dévoile derrière son volet à 67,98 s. Le premier échange est porté par Lead Vocals puis Bass. Les yeux du grand sont éteints jusqu'à 73,57 s. La partition laisse les deux répliques respirer avant l'appui de 74,730 s.

Le duo pivote sur ses supports, les rangées se réveillent en canon, puis les deux partenaires alternent au sol et sur les mains. La couronne extérieure tourne de 360° et les miroirs de −180° entre 156,492 et 170,860 s. La visière rouge relance le mouvement à 171,319 s. Le casting comprend trois personnages principaux et 197 figurants instanciés. Les derniers entrent au repère 178,7 s. Les 200 ne sont pas tous visibles à la fois. La bague rejoint la main du héros à 185,55 s.

## Vérifications et limites

- 1 254 tests Node réussis sur la construction intermédiaire. Les 16 tests de formats et de partitions du lot ont été relancés après optimisation. Les parcours simulés à 30, 60 et 120 Hz contrôlent les gestes. Le replay Normal intégral enregistre un combo de 193 sur 193. Il utilise des entrées parfaites simulées.
- Les 284 fichiers des anciens morceaux correspondent à leurs empreintes initiales. L'édition 110 sépare les nouveaux records. Vérification avec sha256sum -c docs/battle110/origine.sha256.
- Les fichiers contacts110 et arch110 détaillent les mesures. Les 23 contacts déclarés sont mesurés au pivot en dehors des fondus. Le dégagement minimal de 6,51 m concerne les modules de la halle autour de la voie. Ces tests ne garantissent pas l'absence de toute intersection entre les membres, les accessoires et les plateformes.
- Chromium 156 sous Linux, rendu logiciel Mesa llvmpipe, écran simulé 780 × 390, niveau léger, notes visibles. Avec offline/review110.cjs en mode bench, 36 intervalles par extrait après échauffement. Avant et après simplification des rangs éloignés, les fréquences moyennes obtenues sont indiquées ci-dessous. Ces fenêtres courtes sont sensibles à la charge de la machine.

| Départ | Avant (i/s) | Après (i/s) | 95e centile après (ms) |
|---|---:|---:|---:|
| 45 s | 29,6 | 33,2 | 41 |
| 74 s | 27,0 | 28,5 | 66 |
| 130 s | 26,2 | 27,9 | 53 |
| 158 s | 23,0 | 20,2 | 126 |
| 179 s | 18,7 | 19,7 | 83 |

- Le test de la PWA utilise Chromium en portrait 390 × 844 avec toucher simulé, sélection depuis Musiques, score, pause, reprise et rechargement hors connexion après ouverture du titre. Des contrôles par images ont aussi été faits en paysage, en caméra fixe et en rotation immersive. Les captures vidéo utilisent la scène de jeu et Session, avec temps injecté à 18 images/s, audio du master et superposition des notes. Elles ont été assemblées avant la dernière simplification des figurants. Elles ne mesurent pas la cadence réelle. Les comparaisons de danse sont des rendus de travail.
- Le visionnage a porté sur des images extraites à plusieurs instants des séquences. Ni visionnage humain intégral en temps réel, ni écoute au casque, ni mesure sur téléphone Android. La fluidité de la foule est à confirmer.
- Le contrôle des silhouettes et des appuis reste partiel. Les personnages principaux se déplacent sur des nacelles qui accompagnent souvent la caméra. Le passage de la rondelle sous le volet reste suggéré hors champ. Le projecteur et la boule sont stylisés. Les figurants partagent des cycles de gestes simplifiés. La prise de poids de Cargo mérite encore une passe. Les détails de mise en scène ne sont donc pas tous validés.

## Reproduire les contrôles

Depuis la racine du dépôt, servir le jeu avec python3 -m http.server 4798 --bind 127.0.0.1. Utiliser Blender 4.3.2 pour les fichiers de art/roboticdancebattle. Le modèle de halle se reconstruit avec blender -b --factory-startup --python-exit-code 1 -P offline/hall110.py -- art/roboticdancebattle/Hall110.blend. Les prises et les personnages sont documentés dans le fichier de danse. Les vérifications navigateur nécessitent Chromium et Playwright avec un écran X pour les rendus.

    npm test
    node offline/contacts110.mjs
    node offline/check-hall110.mjs
    node offline/cache-index.cjs --check
    MESA=1 node offline/check-factory110.cjs
    node offline/review110.cjs 4798 /tmp/frames 576x324 play 0 188.8 18
    node offline/review110.cjs 4798 /tmp/mesures 780x390 bench

## Passe de publication

[Ouvrir le morceau dans RIFT](https://madec01.github.io/Way/#roboticdancebattle)

![La rondelle entre les deux pinces à la fin de la battle](Transmission.jpg)

Cargo avance le bras avant Étincelle. Entre 185,36 et 185,55 secondes, les deux pinces sont sur les côtés opposés de la rondelle. Le test offline/contacts110.mjs vérifie les pivots à 30, 60 et 120 Hz. Les trois personnages ont été réexportés dans Choregraphie.blend.

Les gradins distants utilisent moins de surfaces. Le budget du fond en qualité légère passe à 135 000 pixels à partir de 139,56 s, sans toucher à la résolution de la couche des notes. Le relevé publication.json donne 21,3 i/s vers 158 s et 22,1 i/s vers 179 s sur la même machine de rendu logiciel. Le test ne permet pas de confirmer 60 i/s sur Android.

Le master, la conduite musicale, les modèles et les partitions sont dans le dépôt. Les archives de stems et de MIDI restent privées.
