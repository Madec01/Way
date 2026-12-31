# My Boy · danse du trio

Jeu de départ ce4bd6b, kit de fabrication 424dfeb1f5bc222fb0b17ad83fe910feb0d6810d sur myboy-kit-codex. Les sources Blender restent sur cette branche. Reprendre la procédure de [V112](../v112/README.md) avec cette nouvelle révision du kit. Le correctif du bassin est déjà intégré. Le test offline/check112.mjs compare 178 pistes par chanteuse, y compris les translations du bassin. Les 6 GLB de jeu conservent le clip MyBoy avec les mêmes clés. Scene_99s est réservé au kit.

## Mise en scène

Le bassin descend de 82 à 88 s, puis remonte de 112 à 118,6 s. Les trois scènes sont centrées sur les sites existants, avec la surface au niveau des semelles. Leurs ombres utilisent les positions absolues des pieds. Le ciel et le volcan restent au loin. Les plans larges accompagnent les réponses puis les fentes et le retour du moulinet. La caméra fixe conserve un cadrage unique. Le profil doux limite le balayage et atténue les translations du bassin avec les rotations du corps et des cheveux.

## Contrôles reproductibles

- Lancer `node offline/framing113.mjs` depuis la racine pour projeter les articulations des mains et des pieds de 86,64 à 111 s à 25 Hz, pour six formats et trois modes. Ce contrôle ne teste ni les occultations par les notes ni le volume complet du costume.
- Lancer `python3 -m http.server 4798` puis `node offline/dance113.cjs` avec Chromium et Playwright pour les six combinaisons de mouvement et qualité, le décodage du master, les entrées, la caméra fixe et la reproductibilité du rendu après un saut arrière.
- Les captures produites par offline/review105.cjs utilisent le rendu Classique et des horodatages imposés. Leur cadence vidéo ne mesure pas les performances Android.
- Les 3 × 5 065 poses contrôlées dans les exports HD avec check-motion.mjs du kit donnent moins de 0,08 mm d’écart de l’appui le plus bas dans le repère du modèle. La plus grande variation de position des racines dans le repère de la tête est inférieure à 0,000001 mm. Les mèches peuvent occulter temporairement les yeux pendant le moulinet.
