# RIFT V89 · Deux partitions visuelles

[Comparer les séquences en mouvement](https://madec01.github.io/Way/docs/duet89/) · [Attraction 2](https://madec01.github.io/Way/#attraction2) · [Boss 1](https://madec01.github.io/Way/#boss1)

## L’Œil cosmique

![Globe, sclérotique et pupille au repos puis en contraction](contraction.jpg)

Le premier essai agrandissait un iris mécanique. En jeu, la couronne se lisait comme une fleur et le centre comme un trou. La reprise ajoute un globe Blender indépendant, une sclérotique veinée, un stroma en relief, une collerette, des reflets, un sphincter et deux paupières charnues. Le globe suit partiellement l’orbite et le regard suit les phrases. Les éléments fractals et les plaques se déploient derrière lui. La floraison finale découvre à nouveau le globe.

[Anatomie et table des sources](iris.md) · [Créatures](ballet.md) · [Revue des volumes](blind-eye.md) · [Double frappe à 24 i/s](attraction2-detail.mp4)

[Comparaison](attraction2.jpg) à 40, 52, 70, 107 et 151 s, V88 à gauche. [Portrait RIFT](attraction2-portrait.jpg). Pour les cinq phases, voir aussi 5, 40, 64, 112 et 151 s de la traversée. Entre 67 et 78, 102 et 110 puis 151 et 157 s, les lyres s’effacent vers les bords. La correction de l’orbite à 69,8–71,37 s sépare mieux les silhouettes. À 44, 75,5 et 81,3 s, une aile passe encore brièvement devant l’œil. Les notes restent au premier plan.

## Orphéon

[Table des instruments](orch.md) · [Positions et poses des 35 entrées](contacts.json) · [Revue à l’aveugle](blind-city.md) · [Pont à 24 i/s](boss1-detail.mp4)

[Comparaison](boss1.jpg) à 20, 40, 70, 100 et 125 s. [Portrait RIFT](boss1-portrait.jpg). Les supports du pont sortaient du champ sur la V88. Un premier placement à 6–8 unités laissait les nouveaux musiciens derrière les piliers. Deux rails de service amènent maintenant les pupitres de profil au premier plan. La taille et la distance varient avec la perspective. Le premier couple de percussionnistes se répond vers 53–60 s. À 69–72 s, les deux automates alternent à portée de vue entre les arches. À 92–115 s, les turbines cachaient le chef. Son portique s’avance progressivement, se centre à travers les turbines puis reprend sa place sur la voie à l’approche du passage sous le bras. La première revue muette précède cette dernière correction de placement.

Le Maestro utilise les repères de city-score et les relais de 125,86 et 129,53 s. Le regard prépare une entrée sur 2,91 s, le sternum pivote, le bras accélère à −370 ms et atteint la pose 0,8 sur le départ. Retour du poignet en 670 ms. La seconde main garde la tenue précédente. Les réponses se basent sur les instruments présents. À 122,15 s, les percussionnistes sont en vue. Le lourd attend son entrée à 125,86 s. Pas de pavillon actif ajouté sur cette séquence. Sous les toits, la basse, les percussions puis la lyre reprennent le mouvement. Les regards et la sélection des pupitres sont mis en scène manuellement. Aucun changement de geste du joueur ne pilote les nouvelles poses.

## Contrôle musical

| Source et instant du master | Contrôle d'articulation | Écart | Observation |
|---|---|---|---|
| Drums 58,602 et 58,82946 | Sphincter, rayon 0,83 vers 0,31 | 0 ms sur les poses, −18,7 et +3,9 ms sur les images 14 et 20 du détail | Deux fermetures distinctes, réouverture entre elles |
| Synth 97,08019 | Attaque conjointe de plusieurs secteurs, puis frondes | 0 puis +52 ms programmés | Accord derrière le globe, lecture individuelle partielle |
| Percussion 103,38175 | Plaques et tension des attaches | maximum commandé à 0 ms | Rupture à 103,864 |
| Cordes 74,3697 | Doigt mis en tension dès −140 ms, relâchement sur la note | 0 ms programmé | Lyre à gauche, flexion fine peu lisible |
| Clavier 42,7653 | Accord sur leviers distincts, préparation à −50 ms | 0 ms de départ | Sur le balcon droit, pas de preuve visuelle touche par touche |
| Basse 39,3018 | Transmission de chambre en chambre | 0, +72, +144 ms | Façade gauche |
| Cuivres 79,0098 | Soufflet, pression, retour | −320 ms, 0, fin +450 ms | Pavillon droit |
| Grave 69,55 et percussion 70,23 | Contacts sur les deux peaux | 0 ms sur maillage, −8,3 et +20 ms aux images 13 et 30 | Rebonds visibles à gauche et à droite |
| Chef 122,15 | Préparation 119,48, accent 122,15 et repos 122,82 | 0 ms de pose | Chef visible entre les pupitres |

Les écarts programmés sont relatifs aux données alignées, sans mesure de retard matériel. Les décomptes de la V88 concernaient plusieurs couches de détection. Les 53 kicks de l’Œil passent à 231 contractions, les 11 accents de percussion restent distincts. Les 1 767 événements de synthé sont répartis en sept secteurs. Les 127 grosses caisses d’Orphéon et les 218 autres coups pilotent deux automates distincts. Les 217 notes de clavier à hauteur exploitable commandent 25 touches, les 50 autres attaques le sommier. Les commandements hors champ ne sont pas comptés comme des gestes vus. Le fichier contacts indique événements disponibles, fenêtre d’entrée, attaques sur le rail, attaques après stabilisation, pose témoin, centre projeté, vitesse et taille nominale de six unités à caméra neutre. Ce calcul ne soustrait pas les occlusions pixel par pixel. Les volumes, poses et revues par agents complètent ce contrôle. Toutes les hauteurs et tous les contacts ne sont pas individuellement discernables sur téléphone.

## Intégrité et limites

- Base propre main V88 a0d22561d249445434d5d68512c828e2134ed217. [Avant](before.txt), [après](after.txt), [écarts](delta.txt). Inventaire complet hors ce dossier de preuves. Cinq fichiers existants modifiés, aucun retiré. Le seul changement de rendu partagé initialise WebGL pour l’Atelier ouvert directement sur ces deux univers. Sans cette correction le premier test de retour arrière utilisait un fond de secours et donnait deux empreintes différentes.
- [Gestes V88](gestures88.json) et [V89](gestures89.json) identiques octet par octet. 15 combinaisons morceau et difficulté, chacune avec 18 cas, dont Solo, Duo et variantes. Contrôle du chargement, de l'ordre des événements, des relectures, scores, éditions et clés après rechargement. Master et partitions inchangés. Aucun stem ni MIDI brut ajouté.
- [1 115 tests](finaltest.log) et [retours Atelier](seek.json). Même image à 58,602 s après trois déplacements, nombres de ressources WebGL stables sur les deux derniers cycles Boss 1, Final Battle, Zen et Attraction. Pour ces cycles les autres mondes utilisent des données de prévisualisation communes. La lecture d’un morceau caché au catalogue n’a pas été testée. [Migration V88 vers V89](migrationfinal.log), panne simulée du téléchargement suivant, redémarrage hors ligne et témoin local conservé.
- [Performances](perf.md). Les durées sur GPU logiciel dépassent largement le budget et augmentent par rapport à V88. Les deux attentes Boss ont expiré après la dernière image, le programme de contrôle surveillait le hash que le jeu efface. Les traces atteignent néanmoins 147,46 s ou davantage et les 1 347 opérations prévues. Les passes réelles automatisées sous charge ne servent pas à comparer les scores. Le test déterministe séparé le fait. Le GPU mobile, la chauffe et le ressenti tactile restent à mesurer.
- Les traversées sont des rendus hors ligne du moteur WebGL avec les vraies notes Normal Quad, maintiens simulés, HUD de contrôle simplifié et master encodé en AAC pour la vidéo. La vue grise présente les fenêtres consécutives de 20 s à 6 i/s, la couleur le morceau entier à 8 i/s. Les plans de détail sont à 24 i/s. Les captures de l’interface réelle et du moniteur de l’Atelier figurent dans run. Inspection par séquences d’images et contrôles chiffrés, sans écoute humaine ni visionnage humain à vitesse normale. Ces fichiers restent hors cache du jeu.

## Reproduction

Avec Blender 4.3.2, Node 24, Playwright, Chromium, Mesa, FFmpeg et ImageMagick, depuis la racine du dépôt. Les commandes de dérivation facultatives à partir des pistes privées sont dans les fiches des instruments.

```sh
for rig in iris89-blender globe89-blender partners89-blender orch89-blender maestro89; do
  blender -b -t 1 --python-exit-code 1 -P offline/$rig.py -- "$PWD"
done
npm test
node docs/duet89/run/contacts.mjs
git worktree add --detach ../ref88 a0d22561
CPU_ONLY=1 node docs/cosmos83/perf/actual.cjs . ../check.json
cmp ../check.json docs/duet89/gestures88.json
node docs/duet89/run/update.cjs
export EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=1
node docs/duet89/run/seek.cjs
TRACK=attraction2 node docs/duet89/run/public.cjs
```

Pour les vidéos, servir ref88 sur 4788 et la version courante sur 4789. Copier les scripts de run dans un dossier voisin a89. Y lancer `bash pair 88 before wide 1`, `bash pair 89 clay wide 6`, `bash pair 89 movie wide 8` et `bash movies`. Les mesures en jeu utilisent `bash bench 88` puis `bash bench 89`. Le script proof.py reprend les trames et mesures de ce dossier.
