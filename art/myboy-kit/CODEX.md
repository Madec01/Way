# RIFT • Intégration de la danse et des cheveux de My Boy

Pars de la version actuelle de Madec01/Way sur ta branche de travail. Importe uniquement ce kit. Sa branche est basée sur un jeu plus ancien. Ne remplace jamais le jeu courant par la branche du kit. Conserve les changements locaux et vérifie l'absence de modifications non sauvegardées dans le dossier ciblé avant restauration.

```sh
git fetch origin myboy-kit-codex
git restore --source FETCH_HEAD --worktree -- art/myboy-kit
python3 art/myboy-kit/prepare.py
```

## Intervention dans le jeu

1. Lis les consignes du dépôt. La version d'intégration testée est la V112, commit ce4bd6b. Préserve toutes les partitions, les gestes, les voix, le master, les timings, les records et le scoring. Vérifie leurs empreintes avant et après. Ne modifie aucun autre morceau. Le master dure 202,56 s, avec l'empreinte SHA-256 `5920feec775b29df6835efac36be84c354efff9065046132bf02a9d038ac6b70`.
2. Les six GLB incluent le clip complet MyBoy, les quatre expressions, les 203 os et les 128 articulations capillaires. Les 178 pistes comprennent les rotations des deux jambes et des chevilles ainsi que la rotation et la translation du bassin. Évalue le temps absolu du master. Laisse les placements des trois scènes à leurs emplacements de la caldeira. Évite de réappliquer les rotations de la tête ou du tronc.
3. Applique le patch de mouvement réduit à singers112.js si le code correspond encore. Il ajoute le mélange des positions du bassin au mélange des rotations existant. Si la version a changé, adapte le même principe au chargeur courant. Le fichier adapter.mjs est un exemple autonome et simplifié pour les tests. Conserve les options du chargeur de production.
4. Utilise le pipeline de la V112 pour installer les ressources du jeu. Les sources Blender et les archives de travail restent dans le kit. Utilise une seule version des chanteuses à la fois.

```sh
git apply --check art/myboy-kit/singers112-motion.patch
git apply art/myboy-kit/singers112-motion.patch
npm install --no-save --package-lock=false @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0
node offline/pack112.mjs
node offline/check112.mjs
node --test singers112.test.js
```

## Chorégraphie et caméra

- Ohra conduit la première entrée. Roux et Cendre prennent le relais en fonction de leurs apparitions existantes. La danse s'atténue en gros plan et reprend aux retours de guitare.
- De 86,64 à 94,73 s environ, les mouvements se répondent sur des phrases de huit temps. De 97,42 à 108,21 s, les appuis, les fentes latérales, les gestes diagonaux et les bras en V se rejoignent. Le mouvement des épaules prépare le retour du moulinet à 108,21 s.
- Cadre le trio assez large pour voir les bras et, là où le relief le permet, les appuis. Si les bassins sont cachés dans la roche, ajuste les dégagements ou les plans de caméra du décor en respectant caméra fixe, horizon stable et mouvements réduits. Ne déplace ni le plan tactile ni les trajectoires. Évite les doubles corps.
- Vérifie les mèches en rotation sur les gros plans et de profil. Au niveau de la raie et de la nuque, les premiers sommets sont ancrés à la peau. Les huit articulations de chaque chaîne répartissent la flexion jusqu'aux pointes. Les racines secondaires sont placées plus bas, sous la couche externe. Il n'y a plus de coiffe entièrement liée à la tête. Une mèche peut balayer le visage. Corrige tout masquage durable ou intersection gênante avec le cou, les doigts, les épaulettes ou le décor.
- Contrôle les mouvements à vitesse normale puis au ralenti, notamment 32,71 s, 75,85 s, 99–111 s, 162,14 s et la conclusion. Teste les reprises, les sauts avant et arrière, les trois profils de mouvement et les deux profils de qualité. Vérifie la lisibilité des notes, l'absence de décrochage des cheveux et la synchronisation du chant en portrait et paysage. Mesure les performances sur l'appareil réellement disponible.
- Actualise le cache PWA et vérifie son index si les ressources du jeu changent. Fournis une vidéo du passage de danse dans le jeu et un comparatif sur un moulinet. Publie le jeu uniquement sur demande de Martin.

## Fabrication

Les trois fichiers Blender contiennent une scène éditable de 12 secondes, de 99 à 111 s du master, corps et cheveux à 30 images/s. Le clip court s'appelle Scene_99s dans les GLB sources. Les expressions faciales sont pilotées dans le clip MyBoy du morceau intégral. Pour l'intégration, les modèles préparés suffisent.

Dans fabrication/, le module footwork.py contient les pas, les bras et la résolution des appuis. beats.json reprend les repères visuels de diction107.js. Les fichiers performance sont les signaux visuels du jeu de référence. Les scripts géométriques construisent les personnages à partir de la base MakeHuman [a8bc2d54](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data), avec crédits et mentions CC0 dans les fichiers. Depuis fabrication/, pour refaire les exports avec Blender 4.3.2 dans un espace de travail distinct, lancer

```sh
blender -b --python-exit-code 1 -P animate.py
blender -b --python-exit-code 1 -P concert.py
```

Les intermédiaires sont dans out/ et les six GLB finaux dans models/ du répertoire de fabrication. Ces commandes reconstruisent les maillages. Conserve à part les retouches manuelles. Pour tester les GLB sources après préparation, utiliser Three.js 0.169.0 et gltf-validator 2.0.0-dev.3.10 dans le répertoire du kit puis lancer `node smoke.mjs`, `node check-motion.mjs` et `node validate.cjs`. Les mesures sont dans verification.txt.
