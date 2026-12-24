# 7 Wonders et 7 Wonders Duel : conception

Validée par le propriétaire le 2026-12-24. Deux livraisons : 7 Wonders, puis Duel (chacune son plan).

## But

Compter la fin d'une partie de 7 Wonders sans carnet ni calcul de tête (surtout la science et le trésor), et garder historique et statistiques. Le propriétaire joue avec Leaders, Cities et Armada, et à Duel avec Panthéon et Agora.

Hors périmètre : saisie carte par carte, parties en équipe, partie à 2 ou à 8 du jeu de base, suivi pendant la partie.

## 7 Wonders (3 à 7 joueurs)

Une feuille par joueur, à la fin, comme Harmonies. À la création : cases Leaders, Cities, Armada (toutes décochées au départ).

| Ligne | Saisie | Points |
|---|---|---|
| Merveille | points | tels quels |
| Trésor | pièces ; avec Cities, total des dettes | 1 par lot complet de 3 pièces, moins les dettes |
| Militaire | points gagnés, points perdus | gagnés − perdus |
| Bleu, Jaune, Violet | points | tels quels |
| Science | nombre de chaque symbole, symboles « au choix » ; avec Leaders, case Aristote | carré de chaque nombre + 7 par série de 3 différents (10 avec Aristote) ; l'app essaie toutes les répartitions des « au choix » et garde la meilleure |
| Leaders | points | si Leaders |
| Cités (cartes noires) | points | si Cities |
| Naval | points gagnés, points perdus | si Armada |
| Chantiers, Îles | points | si Armada |

- Égalité en tête : le plus de pièces l'emporte, sinon victoire partagée. Les pièces sont déjà sur la feuille : l'app ne pose pas la question.
- Points gagnés et perdus sont deux champs, car le clavier numérique du téléphone n'a pas toujours le signe moins.
- Midas et Alexandre se comptent sur la ligne Leaders (l'aide de la ligne le dit).
- Aristote à 10 points : trouvé seulement pour la 1re édition. Le propriétaire doit vérifier sur sa carte.

## 7 Wonders Duel (2 joueurs)

Une seule page pour les deux joueurs : le militaire n'appartient qu'à l'un d'eux et une suprématie concerne toute la partie. À la création : cases Panthéon, Agora.

- Fin : aux points, suprématie militaire, scientifique, ou politique (si Agora). Avec une suprématie, on indique seulement le vainqueur.
- Aux points, deux colonnes : bleu, vert, jaune, guildes, merveilles, progrès, pièces (1 par lot de 3), militaire (0, 2, 5 ou 10, pour un seul joueur).
- Panthéon : les Grands Temples remplacent les guildes (nombre de temples : 5, 12 ou 21 points) ; ligne Divinités.
- Agora : ligne Sénat (points des chambres contrôlées).
- Égalité : le plus de points bleus l'emporte, sinon victoire partagée.
- Statistiques : victoires, types de victoire, points moyens par ligne.

## Commun

Chaque jeu a ses stats, son aide-mémoire, sa couleur, son emblème (dessin fait pour l'app) et sa clé de stockage : `compteur-7wonders`, `compteur-7wondersduel`. Les données des autres jeux ne changent pas.

## Approches

1. **Points par ligne, avec calcul du trésor et de la science (choisie)** : rapide à table, garde des stats utiles.
2. Carte par carte : écartée, trop long et demande la liste de toutes les cartes.
3. Total seul : écartée, ni calcul de la science ni stats par ligne.

## Sources des règles

Livrets transcrits sur rulespal.com (jeu de base, Leaders et Cities 2e édition, Armada, Duel, Panthéon, Agora) ; Aristote : ultraboardgames.com (1re édition).
