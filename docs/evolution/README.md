# RIFT Evolution · V121

Dans Jouer, ouvrir la configuration au-dessus du bouton Jouer. Sous Classique, choisir Evolution puis Essayer les gestes. La sélection est locale à la page. Un démarrage ordinaire repart sur Original. Le raccourci [Evolution](https://madec01.github.io/Way/#evolution) charge Final Battle Drop en Normal. Pour découvrir les douze figures en contexte, choisir Expert, Flow Duo, deux pouces, intégrale. Le choix de la main est conservé.

* [Guide instrumental et chronologie](../evolution-music.md)
* [Mesures tactiles et budgets](../evolution-judgement.md)
* [Les 300 arrangements détaillés](arrangements.json.gz)
* [Scores maximaux simulés](score-final.json)

## Périmètre

Le point de départ est e7b69fe, après la refonte du Phénix et le passage des Flow aux quatre directions en V120. Les figures de Final Battle Drop de V118 ne sont plus les courbes exécutées par Original. Le parcours de référence passe par Session puis cardinalFlows. Evolution repart de cette copie et conserve les relais. Elle ajoute son propre jugement, un affichage spécifique et des réactions localisées dans les cinq mondes. Aucun modèle ou stem supplémentaire à télécharger. Mind ne figure pas dans le catalogue Classique.

Dans Evolution chaque accord donne une seule note, chaque attaque de Pulse et Bounce une note. Le compteur de préparation donne le nombre de gestes notés, les catégories de base indiquent leur famille. Les résultats, le meilleur score et son fantôme utilisent la clé rift.evolution.v1 avec morceau, arrangement, zones, nombre de Flow, main et durée. Le profil de progression historique ne reçoit aucun point Evolution. Les sessions de l’Atelier et Mix gardent leur fonctionnement initial.

## Vérification

Depuis la racine du dépôt, sous Node 24, avec Chromium, Playwright et FFmpeg installés pour les preuves graphiques. Les scripts Chromium utilisent un serveur local avec la racine du dépôt comme racine HTTP. Utiliser un affichage X11 pour Chromium sur Linux.

```sh
npm test
node offline/cache-index.cjs --check
sha256sum -c docs/evolution/original.before
node offline/original121.mjs /tmp/after
cmp /tmp/after.sha256 docs/evolution/before.sha256
node offline/evolution-proof.js >/tmp/scores.json
node offline/map-evolution.mjs >/tmp/arrangements.json
git worktree add --detach /tmp/base120 e7b69fe
node offline/verify121.cjs /tmp/base120 /tmp/migration.json
mkdir -p /tmp/lesson121 /tmp/proof
node offline/school121.cjs http://localhost:4798/ /tmp/proof video
node offline/bench121.cjs http://localhost:4798/ /tmp/bench.json
EXPERT=1 node offline/capture121.cjs /tmp/film121 12
bash offline/media121.sh
```

Le manifeste original.before recense les données de pistes du dépôt ainsi que les modules de composition et de synchronisation protégés. original.after répète la même opération. Les deux fichiers .sha256 portent sur le flux JSONL décompressé, calculé sur le même corpus de contacts dans la V120 et la V121. Les exports compressés contiennent les positions, horaires, courbes, identifiants des relais, scores et combos de chaque configuration.

Les captures utilisent un pas de temps imposé pour conserver les instants du master, avec des contacts synthétiques. La vidéo complète assemble les couches du jeu et reproduit le score et la consigne au-dessus des images. Le film des exercices recadre le canevas avec son titre et sa consigne. Les mesures de performance utilisent l’horloge Web Audio en temps réel, sans encodage vidéo. Elles ne mesurent ni un téléphone physique ni le confort des pouces.
