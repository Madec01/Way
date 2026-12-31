# RIFT · My Boy — Ohra, Roux et Cendre

Ce dossier est un kit de transfert pour Codex. Il ne modifie pas le jeu en ligne.

![Aperçu de studio](portraits.jpg)

## Démarrage

Depuis la racine du dépôt, sur la branche `myboy-kit-codex`, exécuter

```sh
python3 art/myboy-kit/prepare.py
```

Le script décompresse les deux modèles volumineux Ohra et Roux, puis vérifie les empreintes des fichiers originaux. Les trois versions légères et Cendre en qualité détaillée sont déjà extraites. Aucun téléchargement supplémentaire pour les modèles.

Lire [CODEX.md](CODEX.md) pour l'intégration. Copier les GLB nécessaires vers le dossier des ressources du jeu. Les deux fichiers extraits sont ignorés par Git uniquement dans le dossier du kit.

- [Scènes Blender](blender/)
- [Modèles animés](models/)
- [Sources de fabrication](fabrication/)
- [Aperçu en pied](pieds.jpg)
- [Contrôles des modèles](verification.txt)

Le master reste celui du jeu. La validation visuelle en contexte et les mesures sur téléphone restent à effectuer.
