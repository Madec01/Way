# Les Voix de la caldeira · V101

[Jouer à My Boy](https://madec01.github.io/Way/#myboy) · [Voyage](https://madec01.github.io/Way/#myboy-voyage) · [Accueil](jouer101.jpg) · [Partie](partie101.jpg)

La version courte démarre à 139,220 s du master. Les gestes suivent les notes MIDI alignées, pondérées par les enveloppes des instruments. La grille de décompte est interpolée entre les grands repères. Les dix arrangements sont reproductibles avec Node sans modifier le master.

Depuis la racine du dépôt, avec Blender 4.3 et Node 24, reconstruire les modèles et la scène de cadrage dans cet ordre. Le MP3 et le JSON de synchronisation sont les sources originales. Aucun ZIP privé n’est nécessaire.

```sh
for scene in caldera100 divas100 magma100 myboy100; do
  blender -b -t 2 -P "offline/$scene.py"
done
node offline/myboy101.mjs
git add tracks/myboy
node offline/cache-index.cjs
node --test *100.test.js levels.test.js formats.test.js
sha256sum -c docs/myboy/protected.sha256
python -m http.server 4798
```

Ouvrir http://localhost:4798/myboy.html ou lancer `node offline/check-myboy.cjs` avec Chromium et Playwright. Ajouter `?debug&t=32.71` pour voir les quatre courbes, les appels de rendu et le temps relatif au mouvement. Les options `lite`, `noFire`, `camera=76` et `mountainOnly` permettent de comparer les plans. `camera` fige le travelling à un instant du master. Les éclairages, les colonnes de cendre et les projections sont calculés dans le moteur WebGL. Les fichiers Blender contiennent les modèles, les déformations et les clips de référence.

Les traces de performance indiquent pour chaque image le temps du master en ms, le délai entre deux callbacks en ms, le nombre d’appels de rendu et le nombre de triangles. La valeur heap désigne les octets du tas JS à la fin de chaque essai. Les fichiers de preuve vidéo sont exclus du cache du jeu.
