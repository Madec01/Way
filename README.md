# WAY • RIFT

[Jouer](https://madec01.github.io/Way/) · [Atelier](https://madec01.github.io/Way/#atelier) · [Réglages](https://madec01.github.io/Way/#reglages) · [Installation](https://madec01.github.io/Way/install.html)

Le prototype de Boss 1 dure 30 secondes. Toucher le point bleu, trancher la flèche vers le haut et l’extérieur, maintenir le double cercle violet. Pour un ruban, poser le doigt au départ et suivre l’anneau blanc sur la trace ondulée. La bille guide dessine les 700 prochaines millisecondes. La trace déjà parcourue devient turquoise.

## Synchronisation

Dans Réglages, écouter deux clics puis taper les huit suivants au rythme du son. Appliquer la médiane proposée, puis jouer quelques notes. Une valeur positive après une frappe signifie qu’elle était tardive. Le décalage global ajuste la détection et le rendu. Le curseur Image seule retarde le dessin quand on le pousse vers + et conserve le jugement. Les réglages sont conservés dans le navigateur. Recalibrer en changeant de système audio.

## Créer un niveau

1. Dans Atelier, modifier Boss 1 ou charger un MP3 ou WAV avec **+ Audio**. Les traits verticaux indiquent les temps estimés. Les repères jaunes montrent les attaques détectées.
2. Choisir un geste et toucher Gauche ou Droite pendant l’écoute pour l’enregistrer. Le mode Libre conserve les temps de contact. Temps, ½ temps et Attaques alignent les gestes. Générer propose un brouillon qui remplace les notes, Annuler revient en arrière.
3. Toucher une bille pour la sélectionner. La faire glisser ou utiliser ±10 ms. Pour changer le type, le côté, la durée ou les ondulations, régler les champs puis toucher Modifier.
4. Toucher l’onde pour placer le curseur. Tester ici lance 12 secondes avec un élan de 1,65 s. Pour cibler une boucle, placer A puis B et cocher Boucle. Jouer tout lance la partition jusqu’à la dernière action. La pause permet de revenir à l’atelier.
5. Donner un titre et enregistrer. L’audio et la partition restent dans IndexedDB sur cet appareil. Exporter donne un JSON sans musique. Pour transférer le niveau, ouvrir le même morceau puis Ouvrir JSON. Conserver les deux fichiers avant d’effacer les données du navigateur.

Au clavier, utiliser F et J pour toucher ou maintenir à gauche et à droite, D et K pour les coupes, P pour la pause. La reprise redonne un court élan avant les gestes restants. Le score est local. Le premier lancement demande une connexion. La version installée conserve le MP3 et les ressources de RIFT pour le jeu hors ligne.

Les 40 gestes sont écrits en secondes dans orbs.js à partir des attaques du MP3. Au clavier, maintenir J pendant ces courbes. Le contrôle de trajectoire est réservé au tactile et à la souris.

La pause permet de désactiver les vibrations et d’ajuster le décalage. Augmenter de 20 ms si les billes précèdent le son, diminuer si elles arrivent après le son. RIFT utilise les horodatages de sortie Web Audio quand ils sont disponibles. La nouvelle partition a son propre record. Les textures rift.png et orb.png ont été générées pour ce prototype. tunnel.js dessine les projections, les halos et les effets sur Canvas 2D.

Servir le dépôt avec `python3 -m http.server 4312`. Lancer `npm test` puis, avec Playwright et Chromium installés, `node rift-check.cjs http://localhost:4312/`. Le cache se versionne dans sw.js. Barlow est sous licence OFL.

Le [runner et son éditeur](https://madec01.github.io/Way/runner.html) restent disponibles en ligne. Voir la [documentation historique](RUNNER.md) et la [branche sauvegardée](https://github.com/Madec01/Way/tree/archive/way-runner). Les partitions du runner ne pilotent pas les gestes de RIFT.
