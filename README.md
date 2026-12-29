# WAY • RIFT

[Jouer](https://madec01.github.io/Way/) · [Installer ou mettre à jour](https://madec01.github.io/Way/install.html)

Prototype tactile de 30 secondes sur Boss 1, à jouer en paysage. Quand l’orbe rejoint le cercle fixe, toucher le point bleu, trancher la flèche rouge vers le haut et l’extérieur ou maintenir la violette jusqu’à la fermeture de l’anneau. Les deux côtés se jouent indépendamment.

Au clavier, utiliser F et J pour toucher ou maintenir à gauche et à droite, D et K pour les coupes, P pour la pause. La reprise redonne un court élan avant les gestes restants. Le score est local. Le premier lancement demande une connexion. La version installée conserve le MP3 et les ressources de RIFT pour le jeu hors ligne.

Les 40 gestes sont écrits en secondes dans orbs.js à partir des attaques du MP3. Les notes longues à 7,742 et 15,136 s portent un tracé violet à suivre avec le doigt sans relâcher. Au clavier, maintenir J pendant ces courbes. Le contrôle de trajectoire est réservé au tactile et à la souris.

La pause permet de désactiver les vibrations et d’ajuster le décalage. Augmenter de 20 ms si les billes précèdent le son, diminuer si elles arrivent après le son. RIFT utilise les horodatages de sortie Web Audio quand ils sont disponibles. La nouvelle partition a son propre record. Les textures rift.png et orb.png ont été générées pour ce prototype. tunnel.js dessine les projections, les halos et les effets sur Canvas 2D.

Servir le dépôt avec `python3 -m http.server 4312`. Lancer `npm test` puis, avec Playwright et Chromium installés, `node rift-check.cjs http://localhost:4312/`. Le cache se versionne dans sw.js. Barlow est sous licence OFL.

Le [runner et son éditeur](https://madec01.github.io/Way/runner.html) restent disponibles en ligne. Voir la [documentation historique](RUNNER.md) et la [branche sauvegardée](https://github.com/Madec01/Way/tree/archive/way-runner). Les partitions du runner ne pilotent pas les gestes de RIFT.
