# Conduite musicale · Attraction 2

Le temps du jeu va de 0 à 166,25351473922902 s. Le flux MP3 à 48 kHz dure 166,296 s selon ffprobe. On conserve les temps du jeu sans étirement. L’empreinte SHA-256 mesurée sur les octets du master figure dans [l’audit](audit.json) et dans [l’export visuel](../../../tracks/attraction2/tides.json). Le cadre vient de voyage.rift.json. Les deux tableaux de gestes de chacune des cinq pages viennent de voices.json, édition 69.

## Attribution des enveloppes

Les cinq fichiers numérotés originaux et leurs cinq copies recalées ont les empreintes attendues dans instruments.json. Le générateur historique lit ces dernières par ordre numérique. Les colonnes Δ donnent la variation moyenne en unités brutes du canal entre les cases de part et d’autre de chaque attaque audio. On écarte les attaques sans voisin de gauche ou de droite. L’audit donne les valeurs détaillées avant et après, les périodes sans signal et les cinq fenêtres séparées. Les canaux sont normalisés indépendamment.

| Audio | Index décor | Index LIVE | Attaques | Δ0 | Δ1 | Δ2 | Δ3 | Δ4 |
|---|---:|---|---:|---:|---:|---:|---:|---:|
| drums | 0 | 0 drums | 527 | 111 | −27 | 2 | 6 | −1 |
| bass | 1 | 1 bass | 354 | −19 | 134 | 1 | 13 | 2 |
| percussion | 2 | 3 perc | 11 | 56 | −43 | 117 | −80 | 25 |
| synth | 3 | 2 lead | 632 | −19 | 35 | 0 | 91 | 2 |
| other | 4 | 4 air | 85 | −5 | −8 | 7 | 19 | 28 |

La ligne 4 reste composite, de rôle fx. On ne peut pas isoler une nappe précise à partir de cette seule mesure. La basse a ses premières valeurs à 14,95 s et sa première attaque à 14,95928 s.

À ±30 ms, les 53 kicks coïncident tous avec une attaque de batterie et 52 avec une note MIDI de hauteur 36. Les 55 caisses claires ont 45 correspondances audio et 36 avec la hauteur 38. Ces deux hauteurs sont des hypothèses de classement selon la convention General MIDI. Les 188 autres frappes de hauteur 36 avec attaque audio restent hors de la commande de choc. Seuls les 53 kicks explicites déclenchent cette commande. Les 11 attaques périphériques ont toutes une correspondance MIDI et aucune ne coïncide avec un kick. Quatre correspondent aussi à une caisse claire.

Les décalages MIDI lus pour bass, drums, fx, percussion et synth valent respectivement +40, +33, +35, +36 et +37 ms. Une seule addition au début et à la fin de chaque événement brut suffit. Les signaux de commande gardent les cinq enveloppes exactes à 20 Hz. La phase en radians intègre le synthé par trapèzes avec une vitesse maximale de 0,84 rad/s. Le regard suit les hauteurs du synthé à partir de 48, pondérées par l’importance au carré et la durée, puis lissées sur ±1,2 s. Le centre visuel vaut 0,5 au repos.

| Temps du jeu | Repère | Commande visuelle |
|---|---|---|
| 0–28,9342 | Silence à 4,390 puis entrée de basse | Repos, première poussée et fente des paupières |
| 28,9342–56,076 | Quatre percussions de 40,88977 à 43,64432 | Réponse des secteurs et traction |
| 56,076–103,864 | Premier drop puis sept percussions de 97,86262 à 103,38175 | Ouverture, rosace puis tension progressive |
| 103,864–147,968 | Deuxième drop puis kicks à 104,776, 107,532 et 108,452 | Rupture, impacts sur les fragments et recomposition |
| 147,968–fin | Troisième drop puis kick à 148,884 et deux montées adjacentes | Floraison, détente et maintien final de 164,282 à 165,1192 |

## Reproduire depuis la racine avec Node 24

```sh
node offline/tides.mjs
node --test cosmos-score.test.js
node offline/tides-audit.mjs
```

La variable facultative STEMS désigne le répertoire privé contenant les cinq MP3 et le sous-répertoire aligned. Elle active le contrôle supplémentaire des empreintes pour le script d’audit. Aucune source privée ne rejoint les exports.

## Contrôle LIVE local

L’archive Atelier disponible ne possède pas l’empreinte de l’archive Stems attendue. Le test utilise donc les cinq MP3 originaux via STEMS. Sur V82, [le script historique](live82.txt) s’arrête devant le sélecteur de difficulté fermé. Le contrôle complémentaire ouvre la fiche du morceau, passe par l’onglet Atelier puis par les options LIVE pour choisir les pistes avant le départ. Il conserve les assertions sur les dix sources, les cinq groupes et les erreurs de page. Résultats [V82](live82-retry.txt) et [copie locale de travail](live83.txt). Ces essais locaux ne couvrent pas le chargement du ZIP original ni le déploiement.

```sh
STEMS=/chemin/prive node offline/tides-live.cjs http://localhost:4211/
```
