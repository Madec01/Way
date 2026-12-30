# L’Éveil de l’Œil cosmique · Attraction 2

[Entrer dans le comparateur](https://madec01.github.io/Way/docs/cosmos83/) · [Classique](https://madec01.github.io/Way/#attraction2) · [Voyage](https://madec01.github.io/Way/#attraction2-voyage) · [Matrice de suivi](matrice.md)

![L’Améthyste et l’Auréole autour du germe](finale.jpg)

## Voir et écouter

| Séquence | Temps du master dans le jeu | Repère à observer |
|---|---|---|
| [Première étude](pilot.mp4) | 96,9585–109,372 | Les deux masses grises sont les volumes provisoires. [Cinq paires sans halo](iso.jpg) isolent respectivement le kick, la basse, une percussion, le regard et le gyroscope. À gauche, commande active. À droite, même instant, une seule commande neutralisée. |
| [Conjonction](conjunction.mp4) | 48–77 | La coque découvre la pupille à 56,076. Deux croisements puis une présentation du flanc. |
| [Rupture](rupture.mp4) | 88–123 | Les attaches se tendent, sept quartiers basculent. Séparation à 103,864 et descente dans la faille. |
| [Floraison](bloom.mp4) | 134–fin | Le revers des paupières apparaît à 147,968. Les ourlets donnent une seconde envergure aux pétales. |
| [Traversée sans coupe](full.mp4) | 0–166,2535 | Classique, Normal Duo Quad, caméra douce, avec le dernier maintien de 164,282 à 165,1192. |

Les vidéos ont été calculées image par image dans Chromium, par le moteur de jeu et sa projection tactile. Les gestes de la page sont chargés par instrumentalArrangement puis Session. Le banc place un contact synthétique sur le tracé des gestes longs et retire les notes passées. Les captures n’affichent ni HUD de score ni doigts humains. La vidéo de travail est à 16 images/s, les quatre vidéos finales à 12 images/s. Le premier échantillon vidéo montrant un mouvement peut donc suivre son repère exact de moins de 83,34 ms. Les [captures aux repères exacts](https://madec01.github.io/Way/docs/cosmos83/#3) et les tests à ±1 ms complètent les films. Les véritables lectures du jeu, leur fréquence, leurs entrées et les états de session sont évalués [séparément](perf/README.md).

[Corrélation audio](tests/sync.txt) · [Relecture navigateur](tests/relecture.txt) · [Contrôle des 74 paires](tests/comparison.txt) · [Photo sans interface](finale.jpg)

## Découpage et espace

![Plan et coupe](plan.svg)

Le graphique représente la profondeur du monde. Le premier trait correspond à la position de départ de la caméra. Le temps d’un acteur en mouvement se lit dans la [conduite](score/README.md) et les [courbes](../../cosmos-motion.js). Le pivot de l’Œil accompagne le voyage. Ses cinq collections partagent une transformation. Il n’existe pas de second Œil dissimulé derrière les traversées.

| Acte | Geste principal et réaction | Premier plan et lointain | Lecture protégée |
|---|---|---|---|
| [I](https://madec01.github.io/Way/docs/cosmos83/#1) · 0–28,9342 | La coque est presque noire. Un tressaillement précède l’ouverture, l’aile claire descend puis se retire. | Récif oblique, organismes en petits groupes, courant de poussière et halo de brume. La prise de basse vient de la piste dédiée. | Le disque commence en hauteur. [Volumes neutres](shots/bclaywide0.jpg) · [RIFT](shots/bdensewide0.jpg) |
| [II](https://madec01.github.io/Way/docs/cosmos83/#2) · 28,9342–56,076 | L’Améthyste plonge, l’Auréole se déploie, quatre secteurs relaient les percussions. Les attaches relient les corps aux prises sur la coque. | Lunes sur les flancs, ombres de schiste et organismes au premier plan. | Les lunes s’écartent à l’approche du double Tap. [Volumes](shots/bclaywide1.jpg) · [RIFT](shots/bdensewide1.jpg) |
| [III](https://madec01.github.io/Way/docs/cosmos83/#3) · 56,076–103,864 | Première ouverture, double hélice, présentation de profil, suspension puis traction. Chaque créature passe alternativement derrière et devant. | Deux couronnes de la rosace, éclats de roche. L’axe incliné du gyroscope révèle ses tranches. | Le double Flow de 90,764 à 96,9585 reste au premier plan. [Volumes](shots/bclaywide3.jpg) · [RIFT](shots/bdensewide2.jpg) |
| [IV](https://madec01.github.io/Way/docs/cosmos83/#4) · 103,864–147,968 | Les deux corps se repoussent. La pupille se contracte encore à 104,776, 107,532 et 108,452. Les couches se rejoignent et se ferment. | Trois rangées fracturées, corps sombre sur son revers puis éclairage latéral. | Faisceaux de traction atténués derrière les deux Flow successifs. [Volumes](shots/bclaywide5.jpg) · [RIFT](shots/bdensewide3.jpg) |
| [V](https://madec01.github.io/Way/docs/cosmos83/#5) · 147,968–166,2535 | Éversion de la coque. Le germe avance. L’ouverture continue après le kick de 148,884 et les ourlets se déplient entre 149,802 et 153,478. | Trois étages de calice, fleurs en grappes, diagonale de lumière rose sur indigo. | Les fleurs proches descendent sous l’Améthyste. [Volumes](shots/bclaywide8.jpg) · [RIFT](shots/bdensewide4.jpg) |

Les passages sont des prolongements architecturaux distincts des pièces articulées de l’Œil. Ils ont une origine dans le monde et une épaisseur. Le centre du premier passage est décalé par rapport à la pupille. Les trois seuils de la faille et de la corolle sont décentrés différemment. Chacun passe derrière le point de vue. Les gardes garanties sont des bornes inférieures, sans prétendre mesurer un contact au pixel près. [Sections et intervalles des deux profils](reefs/README.md).

## Fabrication et révisions

- [Scène commune](../../art/cosmos83.blend) · [Œil et fleur](../../art/iris83.blend) · [Les deux corps](../../art/partners83.blend) · [Biomes](../../art/reefs83.blend).
- [Anatomie et animations](iris/README.md) · [Sections](reefs/README.md) · [Instrument par instrument](score/README.md) · [Exports](../../tracks/attraction2) · [Rendu](../../cosmos.js) · [Contrôleur](../../cosmos-motion.js).
- V82 utilisait le monde 5, les arcs périodiques et le sol commun. Dans Classique, voyage.js sélectionne désormais une passe dédiée avant la construction du terrain. Le chemin fixe et les autres modes gardent leur fonctionnement. Dans le banc V82, une percussion sans direction produisait une abscisse non finie. Pour les captures de référence uniquement, le banc rétablit une abscisse nulle. En V83, tunnel.js garantit une direction au halo résiduel et la scène animée évite la surimpression de cet ancien effet. [Incident de référence](perf/incident82.txt).
- Le premier essai laissait les anneaux tangenter le cadre et les réponses locales se perdaient dans les reflets. La reprise recentre le pivot, éclaire la lame activée et attache les fils aux extrémités animées. Le mouvement des lames est plus ample en qualité compacte. [Étude d’isolement](iso.jpg).
- La première intégration gardait les lunes derrière les partenaires. [Avant](shots/acapwide9.jpg) · [Après](shots/jeuwide9.jpg). La deuxième passe leur donne un déplacement latéral et sépare davantage les profondeurs de l’hélice. Les lames traversaient le bourgeon à la fermeture. [Avant](shots/acapwide25.jpg) · [Après](shots/jeuwide25.jpg). Les groupes rétractables rentrent maintenant dans la coque. Le contraste entre la matière froide et la membrane d’or a été relevé.
- Le jardin révélait un dernier masquage en grand format. [Avant](initial.jpg) · [Après](finale.jpg). La grappe voisine descend progressivement de 159 à 162 s. Les images à partir de 159 s ont été recalculées depuis les mêmes horodatages avant encodage.

## Reproduire

Depuis une copie dédiée, suivre d’abord les instructions de [l’export musical](score/README.md), puis des [récifs](reefs/README.md) et des [corps et de la scène témoin](iris/README.md). Les outils recréent les exports présents. Les commandes de contrôle depuis la racine sont les suivantes.

```sh
node --test attraction.test.js
node --test city*.test.js orchestra.test.js
node --test sanctuary.test.js sacred-score.test.js sentinels.test.js
node --test cosmos*.test.js
npm test
```

Pour la vidéo, utiliser Playwright pour Node avec Chromium installé dans /usr/bin, FFmpeg et Python avec NumPy. Servir la racine du jeu en HTTP sur 4683. Le banc charge ses modules à partir de cette origine. Pour le comparatif, servir le commit 01e54e4 sur 4682. Travailler dans un dossier temporaire où Playwright se résout.

```sh
cp docs/cosmos83/run/{plates.cjs,pilot*.js,iris83.*} /tmp/
export LP_NUM_THREADS=2 EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1
node /tmp/plates.cjs 82 cap
node /tmp/plates.cjs b cap
node /tmp/plates.cjs b edge
node /tmp/plates.cjs b dense
node /tmp/plates.cjs b clay
node /tmp/plates.cjs b wall
node /tmp/plates.cjs b movie
(cd /tmp && node plates.cjs p diag)
# Depuis la racine d’une copie, avec les images bmoviewide*.jpg dans le dossier courant
bash docs/cosmos83/run/encode.sh
python3 docs/cosmos83/run/synchronize.py
node docs/cosmos83/run/review.cjs full conjunction rupture bloom
```

Les binaires du premier essai dans run servent exclusivement au diagnostic. Le cache du jeu contient les trois exports finaux, les courbes et le code. Les vidéos, images de contrôle, études et scènes Blender sont hors de la liste d’installation.

## Contrôle après mise en ligne

Depuis la racine du commit publié, lancer `python3 docs/cosmos83/run/deployed.py` pour comparer les octets reçus aux fichiers de travail. Utiliser ensuite le navigateur de recette sur les deux routes publiques avec les mêmes variables Mesa que pour les captures. La lecture de la partie commence depuis la page publique et l’Atelier permet les recherches sur le master. Les planches de relecture [pilote](tests/vp.jpg), [conjonction](tests/cj.jpg), [rupture](tests/rp.jpg) et [fleur](tests/bl.jpg) montrent des images décodées par le navigateur.

```sh
node docs/cosmos83/run/public.cjs https://madec01.github.io/Way/
node docs/cosmos83/run/public.cjs https://madec01.github.io/Way/ -voyage
```

[Relecture intégrale en images](tests/fullcheck.jpg) · 1 image non présentée sur 1 995 pendant la lecture complète à vitesse normale dans Chromium. Le fichier contient les 1 995 images.
