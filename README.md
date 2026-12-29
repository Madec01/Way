# WAY • RIFT

[Jouer](https://madec01.github.io/Way/) · [Installer ou mettre à jour](https://madec01.github.io/Way/install.html)

Prototype tactile de 30 secondes sur Boss 1, à jouer en paysage. Quand l’orbe rejoint le cercle fixe, toucher le point bleu, trancher la flèche rouge vers le haut et l’extérieur ou maintenir la violette jusqu’à la fermeture de l’anneau. Les deux côtés se jouent indépendamment.

Au clavier, utiliser F et J pour toucher ou maintenir à gauche et à droite, D et K pour les coupes, P pour la pause. La reprise redonne un court élan avant les gestes restants. Le score est local. Le premier lancement demande une connexion. La version installée conserve le MP3 et les ressources de RIFT pour le jeu hors ligne.

La grille de tracks/boss1.json et le MP3 fourni restent séparés. Les huit phrases écrites dans orbs.js utilisent 64 temps. Chaque case accepte une pause (-), une frappe (l ou r), une coupe (L ou R), un maintien (l+ ou r+) ou deux gestes simultanés (lr ou LR). Les notes utilisent le temps Web Audio et les horodatages des contacts. Les textures rift.png et orb.png ont été générées pour ce prototype. tunnel.js dessine les projections, les halos et les effets sur Canvas 2D.

Servir le dépôt avec `python3 -m http.server 4312`. Lancer `npm test` puis, avec Playwright et Chromium installés, `node rift-check.cjs http://localhost:4312/`. Le cache se versionne dans sw.js. Barlow est sous licence OFL.

Le [runner et son éditeur](https://madec01.github.io/Way/runner.html) restent disponibles en ligne. Voir la [documentation historique](RUNNER.md) et la [branche sauvegardée](https://github.com/Madec01/Way/tree/archive/way-runner). Les partitions du runner ne pilotent pas les gestes de RIFT.
