# Liste de suivi et preuves

États employés au niveau du contrôle. **Partiel** délimite la portée de l’essai. Les contrôles techniques du moteur et les appréciations artistiques sont séparés.

| Section | État | Changement ou invariant | Vérification |
|---|---|---|---|
| 02.1 | validé | main · V76 6c4f0d9 en copie détachée, V77 59c75c4 préservée | [Référence](https://github.com/Madec01/Way/tree/6c4f0d9) et [départ](https://github.com/Madec01/Way/tree/59c75c4) |
| 02.2, 02.4 | validé | Inventaire avant écriture des 481 fichiers. Les 468 fichiers hors périmètre graphique et livraison sont comparés, y compris sources musicales et arrangements | [Inventaire](inventory), [avant](avant.sha256), [après](apres.sha256) et [contrôle](integrite.txt) |
| 02.3, 02.5 | validé | Configurations effectives, points des rubans, entrées rejouées, résultats et clés. Profil jetable | [Méthode](integrite.md) et [données](integrite.zip) |
| 02.6 | validé | Aucune entrée, fenêtre, couleur ou projection modifiée. Passage des notes en lecture au décor dans tunnel.js | [Diff depuis la V77](https://github.com/Madec01/Way/compare/59c75c4...main), [tests](post-all) |
| 03 | validé | Inventaire des scènes Atlas, sanctuaire et clips. Audit des modules Blender et du chargement. Mesures et prises de référence | [Inspection](inspection76), [suite initiale](ref-all), [mesures](mesures.md), [comparateur](index.html) |
| 04.1 | validé | Plan, coupe et plafond de la crypte à la plateforme, premier plan sculpté et arrière-plan de citadelles. Suppression du plan infini de la V76 en 3D mobile | [Volumes neutres](volumes.jpg), [implantation](../../precinct.js), [construction](../../offline/precinct-art.py) |
| 04.2 | partiel | Raccords, occultation, dégagement des deux profils. Échantillonnage des sommets proches du passage tous les 250 ms, hors portes et modèles lointains. L’analyse ne prouve pas l’absence de tout chevauchement entre solides | [Distances](volumes.jsonl), [calcul](volumes.mjs), [seuils](seuils.mp4) |
| 05 | validé | Porteurs couronnés, reliefs allongés, colosses anguleux, oracles, masques mécaniques et reliques. Supports et pauses sans figures | [Sources](../../offline/faces-art.py), [études en jeu](sculptures.jpg), [tests](../../precinct.test.js) |
| 06.I | validé | Réveil, premiers yeux et Flow à 16 s | [Crypte](78capwide0.jpg), [ruban](78capportrait1.jpg) |
| 06.II | validé | Voix distinctes, oracles, porteurs, lancettes, rosace puis retrait | [Nef](78capwide2.jpg), [coupole](78capwide3.jpg) |
| 06.III | validé | Pont, niveaux suspendus et deux passes d’ibis | [Première](78capwide4.jpg), [seconde](78capwide5.jpg) |
| 06.IV | validé | Silence sans porte, dislocation, rosace éclipsée puis recomposition | [150 s](78capwide6.jpg), [166 s](78capwide7.jpg), [transition](seuils.mp4) |
| 06.V | validé | Ouverture vers la cour périphérique, porte intermédiaire, repos et dernier tableau | [Cour](78capwide8.jpg), [respiration](78capwide9.jpg), [approche](78capwide10.jpg) |
| 07 | validé | Un seul titan, de la fermeture à la pose finale. Torse, bras, récepteurs, épaules, ailes et orbites à course différenciée | [Source](../../offline/titan-art.py), [conduite](README.md), [final continu](titan.mp4), [portrait](78capportrait13.jpg) |
| 08 | validé | Scène réouverte, matrices locales comparées, export répété à partir des sources, clips, parents, indices et modèles allégés | [Vérification Blender](inspection78), [sortie](rebuilt), [empreintes de reconstruction](cleanlog), [tests](post-tests) |
| 09 | validé | Horloge absolue, six vols, expressions gauche et droite, phases des instruments, repositionnement du moniteur | [Conduite](README.md), [contrôleur](../../sanctuary.js), [repositionnements](smoke.json) |
| 10 | partiel | Matières, émission, exposition des zones de frappe, quatre valeurs d’éclat, variantes de caméra et secours. Appréciation visuelle sur écran émulé | [Éclats](eclats.jpg), [lecture Quad](quad.jpg), [réglages](smoke.json) |
| 11 | partiel | Profil courant, allégé et adaptatif, trois sessions simultanées par version. Rendu logiciel. Temps GPU et mémoire native non vérifiés | [Mesures](mesures.md), [intervalles](mesures.csv), [ressources](resources.json) |
| 11 · téléphone | non vérifié | Fluidité Android sur appareil réel non vérifiée | Aucun appareil relié |
| 12.1 | validé | Deux commandes de recette et tests additionnels | [Initial ciblé](ref-tests), [initial complet](ref-all), [final ciblé](post-tests), [final complet](post-all) |
| 12.2 | validé | Deux orientations, images installées et seuils, versions avant et après, forte densité | [Comparateur](index.html), [densité par variante](density.json), [transitions](seuils.mp4), [final](titan.mp4) |
| 12.3 | validé | Modes, allers-retours entre titres, contrôle Atelier, profils de secours et réseaux | [Scénarios](smoke.json), [mise à jour](sw78.json) |
| 13.1–3 | validé | Livraison graphique V78, cache indépendant des records, hors ligne, installation neuve et mise à jour après fermeture | [Service worker](../../sw.js), [contrôles](sw78.json) |
| 13.4–5 | non vérifié | Déploiement puis visite après la clôture du présent document | Le compte rendu de livraison donne le commit et le résultat de la visite publique. |

## Détail des contrôles

- **Validé · 02**. Le [rapport des 270 lancements](integrite.md) utilise les arrangements produits par le lecteur. Les 332 gestes et 266 gestes Solo du fichier Normal de l’édition 66 ne sont pas les totaux de l’édition 69 effectivement chargée. Les rapports V77 et V78 incluent les deux autres titres de l’accueil.
- **Partiel · 04 et 10**. Deux lois de déplacement et treize familles de volumes vérifiées dans la zone de passage. La plus petite distance à l’axe parmi les sommets échantillonnés est de 2,284 unités. La [planche d’éclairage](eclats.jpg) et les [moyennes RVB](photometrie.txt) suivent le tiers supérieur de la nef et du final. La perception sur une dalle de téléphone dépend de sa luminosité et de son contraste.
- **Validé · 08–09**. Les deux exports propres produisent les mêmes empreintes. Les contrôles de pose, de fin d’animation, de retour arrière et de lecture à fréquences simulées font partie des [tests de structure](../../precinct.test.js) et de [répétabilité](../../sanctuary.test.js). Les comparaisons de pauses et de recherche portent sur l’état de la scène, sans exiger une égalité binaire des pixels du halo.
- **Partiel · 11**. Le test de sortie a révélé une rétention des deux tampons de la géométrie Atlas, de son VAO et du programme de secours. Après correction, les [quatre cycles](resources.json) retrouvent 14 tampons, 12 VAO et 5 programmes sur les autres morceaux, 63, 59 et 8 sur Final Battle Drop. Aucune erreur WebGL relevée. Cela ne permet pas de borner toute la mémoire native du navigateur.
- **Validé · 12**. Les images des seuils, du silence et du final ont été calculées séparément des mesures. La version allégée conserve la hiérarchie des articulations. Les tests de recettes logiques et les images de référence ne mesurent pas la latence du doigt.

- **Validé · 12.3**. [Parcours dans le navigateur local](visite.txt) avec 4,2 s de retard réseau ajouté sur le binaire, partie, pause, reprise, retour, Atelier et comparateur. Les nombres dans le journal sont les tailles des listes d’indices envoyées aux appels instanciés WebGL. [Partie](localplay.jpg), [16 s](local16.jpg), [75 s](local75.jpg), [115 s](local115.jpg), [150 s](local150.jpg), [194,248 s](local194.248.jpg), [223,81 s](local223.81.jpg), [233 s](local233.jpg), [243 s](local243.jpg), [comparateur](localgallery.jpg).

## Contre-visite de la V78

- **Validé · 13.4–5 sur la première publication**. [Déploiement 0ecd298](https://github.com/Madec01/Way/actions/runs/52811236564). Le jeu et les vidéos ont été servis et contrôlés. Le double accès au même instant dans le moniteur a fait apparaître un fond noir intermittent. La présentation de l’image WebGL pouvait vider le tampon avant la copie suivante.
- **Validé · correctif en local**. Le moniteur de Final Battle Drop redessine le décor au même temps et le jeu conserve sa cadence habituelle. Les huit captures locales ci-dessus ont été reprises en répétant chaque position après 450 ms avec [ce test](settled.cjs). [Installation et mise à jour V76](sw78.json) et [migration depuis le premier déploiement V78](patch.json). Le cache de maintenance est way-run-78.1 et le numéro affiché reste V78. Le résultat de la contre-visite publique du correctif accompagne la livraison.
