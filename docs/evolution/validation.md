# RIFT Evolution · contrôle V121

La V120 e7b69fe sert de référence. Les tests Node passent de 1 314 à 1 341, sans échec, exclusion ou annulation. Les 189 empreintes et les deux exports canoniques des 300 sessions Original concordent. Les couches de musique, la calibration et les clés de record historiques sont conservées.

Le pilote Final Battle Drop en Expert, Quad, Flow Duo, a atteint 392 000 points et une série de 392 en capture contrôlée. L’écran de résultat indique S+. Le retour à Original indique « Aucun record » sur le profil de test. Le fantôme de la partie se trouve sous ghost37.rift.evolution.v1.finalbattle.expert.quad.pair.0.full. Les deux failles sont préparées dès 61,008 et 181,008 s. Les départs attendus sont 63,658 et 183,658 s. La vidéo est un rendu à 12 images par seconde avec le master réencodé en AAC. Le film des exercices, silencieux, est à 20 images par seconde.

Les 24 essais par événements PointerEvent synthétiques dans la fenêtre d’apprentissage (720 × 480 et 320 × 680) ont obtenu le maximum sans écrire de record. Les 900 simulations de partition ont atteint les maxima calculés. Ce contrôle vérifie la faisabilité logique et la cohérence du jugement. Il ne prouve pas qu’un humain peut toujours rejoindre le repère suivant. Les tests de gestes incorrects, pertes de contact et changements de cadence sont décrits dans evolution-judgement.md. Les tableaux musicaux et les choix de simplification sont détaillés dans evolution-music.md.

Les captures dans les cinq univers montrent les prises et ouvertures. J’ai retiré un chiffre superposé aux points d’appui et la répétition de la consigne à mi-écran. Les captures montrent aussi que des cibles ordinaires en approche peuvent coexister avec la fin d’une figure en Expert. Ces passages méritent un essai à deux pouces.

## Performances

Chromium 156 sous Linux, viewport tactile 720 × 360, Mesa logiciel, 2D accélérée désactivée. Temps réels mesurés entre images en millisecondes avec l’horloge Web Audio. Lecture Expert avec entrées programmées sur les mêmes plages pour les deux variantes. Wave couvre 48–54 s, Breach 60–64,9 s et Magnétique 64,9–69 s. Les noms désignent une fenêtre de comparaison, Original conserve sa propre partition. Le premier passage Éco Original a coïncidé avec FFmpeg et a été refait isolément. Le tableau utilise cette seconde mesure. Aucun enregistrement vidéo pendant les mesures retenues.

| Profil | Variante | Passage | Images | Médiane ms | P95 ms | Pic ms | Pic tas JS (Mo) |
|---|---|---|---:|---:|---:|---:|---:|
| lite | original | Wave | 143 | 41.2 | 56.4 | 104.4 | 37 |
| lite | original | Breach | 81 | 59.5 | 88.2 | 99.4 | 37 |
| lite | original | Magnétique | 73 | 53.6 | 79.5 | 131.7 | 37 |
| lite | evolution | Wave | 99 | 58 | 108.1 | 148.6 | 51 |
| lite | evolution | Breach | 101 | 46.5 | 63.4 | 90.6 | 51 |
| lite | evolution | Magnétique | 93 | 41.3 | 60.9 | 111.4 | 51 |
| standard | original | Wave | 73 | 78.4 | 167 | 224.1 | 54 |
| standard | original | Breach | 46 | 102.2 | 154.3 | 238.5 | 54 |
| standard | original | Magnétique | 35 | 110.5 | 163.2 | 239.3 | 54 |
| standard | evolution | Wave | 55 | 102.9 | 189.8 | 275.1 | 60 |
| standard | evolution | Breach | 44 | 106.9 | 153.7 | 224.5 | 60 |
| standard | evolution | Magnétique | 39 | 99.6 | 246.8 | 266.6 | 60 |

Les 16,7 ms par image nécessaires à 60 FPS ne sont pas atteintes de façon stable sur cette machine logicielle. La mémoire indiquée est le maximum du tas JS de tout le passage, hors buffers GPU. Les profils activent les réglages graphiques du jeu. La lecture audio et les simulations à cadence variable ne constituent pas une mesure de la fréquence d’affichage Android. Aucun téléphone physique, casque Bluetooth ou vibration matérielle n’a été testé.

## Installation

Le test PWA sur serveur de contrôle remplace la V120 par la V121 sur la même origine, vérifie le record et les deux décalages, puis ouvre une nouvelle installation. Il vérifie la pause et la reprise, le retour à Original, le redémarrage hors connexion, les douze exercices et le lancement de Boss 1 en Evolution.
