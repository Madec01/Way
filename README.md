# WAY • Rhythm Runner

[Jouer sur GitHub Pages](https://madec01.github.io/Way/) · [Ancienne version complète](https://github.com/Madec01/Way/tree/archive/way-classic)
[Installer ou mettre à jour WAY](https://madec01.github.io/Way/install.html) directement dans Chrome sur Android ou Safari sur iPhone. Cette page fonctionne même si le chargement du jeu échoue.


Prototype mobile en vue de profil. Ouvrir dans Chrome récent avec WebGL 2, de préférence en paysage. Sur Android, toucher **Installer** à l’accueil puis confirmer dans Chrome. Si le navigateur ne propose pas l’installation directe, le bouton affiche les instructions. La première visite nécessite une connexion. Le service worker met en cache le jeu entier.

Appuyer sur **Mettre à jour** depuis l’accueil pour rechercher et appliquer une nouvelle version. Un point orange indique une mise à jour prête. Le jeu se recharge après activation en conservant les morceaux et les records locaux. Pour passer d’une ancienne version sans ces boutons, ouvrir le site en ligne, fermer tous les onglets et fenêtres WAY puis rouvrir le jeu.

## Première course

**Boss 1** est sélectionné au démarrage. Ce morceau de 2 min 27 s à 130 BPM propose 81 gestes en Accessible, 123 en Normal et 154 en Expert. Le MP3 et les partitions sont séparés dans `tracks/`. Les modifications dans le studio restent locales. Utiliser le disque pour retrouver l’original ou les versions enregistrées.

[Akatsuki](https://madec01.github.io/Way/?track=akatsuki) est une traversée de 32 secondes à 120 BPM sur percussions de test. Depuis les toits, le messager rejoint le quartier aux lanternes puis le pont suspendu. Les portes du sanctuaire s’ouvrent à la seizième seconde. Le soleil se lève à la sortie. Le disque ouvre la bibliothèque. Les curseurs ouvrent les réglages. Pour calibrer, taper huit fois sur les clics avec le casque utilisé pour jouer.

Tenir le téléphone en paysage. Appuyer quand le centre du symbole sur l’obstacle rejoint la ligne dorée. La commande est horodatée au contact du doigt. Les deux pouces peuvent rester en contact indépendamment. Le mode alternatif **Balayages** se choisit depuis la pause ou les réglages.

| Signal | Bouton | Balayage | Clavier |
| --- | --- | --- | --- |
| Tuiles rouges | Saut, en haut à droite | Haut | ↑ |
| Auvent suspendu | Glissade, en bas à droite | Bas | ↓ |
| Lanterne de pierre | Fond ou Avant, à gauche | Gauche vers le fond ou droite vers l’avant | ← ou → |
| Roue turquoise | Tir, au milieu à droite | Toucher bref | Espace |
| Pause | Bouton II | Bouton II | P ou Échap |

La trajectoire se recale après une collision. Le mode Normal donne Parfait à 40 ms, Excellent à 80 ms et Correct à 120 ms dans les deux sens. Huit parfaits consécutifs déclenchent l’euphorie. Les records sont locaux par morceau et difficulté.

## Ajouter une composition

1. Dans **Éditeur → + Audio**, ouvrir un MP3 ou WAV. Une première partition est générée dans la difficulté sélectionnée. L’analyse mesure les attaques, l’énergie des graves et des aigus et la périodicité locale sur des fenêtres glissantes. Les sections et le tempo restent des estimations. Les rythmes syncopés ou très libres peuvent produire des erreurs de phase ou d’octave.
2. Choisir la difficulté. **Générer** remplace les événements de la difficulté active. Cliquer sur l’onde, régler le magnétisme, sélectionner un type et ajouter. Déplacer un repère ou ajuster ses propriétés. Le couloir indiqué est celui d’arrivée, numéroté de 1 à 3 à l’écran.
3. Placer la tête au début du passage, presser A, puis faire de même avec B pour la fin. Cocher Boucle pour réécouter, ou **Tester le passage** pour s’entraîner sans élimination ni record. Corriger les alertes du validateur avant de jouer.
4. **Enregistrer** conserve le projet dans ce navigateur. **Exporter** produit un JSON indépendant du son. Pour le déplacer sur un autre appareil, importer d’abord le même audio puis **Ouvrir JSON**. Garder les deux fichiers en lieu sûr. Effacer les données du site efface aussi les morceaux, réglages et records.

Le jeu ne téléverse aucun enregistrement. L’audio importé est stocké dans IndexedDB, décodé à la demande. Les pistes longues nécessitent de la mémoire, l’analyse est synchrone. Les données sont propres à l’origine du site et au profil du navigateur.

## Développement

Servir la racine avec `python3 -m http.server 4173` puis ouvrir http://localhost:4173/. Lancer `npm test` avec Node 22 ou supérieur. Aucun build nécessaire. Pages publie la racine de main. Incrémenter la version dans sw.js et mettre sa liste à jour pour chaque livraison.

- audio.js gère AudioContext, la piste de test et les effets. Le court générateur d’enveloppe vient du moteur audio historique de WAY.
- engine.js évalue les gestes horodatés. input.js isole la détection. renderer.js transfère le rendu vers render-worker.js quand WebGL est disponible sur OffscreenCanvas. Il garde au maximum une image en cours de calcul.
- scene.js contient la piste, les obstacles, les éclairages et les effets. journey.js assemble les décors 3D. horizon.png et dawn.png sont deux panoramas générés pour ce projet.
- [Kitsune](art/README.md) est le personnage animé dans Blender. runner.js applique les poses de kitsune.json au maillage. Le déplacement des lames de bois dicte la phase de la foulée.
- main.js pilote les écrans, la calibration et les effets à partir du temps audio. library.js sépare les fichiers et les partitions.
- editor.js et analysis.js gèrent les pistes et la validation. Le JSON contient name, difficulty, bpm, beats, events, fx et éventuellement variants. Chaque action porte time, type, lane (0 à 2), lead, window (demi-fenêtre) et duration. Les temps sont en secondes. Les effets ont time, type et value. La vitesse déplace le décor indépendamment des arrivées.

Three.js r169 est distribué sous MIT (THREE-LICENSE.txt). Barlow Condensed Bold est sous SIL OFL (OFL.txt). Les sources, tests, réglages et ressources de l’ancien roguelite restent accessibles au commit 45af106 sur la branche d’archive.

Test navigateur facultatif avec Playwright installé et Chromium disponible dans le système, après démarrage du serveur local.

```sh
CHROMIUM=/usr/bin/chromium node browser-check.cjs http://localhost:4173/
```

Le script simule les gestes d’une course complète, une pause et une reprise, puis vérifie la victoire et le record hors ligne. Les résultats varient selon la charge du navigateur. Définir CAPTURE avec un répertoire existant pour conserver deux captures.
