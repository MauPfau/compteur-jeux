# Charte de rendu : « Soirée jeux »

Direction choisie par le propriétaire le 2026-12-24. Tout le style est dans `css/app.css`.

- **Ambiance** : un fond clair et chaud (ou presque noir en sombre), des cartes blanches très arrondies, une couleur franche par jeu.
- **Une couleur par jeu** : trois variables dans `css/app.css`, en clair et en sombre, sous `[data-game='<id>']` : `--game` (fond, avec du texte blanc), `--game-ink` (la même teinte pour un texte), `--game-soft` (fond doux). Un jeu sans couleur prend le vert par défaut.
- **Un emblème par jeu** : champ `emblem` du type de jeu, le contenu d'un SVG de 24 × 24 d'une seule couleur. Dessins faits pour l'app : jamais le logo d'un éditeur.
- **Pictos** : au Loup-Garou, chaque personnage a le sien (`js/games/loupgarou/pictos.js`) : un emoji du téléphone, rien à télécharger, aucune illustration de l'éditeur. À côté du nom ; seul, uniquement pour une étape terminée du chemin de la nuit.
- **Couleurs d'état** : vert (`--pos`) et rouge (`--neg`) sont réservés aux gains et aux pertes, quel que soit le jeu. Leurs fonds doux (`--pos-soft`, `--neg-soft`) colorent un bloc entier, par exemple un contrat rempli ou chuté ; le résultat est toujours écrit aussi. Exception : sur la feuille d'Harmonies, une couleur désigne une catégorie (`--cat-*`), comme sur la feuille du jeu, toujours avec son symbole et une légende.
- **Hiérarchie** : sur l'écran d'une partie, le meneur est ce qu'on voit en premier, puis le bouton pour ajouter une donne.
- **Mesures** : tailles de texte `--t-*`, espacements `--s*`, rayons `--r-*`. Pas de couleur écrite en dur en dehors des variables.
- **Lisibilité** : contraste d'au moins 4,5 pour tout texte (contrôlé par `tests/design.test.js`), zones à toucher d'au moins 44 px de haut, aucun défilement horizontal de la page à partir de 320 px (seul un tableau à beaucoup de joueurs défile dans son cadre).
- **Polices** : celles du téléphone, aucune à télécharger.
