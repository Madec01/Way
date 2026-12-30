# RIFT V84 · Attraction 2

[Extrait de 2 min 05 à 2 min 08](lyres.mp4) · [Partie locale](jeu.jpg) · [Casque](casque.jpg) · [Mouvement](mouvement.jpg)

Le clip utilise 60 images du rendu du jeu avec notes, échantillonnées à 20 Hz et montées avec le master. Il ne mesure pas les performances. La capture de partie provient de Chromium en émulation tactile, en difficulté Normale.

Les lyres utilisent deux instances d’un modèle Blender à 20 articulations, 3 666 triangles par instance en haute qualité et 1 812 en mode compact. Les cinq pistes analysées commandent les lames, les anches graves, les deux chaînes de percussion et l’aurore. Pour 566 des 632 attaques synthé, le générateur a trouvé une note MIDI à moins de 65 ms. Les autres font vibrer la lumière sans supposer de hauteur. Le temps de chaque attaque reste celui du stem corrigé par l’analyse existante.

Depuis la racine du dépôt, avec Blender 4.3 et Node installé, lancer

```sh
blender -b -t 3 --python-exit-code 1 -P offline/chimes84-blender.py -- "$PWD"
node offline/chimes84.mjs
node --test cosmos*.test.js attraction.test.js
```

Avec Chromium et Playwright, servir la racine sur le port 4684 puis lancer `node offline/guide84.cjs`. Le parcours tactile couvre trois formats, le changement de caméra et le retour depuis les réglages. Le test des poses à 30, 60 et 120 Hz porte sur la synchronisation, sans mesure sur téléphone physique.
