# PILOT • Cockpit musical de Boss 1

[Jouer](https://madec01.github.io/Way/#cockpit) · [Voir le vol extérieur](https://madec01.github.io/Way/#pilot) · [Mettre à jour](https://madec01.github.io/Way/install.html)

## Conception

La main du manche suit les motifs de cordes, de clavier et de synthé. Le second pouce peut répondre sur la percussion. En Accessible les voix se relaient. En Solo la reprise du clavier à 48,31 s et les notes tenues des voix prennent le relais quand les deux mains seraient nécessaires. Le premier Flow débute à 4,4685 s. Les deux résonances à 22,49 s et 122,15 s sont automatiques. Leur accent est jouable.

| Arrangement | Duo | Un pouce | Autres gestes pendant les Flow en Duo |
|---|---:|---:|---:|
| Accessible | 57 | 52 | 0 |
| Normal | 140 | 94 | 14 |
| Expert | 189 | 96 | 42 |
| RIFT | 267 | 106 | 71 |

La trajectoire principale du vol est assistée. Les bâtiments, ponts et tunnels encadrent les manœuvres. Les écarts de trajectoire et les lasers se jugent sur les commandes musicales. Il n'y a pas de pénalité de collision libre contre les bâtiments. L'accélération agit sur le champ de vision, les lumières et les traînées. Les secondes du master fixent la profondeur des structures, même en freinage.

Le rendu utilise le tableau de bord, le volant et les structures Blender de PILOT. [Deck.blend](assets/pilot/Deck.blend) contient les nouvelles commandes articulées. Le script exporte leurs maillages et leurs courbes animées vers `deck-pods.js`. Les deux postes partagent une géométrie. Le joueur voit les gestes sur un calque stable qui utilise les coordonnées de détection. Le mode léger réduit les détails de la ville, les ombres et la résolution du monde en conservant le calque tactile.

## Éditer une variante

Sélectionner Boss 1 dans RIFT, ouvrir l’Atelier et choisir la difficulté. Définir une boucle A–B ou placer la tête de lecture. **Cockpit** reprend cette plage ou les 14 prochaines secondes. Le bleu indique l’intensité de cinq groupes instrumentaux. L’or indique le registre des notes MIDI regroupées par tranches de 100 ms. Les deux rangées inférieures montrent les gestes.

Sélectionner une commande, changer le temps, l’instrument, la main et le type puis appliquer. Pour le Flow, dessiner la trajectoire dans la zone violette. Pour la coupe, 0° pointe à droite et 90° vers le bas. Le verrou protège tous les gestes intersectant la plage. Renseigner les mêmes bornes pour l’enlever. La boucle 3D teste les gestes entièrement compris dans la sélection. Pause puis Atelier ramène à la partition.

Les variantes sont enregistrées localement par empreinte du master, difficulté et disposition. L’export JSON contient la partition, les attributions et les verrous. Le niveau public reste indépendant des essais. Cette première version ne recharge pas les fichiers Cockpit exportés. Les sources audio isolées et le MIDI brut ne sont pas inclus.

## Reproduire et vérifier

Depuis la racine, avec Blender et Node 24, utiliser les commandes suivantes. La régénération musicale demande le fichier d’analyse privé du compositeur. Les partitions publiées permettent d’exécuter les tests sans ce fichier.

```sh
blender -b --factory-startup -P offline/deck-blender.py
node offline/deck.mjs /chemin/prive/Boss1-stems-midi.analysis.json
npm test
node deck-check.cjs https://madec01.github.io/Way/
```

Le test Chromium avec Playwright pilote l’horloge et envoie des événements tactiles sur la surface. Il contrôle les doubles frappes, la pause pendant une phrase, la reprise après rotation, le score final et son stockage. Les tests Node échantillonnent les commandes sur le morceau complet à 30, 60 et 120 Hz. Ces fréquences de simulation ne mesurent pas la cadence du GPU d’un téléphone.

## Mesures V52

- 964 tests Node réussis sur le dépôt. Après le découpage des tunnels en lots séparés, les huit contrôles de géométrie et de capacité ont été relancés avec succès.
- Chromium, horloge contrôlée et gestes simulés, Boss 1 Normal Duo complet avec pause, rotation et reprise du Flow. 140 réussites sur 140.
- Tutoriel en lecture réelle, gestes injectés, Chromium avec SwiftShader en mode léger à 720 × 360. Les 11 gestes passent. Les 446 images sur environ 35,4 s, décompte compris, correspondent à environ 13 images/s sur ce rendu logiciel. Le test ne valide donc pas les objectifs de cadence sur Android.
- Vérification visuelle du vol en portrait et paysage, des tirs et des deux drops. Vérification du verrouillage et du retour de la boucle vers l’Atelier. Le confort des pouces, les vibrations et la latence de sortie sur appareil physique restent à mesurer.
