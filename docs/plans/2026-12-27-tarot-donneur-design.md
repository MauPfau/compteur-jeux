# Tarot : donneur d'une donne, facultatif (conception et plan)

Approuvée par le propriétaire le 2026-12-27. « (Claude) » marque un choix proposé par Claude, à corriger au besoin.

## But
Pouvoir noter qui a distribué une donne, sans y être obligé. Cette demande remplace le choix du 2026-12-19 (pas d'indicateur de donneur). Hors sujet : les points, la Feuille FFT, la courbe, les statistiques et les autres jeux.

## Approches
1. **Champ facultatif dans la donne, donneur suivant proposé** (choisie) : rien à régler, et presque rien à toucher d'une donne à l'autre.
2. Réglage de partie qui affiche ou cache le champ : une étape de plus à la création, vite oubliée.
3. Donneur calculé seul depuis la première donne : faux dès que tout le monde passe, car cette donne n'est pas enregistrée.

## Ce qu'on voit
- **Saisie** : « Donneur (facultatif) » en haut de la page, sur « Non noté » au départ. Il ne bloque jamais la validation.
- **Donne suivante** : si la donne précédente a un donneur, le joueur suivant est déjà choisi ; un appui le change. L'ordre est Nord, Ouest, Sud, Est si la partie a des positions, sinon l'ordre de sélection des joueurs.
- **Correction** : une donne déjà enregistrée montre son propre donneur, ou « Non noté » ; rien n'y est proposé.
- **Tableau des scores** : « Donneur : Alice » sous « gagnée de 11 », seulement s'il est noté.
- **Sauvegarde** : le donneur suit l'export et l'import. Les anciennes donnes ne changent pas.

## Plan
- [x] `tests/tarot-dealer.test.js` d'abord : ordre du tour, donneur suivant, donne sans donneur inchangée, donneur inconnu refusé, points identiques, import dans un téléphone qui connaît déjà les joueurs, ligne du tableau.
- [x] `positions.js` : `turnOrder(positions, playerIds)` ; `dealer.js` : `nextDealer(game)` → identifiant ou null.
- [x] `dealerId` dans `cleanDeal` (absent si non noté), `mapDeal` et `validateDeal`.
- [x] `describeDeal` : champ facultatif `note`, affiché par `js/views/game.js`, qui ne cite aucun jeu.
- [x] Champ dans `deal.js`.
- [x] `sw.js` (fichier et cache v26), README, mémoire.
- [x] Essai dans le navigateur : 320 px, clair et sombre, noms longs, 3 à 5 joueurs, positions, correction d'une ancienne donne, un autre jeu.
