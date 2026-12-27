# Tarot : la partie en chiffres, sous la courbe (conception et plan)

Approuvée par le propriétaire le 2026-12-27. « (Claude) » marque un choix proposé par Claude, à corriger au besoin.

## But
Enrichir l'onglet « Courbe » d'une partie de Tarot avec quelques chiffres qui racontent cette partie. Hors sujet : les autres jeux, et ce que l'onglet Stats montre déjà (répartition des contrats et des bouts).

## Approches
1. **Chiffres liés à la courbe** (choisie par le propriétaire) : quatre cases et un petit tableau par joueur.
2. Répartition des contrats et des bouts de la partie : peu parlante sur une douzaine de donnes, et déjà dans « Général ».

## Ce qu'on voit
- **Contrats remplis** : « 7 sur 12 ».
- **Changements de meneur** : la première place passe d'un joueur à un autre. Une égalité en tête ne compte pas.
- **Plus gros gain** d'un joueur sur une donne, avec son nom et la donne.
- **Plus belle remontée** : plus forte hausse d'un joueur entre un creux et un sommet qui suit. (Claude) Un creux est un total juste après une perte : le départ à 0 n'en est pas un, sinon la première donne gagnée serait déjà une remontée.
- **Par joueur**, dans l'ordre du classement : prises remplies, donnes après lesquelles il est en tête (ex æquo compris), meilleure donne (son plus gros gain, preneur ou non).
- « — » quand il n'y a rien à montrer. (Claude) À égalité, le premier record reste.
- Dès la première donne, partie en cours ou terminée. Tout est recalculé, rien n'est enregistré.

## Plan
- [x] `tests/tarot-gamefacts.test.js`, puis `js/games/tarot/gamefacts.js` : `leadChanges(cumulative, ids)`, `comeback(cumulative, ids)`, `gameFacts(game)`.
- [x] `js/games/tarot/gamefactsview.js` : `gameFactsView({ game, name })`.
- [x] Champ facultatif `chartExtra` du type de jeu, affiché sous la courbe par `js/views/game.js`, qui ne cite aucun jeu.
- [x] `sw.js` (fichiers et cache v25), README, mémoire.
- [x] Essai dans le navigateur : 320 px, clair et sombre, noms longs, 3 à 5 joueurs, une seule donne, un autre jeu.
