# Orphéon · pupitres articulés

Sept modules Blender pour les balcons latéraux. Les masques à ailettes, les contrepoids en cuivre et les visières d’émail reprennent les matériaux des façades. Chaque pupitre dispose de deux maillages et d'une hiérarchie commune aux deux niveaux de détail. Les clips décrivent la course des articulations. Le moteur échantillonne chaque course en fonction du master, sans minuterie locale.

## Sources et décisions

La compilation vérifie l’empreinte SHA-256 du MP3 par rapport à l’analyse privée et à `tracks/boss1/orchestra.json`. Les notes MIDI reprennent le décalage de chaque source. Les attaques des stems de `ensemble.js` sont déjà recalées, en millisecondes. Les frappes de `orchestra.json` sont en centièmes de seconde. La banque exportée `orch89-score.js` contient des commandes mécaniques en secondes. Aucun nouveau son n'est joué.

| Pupitre | Origine et nombre de commandes sur le morceau entier | Repère et geste |
|---|---|---|
| Colosse acier | 127 kicks de la banque percussion | Première frappe à 37,71 s. Deux bras alternés. Levée jusqu’à 400 ms avant contact, retour en 330 ms maximum |
| Colosse vermillon | 218 impacts distincts des kicks | Départ à 22,47 s, soit 20 ms **avant** le repère du premier drop. Levée jusqu’à 290 ms, retour en 240 ms |
| Clavier | 217 notes MIDI, 65 attaques, 25 hauteurs différentes ordonnées. 50 autres attaques sans hauteur de la piste isolée, éloignées de plus de 60 ms des notes | Sommier seul à 35,383 s. Premier accord à 37,2345 s. Contrôler plusieurs touches ensemble à 42,7653 s. Anticipation de 50 ms et relâchement sur 110 ms après la fin des notes |
| Harpe et lyre | 506 fronts de notes MIDI de cordes, répartis en huit registres simultanés. Seuils MIDI 46, 53, 58, 62, 68, 74 et 81 | Dès 4,4685 s. Onglet engagé 140 ms avant la note, corde déviée 105 ms avant. Retour plus vif et vibration plus rapide de la lyre. Les notes simultanées d'un même registre utilisent la plus forte amplitude |
| Basse | 335 gestes issus du MIDI croisé avec la piste isolée et d’attaques supplémentaires | Premier maintien de 0,3646 à 9,505 s. La pression arrive aux étages suivants 72 puis 144 ms plus tard. Détente de 320 ms |
| Tour à cuivres | 116 gestes croisant MIDI et piste isolée | Première tenue de 0,3646 à 2,2083 s. Inspiration sur 320 ms. Douze lèvres articulées et trois pistons engagés sur 72 ms, détente du pavillon sur 450 ms |

Pour les cuivres et la basse, le pic de pression isolée à 25 Hz doit atteindre 13/255 près de la note MIDI. On complète les attaques manquantes avec des gestes sans hauteur, à au moins 65 ms des entrées MIDI. Les codes de pistons sont des répartitions stylisées des hauteurs sur trois poussoirs. Ils ne prétendent pas reproduire un doigté de trompette. Entre 115 et 135 s, aucune entrée de cuivre dans `ensemble.js`. Le croisement MIDI et enveloppe conserve un signal faible à 129,5306 s, pression mécanique de 30 %. Aucune grande ouverture de pavillon sur le drop de 122,15 s.

Ces nombres décrivent le signal disponible pour chaque automate, y compris hors champ. Les créneaux de visibilité sont dans `platforms89.js`. Le chef et les mouvements de la ville emploient leurs propres pistes. Le test de contact ne démontre ni l'absence d'occultation ni le confort sur téléphone.

## Reconstruction et contrôle

À la racine du dépôt, avec Blender 4.3.2, Python 3 et Node.js, pour reconstruire les modèles et contrôler les fichiers publiés :

```sh
blender -b -t 1 --python-exit-code 1 -P offline/orch89-blender.py -- "$PWD"
node --test orch89.test.js
```

La commande facultative `python3 offline/orch89-score.py /chemin/prive/Boss1-stems-midi.analysis.json` reconstruit uniquement la banque de commandes. Elle requiert l'analyse privée du même master.

Lors de la première passe, la décimation modifiait le point inférieur du feutre. La seconde passe sépare les bandes de sa surface pour préserver le vertex de contact des deux maillages. Le test inspecte les positions quantifiées et les matrices réelles du jeu. Pour les deux automates et les deux niveaux de détail, il vérifie le centrage, la distance verticale à la peau à chaque attaque, la levée et le rebond à ±90 ms et l'absence de pénétration supérieure à 0,001 unité sur des échantillons espacés de 10 ms entre −50 et +120 ms.
