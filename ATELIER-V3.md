# RIFT V40 • Créer un niveau dans l’Atelier V3

## Première session

1. Choisir le morceau puis ouvrir **Atelier**. Avec le master seul, les huit titres intégrés disposent déjà de leur analyse. Pour une nouvelle composition, importer le master exact. Garder la même version du fichier pour les échanges.
2. Dans **Tempo et moments**, caler le premier temps et vérifier le métronome en début et en fin de morceau. En cas de changement de métrique ou de tempo, ajouter un segment. Pour un jeu plus libre, utiliser les battements détectés quand ils sont disponibles. La calibration du téléphone est indépendante.
3. Délimiter une phrase avec **A** et **B**. Dans **＋ Pistes**, ajouter une piste et la nommer. Le sélecteur indique la piste éditée. Utiliser **Pistes** pour voir les couches et les formes d’onde. Isoler une piste pour écouter son arrangement. Verrouiller les passages à conserver.
4. Lancer **Prise live**. La variante préserve la prise précédente sur une autre piste. Pour superposer plusieurs instruments, choisir l’ajout. Pour une retouche, choisir le remplacement sur A–B ou par main. Activer la répétition pour refaire le passage avec élan. Retrouver les prises brutes dans **＋ Pistes**.
5. Ouvrir **Corriger**. Sélectionner la source, le mode et au besoin la tolérance. Examiner les écarts de début et de fin, la confiance et les conflits. **Aucun** permet de repartir d’une sélection vide. Cocher uniquement les propositions souhaitées, comparer puis accepter. Contrôler le résultat dans le tunnel.
6. Dans **Versions**, créer un point de restauration avant un changement important. Télécharger régulièrement le **projet complet**. Les données locales peuvent disparaître si le navigateur est réinitialisé.

## Ajouter des instruments

Suivre le [guide des sources](offline/STEMS.md) pour produire localement `stems.analysis.json`. Dans **Sources**, sélectionner ensemble les WAV, MIDI et le JSON d’analyse. Vérifier les rôles et les décalages proposés à l’écoute. Une correction de −125 ms avance la source de 125 ms. Une durée identique ne garantit pas la synchro. Un décalage constant ne corrige pas une dérive.

Les WAV fournissent l’écoute et les formes d’onde. Pour leurs notes et phrases détaillées, charger aussi l’analyse hors ligne. Les fichiers MIDI sont lisibles directement. Rattacher les fichiers audio des pistes pour les réécouter après rechargement. Le jeu reste sur le master.

## Donner une intention

Pour jouer la batterie à gauche et le synthé à droite de 20 à 35 secondes, définir deux règles sur cet intervalle dans **Règles** avec la source et la main correspondantes. Dans **Tempo et moments**, préciser les contraintes des moments clés. Le générateur utilise les champs structurés. Le texte libre transmet les intentions au prochain musicien qui ouvrira le projet.

Dans **Arranger**, comparer une régénération A–B avant de l’appliquer. La déclinaison produit quatre difficultés à deux mains et quatre en Solo en arrière-plan. Tester les résultats et vérifier les avertissements. Relancer la déclinaison après toute modification de la partition de travail.

## Échanger les fichiers

Le projet garde le format de partition v2 avec une extension `studio.version = 3` pour les pistes, prises, sources, règles et arrangements. Les annotations restent dans `musicMap`. Les anciens fichiers v1 sont importables sans preuve d’identité audio. Les v2 vérifient l’empreinte du master.

- Pour retravailler une composition ensemble, envoyer le projet complet. Il contient les gestes bruts, les annotations et des données musicales privées.
- Pour partager seulement le niveau, télécharger la partition active ou une difficulté individuelle. Ouvrir le master compatible avant de réimporter la partition.
- Aucun de ces JSON ne contient de fichier audio. Les points de restauration du navigateur restent locaux.

## Raccourcis

Espace lance ou suspend l’écoute. A et B posent les bornes, L bascule la boucle. Les flèches horizontales déplacent le geste et Suppr le retire. Ctrl ou Cmd avec Z annule, Maj Z rétablit, S sauvegarde.

## Vérification

Depuis la racine, lancer `npm test` puis `node offline/check-studio.mjs` pour contrôler les huit arrangements de chacun des huit titres. Avec l’environnement Python du guide, lancer `python offline/test_stems.py`. Avec Chromium, Playwright et un serveur HTTP local sur le port 4211, lancer `node atelier-v3-check.cjs` puis `node studio-live-check.cjs`. Une autre URL peut être passé en argument.
