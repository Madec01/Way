# Attraction 2 — Améthyste et Auréole

Les trajectoires de chacun des deux partenaires sont dessinées dans les courbes de Blender sur leurs objets « study » dans `art/partners89.blend`. La pose de référence se trouve à l’image 992. Les axes et attaches Tether A et B conservent la convention des modèles antérieurs. Les trajectoires sont échantillonnées sur le master à l’image 1 + 24 × t, puis évaluées dans le jeu avec une correction de cadrage et de distance à l’œil.

| Repère en secondes | Mouvement |
|---|---|
| 18–23 puis 34,31 et 43,644–45,27 | Survol d’Auréole, plongée d’Améthyste, réponse en arc |
| 56,076–71,37 | Spirales décalées en profondeur, échange des côtés, sortie basse d’Auréole |
| 72–83,86 puis 87,5–90,764 | Poursuite puis glisse à distance |
| 97,863–103,864 | Percussions en alternance puis écart des corps |
| 116–131 | Inversion des profondeurs et des rôles |
| 138–147,968 puis 149,5–154,5 | Rapprochement, éclosion, croisements avant et arrière |
| 163,63–166,26 | Repos |

Les 632 attaques synthé de `resonators.json` fournissent 566 hauteurs associées. Les 66 attaques sans hauteur sont ignorées pour le geste articulé. Le partage à la note MIDI 69 est un choix de mise en scène. Les aigus conduisent Améthyste et les graves Auréole, avec un écho de 21 % chez le partenaire. À 92,14287, 92,25522, 92,48393 puis 92,60229 s, les notes 67, 69, 71 puis 67 font ainsi passer la phrase d’Auréole à Améthyste puis à Auréole. La préparation commence 120 ms avant la note, l’attaque atteint la tête à l’instant musical et gagne les articulations par décalages de 41 ms. La tenue expressive est plafonnée à 590 ms avant extinction pour préserver les attaques rapprochées. Les 11 percussions isolées font alterner les élans des deux partenaires.

Améthyste propage l’onde entre les six segments de dos et ses cinq filaments. Auréole la répercute sur les pennes puis ses six soies. Les 44 et 47 pivots sont communs aux deux qualités. La position et les canaux sont recalculés à la seconde du master lors d’une recherche.

## Reproduction depuis la racine

```sh
blender -b -t 1 --python-exit-code 1 -P offline/partners89-blender.py -- "$PWD"
node --test ballet89.test.js
```

## Deuxième passe

Réduction des deux passages proches, assouplissement du cadrage et passage bas d’Auréole à 69,8–71,37 s pour détacher les deux silhouettes près de la couronne. Contrôle en WebGL neutre paysage 568 × 320, sans notes. De gauche à droite et de haut en bas, les instants sont 43,644 / 56,076 / 59,5 / 65,8 / 68 / 69,8 / 70,7 / 71,37 / 74 / 97,86 / 98,78 / 103,864 / 125 / 147,968 / 150,8 / 164 s.

![Planche des poses en lumière neutre](ballet.jpg)

Les tests contrôlent le cadrage des centres et leur séparation par volumes approximatifs tous les 100 ms sur trois formats, les attaches, la reproductibilité et les réponses aux notes. Ils ne garantissent pas la séparation de chaque extrémité de plume ni les performances sur un téléphone physique.
