# Memory index

Short index of this project's memory. Loaded at every session start. Keep it brief.

- decisions.md: why things are the way they are (dated)
- lessons.md: traps and what to do instead
- backlog.md: ideas and tasks not yet planned

## Current state
- 2026-12-24 : lot 2 du multi-jeux (Skull King) publié avec l'accord du propriétaire, avec deux corrections de l'Uno. Plan : docs/plans/2026-12-24-multi-jeux-lot-2.md. Reste à essayer sur son téléphone.
- 2026-12-24 : plans écrits, à valider par le propriétaire : lot 3 Coinche (multi-jeux-lot-3.md), lot 4 Harmonies (multi-jeux-lot-4.md). À réaliser l'un après l'autre, ils touchent les mêmes fichiers communs.
- 2026-12-24 : lot 1 du multi-jeux terminé (page de choix, Tarot inchangé, Uno). Publié le 2026-12-24 avec son accord ; reste à vérifier sur son téléphone. Plan : docs/plans/2026-12-24-multi-jeux-lot-1.md. Suite dans backlog.md.
- 2026-12-19 : app en ligne et installée sur le téléphone du propriétaire (Brave). Ajout le même jour (publié) : suppression de parties (« Trier » dans l'historique + bouton sur l'écran d'une partie).
- Web app statique (HTML/CSS/JS sans dépendance) : compteur multi-jeux (js/games/<id>/ pour chaque jeu, js/views/ pour les écrans communs), historique, stats, courbe, règles, sauvegarde par fichier, installable et hors ligne (manifest + sw.js).
- Plan : docs/plans/2026-12-19-compteur-tarot.md, terminé. En ligne sur https://maupfau.github.io/compteur-tarot/ (GitHub Pages, branche main, dépôt public). Branche locale master → poussée sur main : `git push origin master:main` (toujours demander).
- Tester : `npm test`, `node scripts/check.mjs` ; serveur local : `node scripts/serve.mjs 8080`. Suivre une publication : `gh api repos/MauPfau/compteur-tarot/pages/builds/latest`.
