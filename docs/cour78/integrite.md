## Configuration effective, records et entrées

Le serveur de test expose les fonctions internes du module rift.js en ajoutant une instruction de lecture dans la réponse HTTP de la page isolée. Aucun changement de code dans le dépôt. Chromium charge les masters et les arrangements avec choose et start dans un profil de stockage éphémère. Le contrôle porte sur les trois titres du menu en V77 (59c75c4) et la candidate. Le périmètre des tests n’inclut aucun projet local de l’utilisateur.

Pour chaque titre et niveau, sérialisation complète de la partition effective et empreintes des notes, soloNotes et fx. Six configurations (Duo ou Quad avec Flow simultané ou solo, une main gauche ou droite) et trois portées de pouce donnent 270 démarrages. Pour chaque démarrage, empreinte de tous les champs de session.notes avant les entrées, de la suite horodatée press/move/release/tick, puis de toutes les notes jugées et du résultat. Rejeu synthétique en temps musical injecté pour le bonus Euphorie. Retour UI, vibration et horloge physique neutralisés pour ce test logique. Alternance de frappes en avance, justes, en retard et omises. Les 90 clés de records sont calculées par record(), injectées avec 123456 points et relues via showBest. L’essai de mise à jour utilise une clé Quad et un seul profil conservé. Cette procédure ne mesure pas la latence des actions tactiles.

Preuve commune des deux rapports JSON, SHA-256 `fef50f6e2283c50a2b49c32c9438cb0437d091b1cba08cd4e1835f43dda380fe`. Tous les objets de sortie sont comparés avec deepStrictEqual.

| Titre | Niveau | Édition chargée | Duo | Duo Solo | Quad | Quad Solo | Gauche | Droite | Rejeu Duo portée normale |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| finalbattle | accessible | 69 | 193 | 188 | 193 | 188 | 187 | 187 | 204217 |
| finalbattle | normal | 69 | 347 | 280 | 347 | 280 | 248 | 248 | 429545 |
| finalbattle | expert | 69 | 467 | 364 | 467 | 364 | 336 | 336 | 465128 |
| finalbattle | rift | 69 | 629 | 497 | 629 | 497 | 351 | 351 | 626805 |
| finalbattle | voyage | 69 | 286 | 204 | 286 | 204 | 196 | 196 | 327261 |
| attraction2 | accessible | 69 | 140 | 135 | 140 | 135 | 135 | 135 | 152506 |
| attraction2 | normal | 69 | 265 | 243 | 265 | 243 | 230 | 230 | 342491 |
| attraction2 | expert | 69 | 343 | 309 | 343 | 309 | 267 | 267 | 354593 |
| attraction2 | rift | 69 | 476 | 426 | 476 | 426 | 292 | 292 | 495186 |
| attraction2 | voyage | 69 | 201 | 151 | 201 | 151 | 149 | 149 | 232220 |
| boss1 | accessible | 69 | 95 | 89 | 95 | 89 | 88 | 88 | 86951 |
| boss1 | normal | 69 | 177 | 145 | 177 | 145 | 132 | 132 | 206293 |
| boss1 | expert | 69 | 262 | 209 | 262 | 209 | 154 | 154 | 251312 |
| boss1 | rift | 69 | 338 | 258 | 338 | 258 | 163 | 163 | 326849 |
| boss1 | voyage | 69 | 163 | 134 | 163 | 134 | 132 | 132 | 181039 |

Les effectifs dans cette table sont des repères. Les comparaisons portent sur les empreintes des objets complets de chaque configuration. Les données musicales brutes et masters restent hors des preuves.

### Autres contrôles

