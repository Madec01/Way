# Fabrication d’un niveau

Environnement utilisé sous Linux x86-64, Python 3.12.14, FFmpeg et FFprobe 7.1.5, uv. Depuis la racine du dépôt, garder le cache et les fichiers intermédiaires hors du dépôt.

```sh
uv venv --python 3.12 /tmp/way-audio
source /tmp/way-audio/bin/activate
uv pip install --prerelease=allow -r offline/requirements.txt
uv pip install --no-deps basic-pitch==0.4.0
export OPENBLAS_NUM_THREADS=1
export NUMBA_CACHE_DIR="$(mktemp -d)"
python offline/test_pipeline.py
python offline/extract.py tracks/boss1/music.mp3 /tmp/boss.npz
python offline/analyze.py /tmp/boss.npz tracks/boss1/analysis.json --source tracks/boss1/music.mp3
python offline/compose.py tracks/boss1/analysis.json tracks/boss1 --track boss1
python offline/reference.py
python offline/preview.py tracks/boss1 /tmp/audition
npm test
```

Pour isoler l’introduction, ajouter `--seconds 30` à extract.py et écrire l’analyse et les partitions d’essai dans un autre dossier. Le contexte de l’extrait modifie les seuils et parfois les transcriptions. La référence manuelle utilise les identifiants de l’analyse complète de Boss 1 uniquement.

Pour une autre composition, travailler dans un dossier privé contenant music.mp3 ou music.wav, fournir ses chemins aux trois premières étapes de production, changer --track et ignorer reference.py. Pour préécouter, utiliser `python offline/preview.py DOSSIER /tmp/audition --levels accessible normal expert rift --start 0 --seconds 30`. Le rendu mono de contrôle ajoute des clics graves à gauche et aigus à droite selon la main. Le PNG compare les affectations. Le MP3 de jeu reste intact. Importer les fichiers localement dans l’Atelier pour vérifier avant toute publication.

## Sources et hypothèses

- FFmpeg décode sans retirer les silences. Une copie mono à 44,1 kHz sert aux mesures. Le début du décodage reste l’origine. Le SHA-256 porte sur les octets du fichier original.
- Essentia RhythmExtractor2013 et PredominantPitchMelodia sont recoupés avec les temps de Librosa, ses attaques et les notes polyphoniques Basic Pitch. La médiane sur huit intervalles résume le BPM. Les temps individuels restent la référence. Le repère des attaques tient compte du décalage observé de trois trames du détecteur sur la fenêtre utilisée.
- Par défaut, une HPSS Librosa fournit la composante harmonique à Basic Pitch. Une piste mélodique disponible peut être passée à extract.py avec `--stem chemin.wav`. Vérifier son origine temporelle. La durée est contrôlée à 50 ms près. La piste transitoire est supprimée après inférence. Demucs reste facultatif et externe, un stem préalablement séparé s’utilise de la même façon.
- Pour un MIDI fourni, utiliser `python offline/analyze.py /tmp/boss.npz sortie.json --midi piste.mid`. Les notes, nuances, instruments, temps et débuts de mesure MIDI prennent priorité après contrôle des écarts aux attaques. Une synchronisation ambiguë peut être refusée. Sans MIDI, l’hypothèse métrique est 4/4. Les variations Basic Pitch sont stockées en unités de contour du modèle, un échantillon sur cinq. Les fréquences Melodia sont en Hz. Les confiances fusionnées sont des indices heuristiques, distincts du score brut d’Essentia.
- Chaque geste généré contient sourceId, lié à une attaque a, une note n ou une phrase p. Une phrase regroupe des segments de la ligne dominante. Leur support contient les identifiants des notes fusionnées. Les répétitions sont estimées par rythme, intervalles et similarité chromatique des mesures. Les sections représentent des états par mesure.
- compose.py écrit les quatre difficultés dans `v30/` et conserve les versions précédentes. En Expert et RIFT, les notes secondaires de la transcription complètent les phrases, avec une sélection par amplitude et confiance.
- compose.py utilise uniquement l’analyse, réserve les périodes d’occupation des deux pouces et valide le schéma. Les coordonnées sont des fractions d’écran et les temps des secondes absolues. L’Atelier et levels.test.js contrôlent les contraintes temporelles supplémentaires. Les morceaux locaux ne sont jamais téléversés.

## Dépendances

Basic Pitch 0.4.0 (Apache 2.0) fournit son modèle ONNX. Sous Linux, ses métadonnées imposent TensorFlow <2.15.1, incompatible avec Python 3.12. La commande --no-deps évite ce moteur. Les dépendances utiles sont dans requirements.txt avec ONNX Runtime (MIT). Dans cet environnement, uv pip check signale donc TensorFlow absent. L’inférence ONNX a été exécutée sur les signaux de test et Boss 1. Les avertissements d’absence de CoreML, TFLite et TensorFlow sont attendus.

Essentia 2.1b6.dev1389 est sous AGPL-3.0-only. Respecter les obligations de cette licence ou obtenir une licence appropriée avant de redistribuer ou d’héberger l’analyseur. Librosa est sous ISC, pretty_midi et Mido sous MIT. FFmpeg est un exécutable externe sous LGPL ou GPL selon la compilation. Vérifier la distribution utilisée avec ffmpeg -L. Aucun binaire, modèle ni extrait de piste séparée n'est livré au client. Les fichiers de dépendances épinglent la configuration testée, y compris les versions de prépublication.


Avec --source, une deuxième lecture du MP3 vérifie son empreinte et cherche les transitoires par variation spectrale sur un pas de 2 ms. Une attaque détectée à moins de 26 ms est ajustée. Un début de note estimé à moins de 38 ms d’une attaque est rapproché de celle-ci, sauf avec le MIDI. Le champ spectrum.rgb contient des triplets basses, médiums et aigus de 0 à 255, espacés de spectrum.step secondes. Ils pilotent le décor sans calculer de FFT en jeu.

Pour les lots parallèles, créer un répertoire NUMBA_CACHE_DIR distinct par processus avant de lancer Python. Un ancien cache de compilation peut provoquer un arrêt natif dans localmax de Librosa. Estimer l’accordage sur au plus 6 000 trames régulièrement espacées permet de limiter la mémoire sans modifier la grille de la transcription.

Quand les seuils absolus ne repèrent aucun drop, l’analyse compare les quatre mesures précédentes et les trois suivantes au quartile supérieur du titre. Ces reprises sont signalées par `detection: relative-return` dans les sections, afin de les distinguer d’un drop à forte variation absolue.
