# compteur-tarot

Language: reply, write docs, memory and commit messages in French. Keep code, file and technical names unchanged.

## About this project
Web app installable (PWA) pour le téléphone Android du propriétaire : compteur de points multi-jeux (Tarot, barème FFT ; Uno ; Skull King ; Coinche ; Harmonies ; 7 Wonders ; 7 Wonders Duel) et app companion pour Magic, pour Zombicide (progression des survivants), pour le meneur du Loup-Garou et pour les Échecs (pendule), avec une page d'accueil qui demande le jeu.
Chaque jeu est indépendant (joueurs, parties, stats, sauvegarde) et décrit dans `js/games/<id>/` ; les écrans communs (`js/views/`) ne citent aucun jeu.
Historique des parties, statistiques par joueur et page de règles, en remplacement des apps du Play Store ; publiée sur GitHub Pages.

## Project specifics
- Check the project with the harness verify step (it runs `.claude/verify.sh`).
- Charte de rendu : `docs/charte-rendu.md` (une couleur et un emblème par jeu).
- Plans live in `docs/plans/`. Memory lives in `memory/`.
- Extra "always asks" for this project: (none yet)