- **Cache et mise à jour.** L’installation à neuf et la mise à jour depuis la V76 utilisent des profils distincts. Dans le second essai, la nouvelle version attend la fermeture du dernier onglet. Après réouverture, les entrées du cache actif sont contrôlées individuellement par SHA-256. Une première visite en ligne charge le master de Final Battle Drop à la demande. Lancement suivant hors ligne avec le réglage de décor léger, contrôle du titre, du score, des préférences et de la progression de la lecture.
- **Modes.** Le contrôle smoke.json enchaîne Boss 1, Final Battle Drop, Attraction 2 puis Final Battle Drop dans un onglet. Les valeurs glDraws sont les nombres d’indices distincts des appels instanciés observés. Attraction emploie la géométrie non instanciée du moteur. Retour WebGL 0 dans les sept essais. Caméra douce, stable puis fixe, Zen en décor léger, préférence de réduction du mouvement après rechargement. Lancement de Live et Chronofall, entrée clavier dans Chronofall et retour à l’accueil. Les autres modes font l’objet de tests de démarrage et non de lectures intégrales.
- **Atelier.** Le curseur scrub est manipulé dans le véritable moniteur avec recherche directe, arrière puis avant. Les empreintes des PNG produits à 150 s et 233 s sont identiques lors de leur seconde visite.
- **Densité.** density.json recherche les fenêtres de trois secondes les plus chargées, les fenêtres avec au moins trois types de geste et les plus longs Flow par configuration. Même séquence de construction que le jeu, avec contrôle d’empreinte sur chaque configuration de portée normale. La variante RIFT Quad atteint 16 événements à partir de 194,248 s. La variante Expert Quad présente 12 événements de type Tap, Cut et Hold à partir de 188,180 s.

### Reproduction

Dans le dossier de preuves avec Node, Playwright et Chromium /usr/bin/chromium, donner en premier argument le chemin absolu du dépôt de référence puis celui de la candidate pour `node actual-full.cjs CHEMIN actual-before.json` et `node actual.cjs CHEMIN actual-after.json`. Pour `node worker.cjs CHEMIN sw78.json`, placer l’arborescence V76 dans ../../ref76. Puis `node smoke.cjs CHEMIN smoke.json` et `node report.cjs`. Pour la sélection des fenêtres et les données de capture, placer la V77 dans ref/ puis lancer node dens.mjs et node materialize.mjs. Le test logique V78 active la préférence de réduction de mouvement de Chromium pour limiter le coût des transitions de l’accueil. Les scripts lancent un serveur temporaire local et ne contactent aucun service distant.

### sw78.json

```json
[
  {
    "update": false,
    "initial": [
      "way-run-78.1"
    ],
    "current": [
      "way-run-78.1"
    ],
    "sanctuary": [
      [
        "sanctuary.js",
        "024f7f40f4a4d733d746deac24203c38c842b5ca8a38e4506405f14458474940"
      ],
      [
        "precinct.js",
        "ccb2389758bf05ae0b57c00b446aadbb6014ceae73fa0fd55475ac2947accf85"
      ],
      [
        "tracks/finalbattle/sanctuary.json",
        "568fe04ea37e966c9a32bf822ff173090f50491a575d5e97e8950f7ae0fc7c7f"
      ],
      [
        "tracks/finalbattle/sanctuary.bin",
        "f8ec5547649c4c08c77fea19ebe04342845e685be28a54934822bee36f889568"
      ]
    ],
    "filesChecked": 127,
    "online": {
      "version": "V78",
      "score": "123456",
      "light": "40",
      "cam": "stable"
    },
    "offline": {
      "version": "V78",
      "score": "123456",
      "light": "40",
      "cam": "stable"
    },
    "playing": "0.780654%",
    "errors": []
  },
  {
    "update": true,
    "initial": [
      "way-run-76"
    ],
    "waiting": [
      "way-run-76",
      "way-run-78.1"
    ],
    "current": [
      "way-run-78.1"
    ],
    "sanctuary": [
      [
        "precinct.js",
        "ccb2389758bf05ae0b57c00b446aadbb6014ceae73fa0fd55475ac2947accf85"
      ],
      [
        "sanctuary.js",
        "024f7f40f4a4d733d746deac24203c38c842b5ca8a38e4506405f14458474940"
      ],
      [
        "tracks/finalbattle/sanctuary.json",
        "568fe04ea37e966c9a32bf822ff173090f50491a575d5e97e8950f7ae0fc7c7f"
      ],
      [
        "tracks/finalbattle/sanctuary.bin",
        "f8ec5547649c4c08c77fea19ebe04342845e685be28a54934822bee36f889568"
      ]
    ],
    "filesChecked": 127,
    "online": {
      "version": "V78",
      "score": "123456",
      "light": "40",
      "cam": "stable"
    },
    "offline": {
      "version": "V78",
      "score": "123456",
      "light": "40",
      "cam": "stable"
    },
    "playing": "0.715974%",
    "errors": []
  }
]
```

