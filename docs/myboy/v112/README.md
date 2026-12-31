# My Boy · Les voix de la caldeira

Base de jeu e1e0734. Le kit source et les scènes Blender restent sur la branche myboy-kit-codex, révision 0b8d1db8f3b516c9ab0b225825169613f89af5b2. Les données de base MakeHuman sont CC0. Les crédits et les fichiers de fabrication sont conservés avec le kit. Le chargeur et son utilitaire proviennent de Three.js 0.169.0, licence MIT dans vendor/three169. Seuls leurs imports ont été adaptés.

## Reproduction

Depuis la racine d’une copie propre, avec Node 24, Python 3 et les dépendances de développement installées localement, exécuter les commandes suivantes.

```sh
git fetch origin myboy-kit-codex
git restore --source 0b8d1db8f3b516c9ab0b225825169613f89af5b2 -- art/myboy-kit
python3 art/myboy-kit/prepare.py
npm install --no-save --package-lock=false @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0
node offline/pack112.mjs
node offline/check112.mjs
node --test singers112.test.js
node offline/cache-index.cjs --check
```

Le contrôle compare les temps et les valeurs des 170 pistes de chaque clip MyBoy avec le fichier source. Le modèle Lite simplifie uniquement la coiffure et les parures. Le clip Vent_31s710 reste dans les originaux. Les GLB du jeu ne contiennent que MyBoy. Les contrôles Khronos sur les six exports donnent zéro erreur et zéro avertissement.

## Rendu et mesures

Lancer un serveur local sur le port 4798 puis utiliser `node offline/profile112.cjs`. Chromium dessine à 640 × 360. Chaque passe de 30 images suit cinq images de chauffe. La lecture synchronisée d’un pixel force la fin du calcul GPU. Les octets de mémoire CDP comprennent le tas JS et les buffers du processus de rendu, sans mesurer la mémoire vidéo du téléphone. L’audio et les trois modèles du profil sont déjà chargés même lorsqu’une seule chanteuse est visible. Le temps de chargement inclut le décodage du master sur localhost.

| Profil | Taille du trio | Triangles du trio | Scène à 32,71 s | Scène à 75,85 s |
|---|---:|---:|---:|---:|
| Lite | 29,15 Mo | 185 379 | 114 519 / 24 appels | 246 747 / 40 appels |
| HD | 36,13 Mo | 384 504 | 219 672 / 24 appels | 485 898 / 40 appels |

Le rendu logiciel llvmpipe ne permet pas de valider la cadence Android. Les vidéos de contrôle sont des images calculées hors temps réel. Le parcours de test PWA se lance avec `MESA=1 node offline/check-myboy.cjs http://localhost:4798/` sous X11. Il couvre le jeu, la lecture du master, la pause, la reprise, les deux côtés des quatre riffs et le retour hors ligne.

La caméra élargit ses gros plans autour des couronnes et des pointes. Les mouvements réduits interpolent les rotations vers la pose calme de 10 s sans modifier les quatre expressions. Les bras restent libres. Aucun contact avec la roche n’est une condition de jeu. Le mouvement des mèches est précalculé, sans résolution de collisions en direct.
