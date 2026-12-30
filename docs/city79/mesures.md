# Temps de rendu • Boss 1
Chromium 156 sous Linux x86-64, ANGLE Vulkan SwiftShader sur CPU, Xeon Platinum 8573C, quatre processeurs, sans GPU physique exposé. **Fluidité Android sur appareil réel non vérifiée**.

Trois navigateurs isolés lancés ensemble pour chaque version avec la suite de tests Node en parallèle. Ils se partagent la machine. Aucune capture pendant les mesures. Boss 1 complet, MP3 décodé en Web Audio, Normal Quad (177 gestes), caméra douce et réaction normale. Départ tactile sans intervention ultérieure. Le profil courant 568 × 320 désactive le déclassement par paceFrame, le profil compact 320 × 568 le préactive, le troisième laisse le jeu décider en 320 × 568. La résolution interne reste adaptative. [Harnais](real.cjs) et [détail par fenêtre, seuils et mémoire](mesures.csv). Ligne globale jusqu’au dernier appel, première mesure sans intervalle exclue.

Profil | Version | Images/s | p50 / p95 / p99 ms | Rendu médian ms | Triangles moyens | Appels moyens | Pixels internes
---|---|---:|---|---:|---:|---:|---
3D · paysage | 77 | 0.78 | 1218/1877/2328 | 14.1 | 90166 | 8.5 | 568×320
3D · paysage | étude | 0.58 | 1534/2990/4412 | 1489.1 | 85026 | 14.9 | 568×320
3D · paysage | 79 | 0.67 | 1440/2298/4183 | 1383.9 | 67717 | 13.1 | 568×320
3D allégée · portrait | 77 | 0.6 | 1604/2439/2832 | 1538.1 | 67875 | 7.4 | 251×446
3D allégée · portrait | étude | 0.45 | 2009/3631/6556 | 1971.9 | 60474 | 13.6 | 251×446
3D allégée · portrait | 79 | 0.51 | 1783/2916/11756 | 1692.8 | 51196 | 11.8 | 251×446
Adaptatif · portrait | 77 | 0.65 | 1447/2413/3548 | 1071.2 | 67838 | 7.5 | 320×568 / 251×446
Adaptatif · portrait | étude | 0.42 | 2266/4083/10580 | 2156.3 | 60015 | 13.4 | 320×568 / 251×446
Adaptatif · portrait | 79 | 0.47 | 1844/3020/13600 | 1780.8 | 52579 | 11.9 | 320×568 / 251×446

Les fichiers play*.json et draft*.json consignent dans l’ordre temps maître, intervalle, durée JS de render y compris attente du pilote, triangles, appels de dessin, largeur, hauteur, tas JS estimé, durée maximale d’appel compilation/liaison et nombre de gestes. Les durées GPU, mémoire du pilote, compilation asynchrone et thermiques restent inconnues. Fenêtres autour des deux drops, du pont, de l’entrée au cœur et du passage. Trop peu d’images par fenêtre pour extrapoler à un écran 60 Hz.

La première étude soumettait même des modules noyés dans le brouillard. Reprise avec silhouettes simplifiées à distance, élimination des groupes avant pose et retrait d’un socle en double. Les changements de complexité sont mesurables. Le coût exact de chaque primitive ne l’est pas ici. L’objectif de 16,67 ms reste hors d’atteinte sur cette machine logicielle.

## Coût du dessin des groupes articulés

Seconde expérience courte, un navigateur à la fois, sans la suite Node. Instrumentation de [cost.cjs](cost.cjs) sur sept passages à 568 × 320. Deux images avec soumission des lots de modèles et deux avec appels neutralisés, en ordre alterné à ±40 ms. Les transformations CPU, le ciel, les gestes et le reste de la chaîne sont toujours calculés. Lecture bloquante d’un pixel pour finir le travail envoyé. Les colonnes JSON donnent instant, soumission activée, durée de soumission JS, temps total jusqu’à lecture, triangles, appels et erreur WebGL. Ce test inclut les attentes du navigateur, sans isoler finement les composantes du GPU.

Référence | Médiane sans dessin articulé | Médiane complète | Différence des médianes
---|---:|---:|---:
[V77](cost77.json) | 223.1 ms | 391.8 ms | 168.7 ms
[V79](cost79.json) | 135.2 ms | 466.2 ms | 331.0 ms

La soumission des lots de modèles est le point coûteux sur ce moteur logiciel. La candidate allège le ciel et supprime le dessin séparé de l’ancienne chaussée. Ses mécanismes demandent plus d’appels, même avec moins de triangles. La différence de médianes comprend rasterisation, transformations, overdraw et attentes de lecture. Elle ne permet pas de chiffrer une seule de ces causes indépendamment. Le démarrage reste le point le plus lent avec trois navigateurs simultanés. La préparation anticipe la création des programmes et des buffers mais le pilote peut encore compiler au premier dessin.
