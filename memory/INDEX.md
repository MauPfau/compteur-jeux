# Memory index

Short index of this project's memory. Loaded at every session start. Keep it brief.

- decisions.md: why things are the way they are (dated)
- lessons.md: traps and what to do instead
- backlog.md: ideas and tasks not yet planned

## Current state
- 2026-12-19 : app en ligne et installée sur le téléphone du propriétaire (Brave). Ajout le même jour (publié) : suppression de parties (« Trier » dans l'historique + bouton sur l'écran d'une partie).
- Web app statique (HTML/CSS/JS sans dépendance) : compteur de Tarot FFT à 3, 4 et 5 joueurs, historique, stats, courbe, règles, sauvegarde par fichier, installable et hors ligne (manifest + sw.js).
- Plan : docs/plans/2026-12-19-compteur-tarot.md, terminé. En ligne sur https://maupfau.github.io/compteur-tarot/ (GitHub Pages, branche main, dépôt public). Branche locale master → poussée sur main : `git push origin master:main` (toujours demander).
- Tester : `npm test`, `node scripts/check.mjs` ; serveur local : `node scripts/serve.mjs 8080`. Suivre une publication : `gh api repos/MauPfau/compteur-tarot/pages/builds/latest`.
