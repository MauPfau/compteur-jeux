# Compteur de Tarot

Fichier final : `docs/plans/2026-12-19-compteur-tarot.md`

## Goal
Une web app installable sur le téléphone Android du propriétaire (icône sur l'écran d'accueil, marche sans réseau) pour compter les points au Tarot à 3, 4 et 5 joueurs selon le barème officiel FFT, avec historique, statistiques et page de règles, en remplacement des apps du Play Store.

## Done when
- Sur le téléphone, l'adresse `https://maupfau.github.io/compteur-tarot/` s'ouvre, l'app peut être ajoutée à l'écran d'accueil et fonctionne en mode avion.
- On crée une partie à 3, 4 ou 5 joueurs en choisissant des joueurs enregistrés (ou en en ajoutant un nouveau).
- On saisit une donne : preneur, contrat, partenaire (à 5, ou « seul »), nombre de bouts, points de l'attaque (ou de la défense), petit au bout, poignées, chelem ; l'app affiche « gagné/chuté de X » et les points de chacun avant de valider.
- Les scores suivent le barème FFT et la somme des scores d'une donne vaut toujours 0.
- On peut toucher une donne pour la modifier ou la supprimer ; les totaux se recalculent.
- « Terminer la partie » affiche le classement final ; une partie terminée se rouvre depuis l'historique.
- Une courbe montre l'évolution des scores de chaque joueur dans la partie.
- Une page Statistiques montre par joueur : parties jouées / gagnées, score cumulé, prises et % réussies, prises par contrat, records (meilleure/pire donne, plus gros score de partie), primes (petits au bout, poignées, chelems).
- Une page Règles montre un résumé écrit par nous (déroulement, contrats, comptage, primes) et un lien vers le règlement officiel FFT.
- Exporter crée un fichier de sauvegarde ; Importer le recharge sans rien effacer.
- L'affichage suit le thème clair/sombre du téléphone, avec de gros boutons.

## Steps
- [x] 1. Socle et vérification : `package.json` sans dépendance, script `npm test` (`node --test`), `scripts/check.mjs` (fichiers référencés présents, manifeste JSON valide, liste du cache hors ligne à jour), `.claude/verify.sh` qui lance les deux.
- [ ] 2. Moteur de calcul `js/scoring.js` (fonctions pures) + tests `tests/scoring.test.js` : seuils 56/51/41/36, (25 + écart) × contrat (Petite 1, Garde 2, Garde sans 4, Garde contre 6), petit au bout 10 × contrat au camp qui l'a mené, poignées 20/30/40 au camp gagnant, chelem (annoncé réussi +400, annoncé chuté −200, non annoncé réussi +200, chelem de la défense +200), répartition à 3/4 (preneur × (n−1)), à 5 (preneur × 2, partenaire × 1, preneur seul × 4), saisie par points de la défense, demi-points, somme nulle. Vérifier les cas limites (arrondi des demi-points, URL du PDF FFT) avec `researcher`.
- [ ] 3. Données `js/store.js` + tests : joueurs (ajout, renommage, suppression seulement s'ils n'ont joué aucune partie), parties, donnes, partie en cours, format versionné dans le stockage du navigateur, export en fichier JSON, import par fusion (sans doublon, sans effacer), calcul des statistiques `js/stats.js` testé.
- [ ] 4. (UI) Accueil et nouvelle partie : reprendre la partie en cours, nouvelle partie (3/4/5 joueurs choisis dans la liste, ajout rapide d'un joueur, ordre autour de la table), historique des parties (date, joueurs, gagnant), navigation vers Stats / Règles / Sauvegarde.
- [ ] 5. (UI) Écran de partie : tableau des donnes et totaux, formulaire de saisie d'une donne avec aperçu du résultat avant validation, modifier/supprimer une donne (avec confirmation), Terminer la partie → classement final, rouvrir une partie terminée.
- [ ] 6. (UI) Courbe des scores de la partie (SVG dessiné par nous, une couleur par joueur, légende).
- [ ] 7. (UI) Page Statistiques par joueur.
- [ ] 8. (UI) Page Règles (résumé + lien FFT) et page Sauvegarde (Exporter / Importer avec message de résultat).
- [ ] 9. (UI) App installable et hors ligne : manifeste, icônes, service worker qui met tout en cache ; thème clair/sombre auto finalisé ; contrôle `ui-checker` à taille téléphone.
- [ ] 10. Publication (système en ligne : GitHub, dépôt `MauPfau/compteur-tarot`) : demander l'OK au propriétaire, puis rendre le dépôt public, pousser la branche `main`, activer GitHub Pages (branche `main`, racine), vérifier que l'adresse répond. Aucune autre action en ligne.

## Decisions
- (owner) 3, 4 et 5 joueurs ; à 5, appel au Roi.
- (owner) Barème FFT complet, y compris chelem.
- (owner) Saisie par points de l'attaque + nombre de bouts (bouton pour saisir plutôt les points de la défense).
- (owner) Historique de toutes les parties, joueurs réutilisables, reprise de la partie en cours, statistiques (les quatre familles).
- (owner) Extras : modifier/supprimer une donne, courbe des scores, page de règles. Pas d'indicateur de donneur, pas de partage.
- (owner) Page Règles : résumé écrit par nous + lien vers le PDF officiel (le règlement FFT est protégé, le site est public).
- (owner) Fin de partie par un bouton « Terminer » ; une partie terminée reste consultable et peut être rouverte.
- (owner) Sauvegarde par Exporter / Importer un fichier, sans compte ni serveur.
- (owner) Thème clair/sombre automatique, accents vert « tapis », gros boutons.
- (owner) Publication sur GitHub Pages, dépôt rendu public ; OK demandé au moment de publier.
- (Claude) HTML, CSS et JavaScript simples (modules ES), sans framework ni étape de construction : rien à installer, facile à publier sur Pages.
- (Claude) Aucune dépendance ; tests avec le lanceur intégré de Node (`node --test`).
- (Claude) Données dans le stockage local du navigateur (localStorage), format JSON versionné ; rien n'est envoyé ailleurs.
- (Claude) Import = fusion par identifiant, jamais d'effacement, pour éviter toute perte.
- (Claude) Toutes les poignées annoncées (attaque ou défense) vont au camp gagnant la donne, comme le dit le règlement FFT ; une donne où tout le monde passe n'est pas enregistrée.
- (Claude) « Partie gagnée » = 1er au classement d'une partie terminée (ex æquo comptent tous).
- (Claude) Courbe en SVG fait main plutôt qu'une bibliothèque de graphiques.
- (Claude) Fichiers à la racine (`index.html`, `css/`, `js/`, `icons/`), tests dans `tests/`, pour que Pages serve la racine telle quelle.

## Verify
npm test
node scripts/check.mjs

## Risk
risk: high
La dernière étape publie le site et rend le dépôt public.

## Always asks
- Rendre le dépôt GitHub public.
- Pousser sur `main` (cela met à jour le site publié).
