# RIFT LIVE · Audio de Boss 1

Le mode LIVE joue une reconstruction à partir de dix exports MP3 autorisés. Les six groupes stéréo compressés sont publics et peuvent donc être téléchargés séparément. Les exports originaux, les MIDI et les analyses privées restent hors du site. RIFT et PILOT continuent de jouer uniquement le master. Aucun son de synthèse n'a été ajouté.

| Groupe | Exports regroupés |
| --- | --- |
| Rythme | Drums, Percussion |
| Basse | Bass |
| Synthé | Synth |
| Cuivres | Brass, Keyboard |
| Cordes | Strings |
| Voix & FX | Lead Vocals, Backing Vocals, Other |

Les noms correspondent aux exports. Une source muette pendant une partie du morceau reste silencieuse si on l'isole à cet instant. Pour les autres titres, LIVE propose trois bandes complémentaires du seul master. À gain unitaire, les deux soustractions de filtres annulent leur déphasage.

## Production

Depuis la racine du dépôt, avec Python, NumPy, SciPy et FFmpeg incluant libopus, exécuter `python offline/live-boss1.py /chemin/prive/exports`. Le script attend les originaux numérotés de 0 à 9 dans l'ordre des noms de la constante `NAMES`. Il régénère directement les fichiers distribués dans `tracks/boss1/live/`. N'utiliser cette commande qu'avec les exports approuvés pour Boss 1.

Les MP3 décodés à 48 kHz comportent 7 079 040 trames chacun. La durée estimée à partir du débit déclaré est trompeuse pour ces encodages. La correction commune de 1 105 trames, soit 23,02 ms, est appliquée une seule fois à l'export. Le master décodé contient 7 077 768 trames. Les dix segments Opus VBR stéréo à 128 kbit/s cible conservent leurs positions absolues dans le manifeste. Les longues plages presque silencieuses sont omises avec une marge de 300 ms et un fondu de 10 ms au bord. L'horloge de lecture est celle du contexte Web Audio. Chaque source reçoit son instant absolu, y compris les segments démarrant plus tard. Une recherche ou reprise recrée les voix depuis la position master.

La signature de performance lie le SHA-256 du master au SHA-256 du manifeste, qui contient les empreintes des segments. Le pack pèse 12 409 965 octets, manifeste compris. Le service worker le met en cache à la demande dans la limite du quota navigateur. Le premier lancement du mode nécessite le réseau et un décodeur Ogg Opus dans Web Audio. Un changement de version de cache peut imposer un nouveau téléchargement. Le décodage séquentiel nécessite environ 187 Mio de PCM stéréo à 32 kHz, ou 140 Mio à 24 kHz sur les appareils déclarant au plus 4 Go de mémoire. Ajouter le master déjà ouvert et les allocations temporaires du navigateur. Les références aux buffers sont libérées à la sortie du mode.

## Contrôles effectués

La somme des sources redécodées et le master présentent un maximum de corrélation à zéro trame d'écart sur chacun des trois tiers du morceau. Corrélations mono mesurées à 48 kHz de 0,930, 0,928 et 0,931. Les différences de séparation, d'encodage, de fréquence de lecture et de traitement dynamique restent audibles.

Le gain de sortie de 0,873879 retient une borne de crête théorique de 0,94 à 48 kHz pour toutes les combinaisons de gains positifs entre 0 et 1,35. Cette borne provient des sommes de contributions positives et négatives sur chaque échantillon de chaque canal. La reconstruction nominale atteint 0,684 en crête et 0,132 RMS contre 0,190 RMS pour le master, soit environ 3,2 dB de moins. Après rééchantillonnage, une courbe progressive au-delà de 0,80 limite les échantillons de sortie à ±0,96. Elle ne garantit pas les crêtes inter-échantillons.

- `node --test live-audio.test.js` vérifie les empreintes, les intervalles, l'automation et la reprise.
- `node live-audio-check.cjs http://127.0.0.1:4211/` vérifie dans Chromium le vrai décodage et le graphe audio sur un extrait commençant à 38 secondes. Le test utilise un contexte hors ligne à 48 kHz. Crêtes observées de 0,475 au gain nominal, 0 après extinction, 0,351 pour le rythme isolé et 0,753 à gain maximal. Décalage de corrélation nul, écart maximal au master de 0,00000024 en mode trois bandes neutres sur cet extrait.

Ces résultats ne remplacent pas une mesure de latence ou d'autonomie sur téléphone.
