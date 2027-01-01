# RIFT V128 · Sillages

Branche de travail `work/sillages-v128`. Le jeu de départ est `f69cee3`, identique à main lors du dernier contrôle. Le kit lu et exécuté est `df65661`. Aucun déploiement Pages.

## Dans le jeu

Ouvrir la configuration d’un morceau puis le tunnel d’entraînement. Miroir est proposé au départ. Le menu regroupe 30 entrées, dont les variantes historiques et le parcours V127. Le relais vers la bille bleue s’appelle désormais Relais bleu. Le nouveau Relais se joue en continu, avec deux identifiants de contact distincts. Aucune nouvelle bille dans les niveaux.

- Les rails anticipent 4,2 temps. Les fibres sont calculées autour de la trajectoire contrôlée par les tests du kit. Le curseur déporté est désactivé au départ. La traîne conserve les positions des doigts pendant 1,62 s au maximum. Un virage n’emporte plus la trace précédente.
- Les silhouettes libres indiquent le départ et le sens. Chaque pouce est évalué séparément sur quatre temps. Le retour au départ d’un S ne dessine plus un trait transversal. Libre orange conserve sa liberté et sa caméra.
- À 120 BPM les repères du relais sont à 0, 500 et 1 000 ms. La marge de 205 ms entre contacts complète les fenêtres de passage musicales. La demi-vitesse utilise un temps sur deux de la grille du morceau. Le métronome continue sur la grille réelle. Le master reste à sa vitesse originale.
- La reprise d’une phrase guidée suspendue redonne un temps de préparation, sans rejuger les phrases déjà notées. Le redimensionnement adapte les contacts aux nouvelles dimensions.

## Reproduction

Depuis la racine du dépôt avec Node, Playwright et Chromium installés. Les deux scripts de capture ciblent Chromium Linux dans /usr/bin. Le test du kit sert les ressources locales via les routes Playwright pour les environnements où la navigation file est bloquée. Les assertions sont conservées.

```sh
node docs/flow-sillages/build.cjs
node docs/flow-sillages/test-formes.cjs
node docs/flow-sillages/test-atelier.cjs
node offline/cache-index.cjs --check
npm test
python3 -m http.server 8000
```

Dans un autre terminal, exécuter séparément de la suite lourde pour ne pas saturer le processeur pendant les entrées en temps réel.

```sh
node offline/film128.cjs /tmp/validation
node offline/sillages128.cjs /tmp/validation
```

## Preuves et limites

Le kit a réussi 32 tests de formes et 312 parcours simulés, avec quatre dimensions d’écran. Les tests intégrés couvrent entre autres 96, 120 et 140 BPM, les deux vitesses, les deux orientations, la grille irrégulière, les annulations, les gestes incorrects, la reprise et la séparation des contacts. Le parcours V127 à demi-vitesse tient dans chacun des cinq masters proposés.

La vidéo muette Sillages.mp4 montre le canvas d’entraînement sur Final Battle Drop en vitesse normale. Les cercles blancs sont ajoutés uniquement pour indiquer les contacts simulés par Chromium. Le jeu valide les deux pouces sur Miroir, deux relais successifs et un huit décalé de 14 px vers la droite et 15 px vers le haut. Les deux balayages de contrôle échouent. Les verdicts figurent dans contacts.json. La vidéo est réencodée à 30 images/s et ne mesure pas la cadence du moteur.

Le script de mesure injecte séparément les positions de référence à chaque trame dans le moteur. Il ouvre les 30 entrées à demi-vitesse puis vérifie le retour au Classique, pause, reprise, sortie et conservation d’un record témoin. Les captures screen couvrent 320 × 568, 360 × 800, 568 × 320 et 800 × 360. Les captures demo documentent l’ouverture des exercices.

Chromium 156 sous Linux, processeur Intel Xeon Platinum 8573C, quota de quatre processeurs, SwiftShader, profil léger en 390 × 844 avec captures pendant la mesure. Chaque mesure couvre une courte séquence. Le p95 est le 95e centile du temps entre dessins.

| Exercice | Images/s moyennes | p95 en ms |
| --- | ---: | ---: |
| Miroir | 53,6 | 25,8 |
| Relais | 56,0 | 22,0 |
| S | 56,0 | 22,3 |
| Huit | 59,5 | 19,6 |

Les premiers enregistrements sous forte charge ont manqué des gestes. Le pilote de test envoyait les déplacements en attendant chaque accusé de réception et achevait la boucle sur la limite de phrase. La capture retenue envoie les déplacements sans attendre chaque rendu et termine la figure en 3,58 temps. Les seuils de reconnaissance restent les mêmes. Des essais physiques de joueurs sur Android restent nécessaires pour ajuster ces seuils, estimer le confort et mesurer la stabilité à 60 images/s.

Les listes avant.sha256 et apres.sha256 de la livraison sont identiques sur 202 fichiers suivis, dont 99 partitions .rift.json, 24 fichiers audio, 69 autres JSON et 10 fichiers JavaScript. Le moteur de jugement classé et practice.js sont inchangés. Aucun changement de partition, de musique, de clé de stockage ou de calibration.

## Consulter les résultats

[Vidéo à deux pouces](preuves-v128/Sillages.mp4) · [Verdicts](preuves-v128/contacts.json) · [Mesures](preuves-v128/bench.log) · [Empreintes avant](preuves-v128/avant.sha256) · [Empreintes après](preuves-v128/apres.sha256)

![Miroir, sillage au retour, relais et huit](preuves-v128/Apercu.jpg)

[320 × 568](preuves-v128/screen320.jpg) · [360 × 800](preuves-v128/screen360.jpg) · [568 × 320](preuves-v128/screen568.jpg) · [800 × 360](preuves-v128/screen800.jpg)

Le contrôle complémentaire `node offline/check125.cjs http://localhost:8000/` a mesuré un signal pour la musique et le métronome, puis zéro en silence. Il a validé le premier double Libre orange, la pause, la reprise, la rotation et la fermeture du tunnel.

Suite complète du dépôt exécutée avec Node 24.22.3. Les 1 442 tests sont passés, sans échec, annulation ni test ignoré. Index hors ligne vérifié.
