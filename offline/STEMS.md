# Atelier V3 • Préparer ses pistes sur ordinateur

## Dossier privé

Préparer les exports dans un répertoire local hors du site. Conserver les silences initiaux et le même point de départ pour le master et tous les WAV. La fin de chaque piste peut manquer de silence ou comporter une queue de réverbération. Garder le master **exact** employé par le jeu, y compris son encodage.

Créer un fichier `source-manifest.json` dans ce répertoire. Exemple à adapter aux fichiers disponibles.

```json
{
  "version": 1,
  "master": "music.mp3",
  "grid": {"bpm": 120, "meter": 4, "anchor": 0.25},
  "sources": [
    {"id": "kick", "role": "kick", "instrument": "Grosse caisse", "path": "stems/kick.wav"},
    {"id": "lead", "role": "lead", "instrument": "Synthé", "path": "stems/lead.wav", "offset": 0},
    {"id": "score", "role": "lead", "instrument": "Synthé MIDI", "path": "midi/lead.mid"}
  ]
}
```

- `grid` est facultatif. L’ancrage `anchor` est en secondes du master, `meter` indique le nombre de temps par mesure.
- `sources` peut être vide. Retirer les entrées absentes. Utiliser un identifiant unique et stable par fichier. Les rôles reconnus sont `drums`, `kick`, `snare`, `hat`, `bass`, `lead`, `secondary`, `chords`, `pads` et `fx`. Plusieurs fichiers peuvent partager un rôle.
- Pour vérifier la provenance lors des analyses suivantes, recopier `audio.sha256` et le `sha256` de chaque source depuis le premier rapport dans le manifeste. Tout changement d’octets est alors signalé.
- Si l’analyse V2 du master est disponible, placer `analysis.json` à côté du manifeste. L’analyse vérifie l’empreinte et reprend les données rythmiques. L’Atelier conserve l’analyse du master en complément des sources. Pour un morceau inédit, les instructions [du pipeline du master](README.md) décrivent l’utilisation de Librosa, Essentia et Basic Pitch.

## Analyse et ouverture

Activer l’environnement décrit dans [README.md](README.md). Depuis la racine du dépôt, exécuter ces commandes en remplaçant le chemin du dossier privé.

```sh
export OPENBLAS_NUM_THREADS=1
python offline/stems.py /chemin/prive/source-manifest.json
python offline/test_stems.py
node --test midi-import.test.js
```

La commande écrit `stems.analysis.json` à côté du manifeste. L’option `--out` choisit une autre destination. Le JSON ne contient ni audio ni chemins locaux. Il contient cependant la transcription des notes et doit rester privé jusqu’à décision de partage. Les chemins usuels dans les dossiers des morceaux sont ignorés par Git. Ne pas copier le dossier privé dans le site publié.

Dans l’Atelier, sélectionner le même master puis **Sources**. Ouvrir le JSON et, pour l’écoute, les fichiers de pistes individuels. L’import de MIDI local accepte les fichiers standard 0 et 1 à division PPQ. Les attaques, les durées, les changements de tempo et de métrique et les courbes de hauteur sont lus directement. L’analyse Python ajoute les regroupements en phrases et les sections. Les stems servent à l’édition et ne sont pas requis pour jouer.

## Vérifier le calage

FFprobe décrit les fichiers d’origine. FFmpeg produit une copie de travail mono à 24 kHz, sans suppression du silence. La durée correspond au nombre d’échantillons décodés. Les avertissements signalent un écart de durée supérieur à 50 ms, un taux d’échantillonnage différent, un calage incertain ou un décalage résiduel supérieur à 20 ms.

L’estimation mesure la corrélation des attaques sur ±2 secondes, au pas de 2 ms. Des pics concurrents ou un signal silencieux diminuent la confiance. Le résultat ne mesure pas la dérive. Écouter le début, le milieu et la fin. Pour corriger une piste retardée de 125 ms, indiquer `"offset": -0.125` dans le manifeste ou régler −125 ms dans l’Atelier. L’outil ne modifie aucun fichier source. Si le décalage varie dans le temps, vérifier les exports dans le logiciel de musique.

## Format de sortie version 1

La racine fournit `audio` et `sources`, plus les informations rythmiques disponibles. Chaque source expose son rôle, son instrument, son identité, sa durée, son taux d’échantillonnage (nul pour le MIDI), son décalage appliqué, les avertissements et une estimation `match` avec décalage suggéré et confiance. Toutes les valeurs temporelles d’événements sont en secondes **locales**. Ajouter une seule fois `source.offset` pour passer au temps du master. Le décalage tactile et la compensation de l’affichage sont indépendants.

Chaque événement comporte `id`, `sourceId`, `role`, `type`, `time`, `end`, `importance` et `confidence`. L’identifiant déterministe combine la source, le type, l’instant local et un rang pour les simultanéités. Un changement de décalage conserve ces identifiants. Les scores entre 0 et 1 sont des indices heuristiques.

| Type | Interprétation et limites |
|---|---|
| `onset` | Variation spectrale affinée par énergie locale, intensité relative et rôle déclaré. Le rôle d’une batterie groupée reste `drums`. |
| `note` | Hauteur MIDI, articulation, intensité et contour temporel. Basic Pitch transcrit les pistes mélodiques. `--pitch spectral` est un mode léger pour source monophonique, sensible aux harmoniques fortes. |
| `phrase` | Ligne dominante regroupée par proximité, contour, legato et numéro de motif. Les motifs répétés comparent les intervalles et les positions relatives. |
| `section` | Dynamique relative sur des fenêtres d’une seconde. Les hypothèses de calme, montée, rupture ou drop dépendent de la source et demandent confirmation musicale. |

Les transcriptions MIDI utilisent Mido hors ligne. Les variations de hauteur supposent une plage de ±2 demi-tons. Les durées suivent les événements de relâchement des notes, sans prolongation de pédale. La détection d’un drop sur un stem ne garantit pas sa présence dans le mix.
