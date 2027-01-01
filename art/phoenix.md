# My Boy · Les plumes d'obsidienne

Depuis la racine du dépôt avec Blender 4.3.2 et Node 24, sans extension ni ressource externe

```sh
blender -t 2 -b -P art/phoenix.py
node --test phoenix119.test.js
```

Le script reconstruit `art/phoenix.blend`, `tracks/myboy/phoenix.bin` et
`tracks/myboy/phoenix-lite.bin`. La scène juxtapose deux ateliers,
à X = 0 pour la définition normale et X = −30 pour l'allégée.
Les personnages sont espacés de 23 m en profondeur. La caméra
vise le premier profil détaillé. Les matériaux emploient l'attribut
de couleur Fire, dont le canal alpha représente la chaleur du métal.

Dans l'éditeur d'actions, choisir l'armature Mother.Rig. Beat est
la boucle de vol initialement active. Les autres actions sont conservées
via leur utilisateur fictif. Elles couvrent 121 images et représentent
des gestes élémentaires superposables. Le script produit et relit les
courbes de Blender aux clés avant export. Les retouches destinées à une
nouvelle fabrication sont à reporter dans pose() ou les fonctions de
modélisation du script.

La mère possède 94 os et 17 actions. La version normale compte
28 176 triangles, l'allégée 8 676. Les plumes sont des lames nervurées en
volume attachées par groupes rigides. Les rotations sont additives dans le
repère local. Les translations de la scène, les signes et les axes des
courbes sont convertis entre Blender (+Z haut) et Three (+Y haut). Le
fichier binaire contient une entête JSON avec les pivots, la hiérarchie,
les pistes de chaque clip et les échantillons de contrôle, puis les
sommets et indices. Chaque sommet porte une couleur, sa chaleur et son os.

Le geste Riff déphase la poitrine, la gorge, la nuque et le crâne.
Le bec prend l'accent avant le retour de la crête. Les appels du chant
restent indépendants. Les ancrages sont les pivots des coudes. La
dispersion commence par les plumes de la queue et finit par la tête.
Wings fournit les deux ailes du joueur et Plume représente le motif
asymétrique du solo. Eye est la paupière enchâssée dans la roche.
Simulacrum reprend le corps allégé pour le reflet autonome du lac.
Ember est le gabarit d'oiseau lointain destiné à l'instanciation.
Glider est une silhouette projetée de 68 triangles, réutilisée pour les
deux ombres afin de limiter les couches transparentes.

À l'image 46 du battement d'ailes, le script conserve huit sommets
issus du maillage déformé réellement évalué par Blender. Le test compare
les mêmes sommets après déformation par la peau Three.js dans les deux
profils, avec une tolérance de 0,2 mm. Il teste aussi la répétabilité
après une recherche, l'ancrage des ailes, la fermeture du bec,
la dispersion et la libération des géométries.
