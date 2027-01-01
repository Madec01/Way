# RIFT Evolution · jugement tactile

Le fichier `evolution-session.js` reçoit le temps absolu du master déjà corrigé par l’entrée du jeu. Le rendu peut anticiper le geste sans déplacer sa date de jugement. Les coordonnées sont celles de `target` dans `orbs.js` et de `evoTarget` dans `evo.js`, en pixels CSS. Les douze exercices emploient cette même session.

## Budget de partie

Chaque geste vaut au maximum **1 000 points**. Une figure à deux pouces utilise un seul budget, attaché à la moitié gauche, quel que soit l’ordre des contacts. Les deux côtés conservent leur résultat local dans `attempt`. Les accents internes modulent la note de la phrase. Pour Pulse et Bounce, chaque nouvel appui possède son propre budget. Le maximum est calculé dans `prepare()` après les adaptations de la partition et la sélection de l’extrait.

Le moteur arrondit les points une seule fois par geste. Un résultat supérieur ou égal à 60 % prolonge le combo. Un score partiel inférieur à ce seuil rapporte ses points et interrompt le combo. Un geste parfait prolonge aussi la série parfaite. Un accord ne produit qu’un verdict. L’Euphorie reste visuelle dans Evolution. Le multiplicateur et les bonus de série du jeu original restent dans sa propre session.

## Fenêtres et mesures

Les seuils temporels viennent de la difficulté effective de la session. Le moteur applique les coefficients 1, 0,85, 0,60 puis 0 aux trois fenêtres emboîtées.

| Profil effectif | Parfait | Excellent | Limite | Tolérance angulaire |
|---|---:|---:|---:|---:|
| Accessible | ±66 ms | ±126 ms | ±210 ms | 54° |
| Normal | ±55 ms | ±105 ms | ±175 ms | 38° |
| Expert et RIFT | ±42,4 ms | ±81 ms | ±135 ms | 26° |

Pour une nouvelle figure, le pouce part à moins de 1,3 rayon de la cible. Un autre appui ne peut pas utiliser le même identifiant actif. Pour un accord, les deux contacts doivent se chevaucher, même si le navigateur attribue un nouvel identifiant à chaque appui. Les accents successifs d’une même zone expirent au plus tard au milieu de l’intervalle entre deux attaques. Un contact ordinaire garde la logique d’admission d’Original et ses rattrapages.

Le suivi est échantillonné à 120 Hz sur l’horloge du morceau. Entre deux contacts séparés de 80 ms au plus, la position est interpolée. Au-delà, la dernière position est conservée. Une perte de suivi peut donc coûter des points. La précision spatiale des nouvelles figures vaut 100 % jusqu’à 0,49 rayon et décroît jusqu’à zéro à 1,45 rayon. Les accents traversés vibrent au plus une fois par 85 ms, sous réserve du réglage tactile. Les Flow ordinaires consomment les accents disponibles de la partition visuelle au plus une fois par 170 ms.

## Règles des figures

- **Flow Pulse et Vibrato.** L’entrée et la sortie pèsent chacune 15 %. Les 70 % restants dépendent des repères réellement atteints et de la proximité du ruban. Un repère exige au moins 26 % de la distance de son segment en déplacement supplémentaire. Un seul échantillon ne valide pas plusieurs repères. La tolérance spatiale vaut au plus 45 % de l’espacement et 1,1 rayon. Pour les losanges Pulse très rapprochés, elle garde un minimum de 0,55 rayon. Une erreur laisse les prochains repères jouables. Une ligne médiane ne franchit pas les extrêmes du Vibrato.
- **Libre.** La même répartition concerne l’entrée, les cibles ordonnées et la sortie. Seuls les repères et la continuité comptent entre les deux extrémités. La forme du trait est libre.
- **Orbital.** La progression s’obtient par différences angulaires signées et déroulées. Les petits retours se compensent. Le passage dans les 32 % centraux du rayon attendu, un tour inversé, moins de 65 % de l’angle demandé ou moins de 40 % de suivi invalident la figure. La progression angulaire rapporte son maximum dès 93 % si le rayon et le rythme ont été respectés.
- **Magnétique et Wave.** Chaque côté suit ses propres repères. La moyenne des deux exécutions est pondérée par la synchronisation des sorties (30 %) et des repères (70 %), y compris la différence entre séparation réelle et prévue. Une main absente ou immobile empêche la validation. Le mode à un seul doigt évalue exclusivement le trajet joué.
- **Cross.** Les deux coupes mesurent l’angle et l’instant interpolé du franchissement du seuil tactile, au minimum 14 pixels ou 4,5 % du petit côté. Le geste doit franchir le seuil en 320 ms. Le décalage entre les deux franchissements pondère la moyenne.
- **Pulse et Bounce.** Un nouvel appui après relâchement est nécessaire pour chaque attaque. Aucun mouvement pendant le maintien ne remplace un nouvel appui. Les rendez-vous d’après une erreur gardent leur horaire.
- **Charge.** L’entrée pèse 15 %, le maintien 20 % et la libération 65 %. Une sortie hors fenêtre, un maintien inférieur à 55 % de couverture ou une annulation échouent. L’expiration ne libère jamais la charge avec succès.
- **Impact.** Chaque appui suit le barème temporel. Leur moyenne est pondérée par le décalage entre les deux contacts. Un demi-accord manquant donne un seul échec et sa position est conservée dans `failedSide`.
- **Breach.** La compression doit couvrir au moins 52 % de la course vers l’ancrage. Il faut rester à moins de 27 % de cette course du verrou pendant au moins 55 % de la tension. Le début de déchirure est retenu au passage de 14 % vers l’extérieur et confirmé par 58 % de course en 240 ms au plus. Un retour sous 7 % réarme la détection. La précision de l’impulsion vaut 50 %, l’entrée et le suivi 25 % chacun. Les départs des deux mains doivent aussi être synchrones. La validation se produit dès la confirmation, sans attendre le lever des doigts. En solo, une seule course suffit.

## Interruption et tests

Un Flow récupérable accepte une reprise pendant 200 ms. Les échantillons sans contact valent zéro. Un décrochage spatial ponctuel affecte le segment en cours. Un Flow cardinal repris conserve son crédit dès 45 % de suivi avec déplacement réel. Le maintien de Charge et le verrou de Breach exigent un contact continu. Une perte système annule une tentative en cours. La pause efface les tentatives non résolues et indique le temps de reprise à l’appelant. Les gestes déjà jugés restent acquis.

Depuis la racine du dépôt, ces commandes rejouent les contacts synthétiques sur le vrai moteur de jugement.

```sh
node --test evolution-session.test.js
node offline/evolution-proof.js > score-final.json
```

La première vérification croise les cadences d’entrée et d’affichage de 30, 60 et 120 Hz, simule notamment un trou de rendu de 500 ms et des gestes décalés de 68 ms. La seconde compare le score théorique au score atteint sur les variantes de `offline/evolution-matrix.js`. Les résultats de simulation mesurent le jugement logiciel. La qualité du toucher humain et la fluidité du rendu sur téléphone demandent une vérification distincte.