### smoke.json

```json
{
  "results": [
    {
      "id": "boss1",
      "zen": false,
      "health": 0,
      "glDraws": [
        7272,
        1428,
        20280,
        8664
      ],
      "field": [
        455,
        265
      ],
      "progress": "0.552707%",
      "quality": "auto",
      "cam": "soft"
    },
    {
      "id": "finalbattle",
      "zen": false,
      "health": 0,
      "glDraws": [
        14556,
        6012
      ],
      "field": [
        455,
        265
      ],
      "progress": "0.130672%",
      "quality": "auto",
      "cam": "soft"
    },
    {
      "id": "attraction2",
      "zen": false,
      "health": 0,
      "glDraws": [],
      "field": [
        455,
        265
      ],
      "progress": "0.0142684%",
      "quality": "auto",
      "cam": "soft"
    },
    {
      "id": "finalbattle",
      "zen": false,
      "health": 0,
      "glDraws": [
        14556,
        6012
      ],
      "field": [
        455,
        265
      ],
      "progress": "0.133679%",
      "quality": "auto",
      "cam": "stable"
    },
    {
      "atelier": 4,
      "track": "finalbattle"
    },
    {
      "seeks": [
        {
          "t": 16.4,
          "w": 429,
          "h": 113,
          "sha": "c8113304bdb89cfbc5e2840f5d8b63732c88ad8100e980143b02dd67d88bccb0"
        },
        {
          "t": 150,
          "w": 429,
          "h": 113,
          "sha": "e62fdd92856c169f1a385ac15ef2e6ff191923f1946bfa976571fc522d97b2dc"
        },
        {
          "t": 233,
          "w": 429,
          "h": 113,
          "sha": "a439dcc8722e5fe2eaeaa322d5ca00ac9577bcdb0e1d4c06ace830fd3e1a23e4"
        },
        {
          "t": 150,
          "w": 429,
          "h": 113,
          "sha": "e62fdd92856c169f1a385ac15ef2e6ff191923f1946bfa976571fc522d97b2dc"
        },
        {
          "t": 223.808,
          "w": 429,
          "h": 113,
          "sha": "3a7da14b2c29654289e2b1f6d45bf632f9814e24d77ea93d399dc6f92193109a"
        },
        {
          "t": 233,
          "w": 429,
          "h": 113,
          "sha": "a439dcc8722e5fe2eaeaa322d5ca00ac9577bcdb0e1d4c06ace830fd3e1a23e4"
        }
      ]
    },
    {
      "id": "finalbattle",
      "zen": false,
      "health": 0,
      "glDraws": [
        24852
      ],
      "field": [
        455,
        265
      ],
      "progress": "0.100022%",
      "quality": "auto",
      "cam": "off"
    },
    {
      "id": "finalbattle",
      "zen": true,
      "health": 0,
      "glDraws": [],
      "field": [
        455,
        265
      ],
      "progress": "0.011831%",
      "quality": "lite",
      "cam": "soft"
    },
    {
      "id": "finalbattle",
      "zen": false,
      "health": 0,
      "glDraws": [],
      "field": [
        455,
        265
      ],
      "progress": "0.0006257%",
      "quality": "auto",
      "cam": "soft"
    },
    {
      "mode": "live",
      "title": "LIVE",
      "playing": true
    },
    {
      "mode": "chrono",
      "title": "CHRONOFALL",
      "playing": true
    }
  ],
  "errors": []
}
```
