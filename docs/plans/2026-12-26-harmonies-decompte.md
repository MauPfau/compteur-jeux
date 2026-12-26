# Harmonies, décompte par catégorie : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** à Harmonies, saisir les points une catégorie à la fois pour toute la table, et afficher le résultat comme la feuille du jeu.

**Architecture:** une feuille reste une « donne » par joueur, mais elle garde des points et peut être incomplète. Les écrans et données communs gagnent des champs facultatifs dans `sheet` du type de jeu ; 7 Wonders ne les déclare pas et ne change pas. L'ancienne forme (éléments comptés) est isolée dans `legacy.js` et convertie en points à la lecture, sans rien écrire.

**Tech Stack:** HTML, CSS, JavaScript (modules ES), tests avec `node --test`. Aucune dépendance.

**Spec:** `docs/plans/2026-12-26-harmonies-decompte-design.md`

risk: normal

## Global Constraints

- Aucune dépendance. Textes, documents et commits en français. Pas d'`innerHTML`.
- Les écrans communs ne citent aucun jeu ; 7 Wonders garde sa saisie et son tableau.
- La clé `compteur-harmonies` ne change pas ; ouvrir d'anciennes données n'écrit rien.
- Case vide (`null`) = pas encore compté ; 0 = zéro point.
- Entiers de 0 à 99 par carte ou sanctuaire, de 0 à 200 pour les autres cases.
- Ordre : Arbres, Montagnes, Champs, Bâtiments, Eau, Animaux, puis selon les réglages Sanctuaires, Esprit, Murmures.
- Charte `docs/charte-rendu.md` : contraste d'au moins 4,5 en clair et en sombre, zones à toucher de 44 px, pas de défilement horizontal de la page à 320 px. Symboles dessinés pour l'app.
- Tout nouveau fichier va dans `ASSETS` de `sw.js`, dans la tâche qui le crée.
- Publier (`git push`) demande l'accord du propriétaire.

## Review Focus

1. Partie commencée avec l'ancienne version, une feuille sur deux remplie : le décompte reprend, la feuille déjà remplie garde ses points (tâche 2).
2. Case laissée vide, ou cartes effacées puis retour : jamais un zéro inventé, jamais une carte effacée qui revient (tâche 3).
3. Bouton retour d'Android au milieu d'un écran : ce qui est tapé et valide est gardé ; un texte illisible n'écrase rien (tâche 3).
4. App ouverte dans deux pages : valider une catégorie n'efface pas celle que l'autre page vient d'enregistrer (tâche 1).
5. Nom de 30 caractères, 10 cartes Animal, total à trois chiffres : la feuille reste lisible à 320 px (tâche 4).

---

### Task 1 : feuilles incomplètes dans les données et écrans communs

**Files:** Modify `js/store.js`, `js/results.js`, `js/sheetstats.js`, `js/views/sheet.js`, `js/games.js` (forme du type) · Test `tests/sheet.test.js`

**Interfaces — Produces:**
- Champs facultatifs de `type.sheet` :
  - `isComplete(deal, options): boolean` (absent : toute feuille enregistrée est complète)
  - `progress(game): { label: string, done: number, total: number }` (absent : « Feuilles remplies »)
  - `resume(game): string`, texte du bouton qui reprend la saisie. S'il est déclaré, ce bouton mène à `/partie/<id>/donne` et remplace les boutons par joueur (« remplir », « corriger »)
  - `view({ game, deals, name, href }): Node`, remplace le tableau ; `href(key)` rend l'adresse `/partie/<id>/donne/<key>`, et `href` vaut `null` si la partie est terminée
- `store.updateSheets(gameId, change)`, avec `change(sheet|null, playerId) => sheet` : appelée pour chaque joueur sur les données à jour, une seule écriture ; tout ou rien si une feuille est refusée
- `missingSheets(type, game)` compte aussi les feuilles incomplètes ; `progress(type, game)` de `js/views/sheet.js` rend toujours un texte, « <label> : <done> sur <total> »

- [x] **Step 1 : tests** dans `tests/sheet.test.js`, avec `partial = { ...sheetGame, sheet: { ...sheetGame.sheet, isComplete: (d) => d.pts !== null } }`
  - `updateSheets` sur une partie sans feuille en crée une par joueur ; rappelée, elle garde `id` et `createdAt` de chacune
  - une feuille refusée par `validateDeal` : l'erreur est levée et aucune feuille n'a changé ; partie terminée : `/Cette partie est terminée\./`
  - deux magasins sur le même `memoryStorage()` : le premier change `pts`, puis le second change `cubes` avec `(s) => ({ ...s, cubes: 3 })` ; les deux valeurs sont là
  - `pts: null` pour C : `missingSheets` = `[C]`, `finishGame` lève `/Il manque la feuille de C\./`, l'import d'une partie en cours passe, celui de la même partie avec `finishedAt: 1` est refusé
  - `sheetStats({ ...partial }, ['pts'], state)` ignore la feuille incomplète ; `progress` rend « Feuilles remplies : 2 sur 3 », puis « Cases : 1 sur 4 » si `sheet.progress` rend `{ label: 'Cases', done: 1, total: 4 }`
- [x] **Step 2 :** `node --test tests/sheet.test.js` → échec (`updateSheets` absent)
- [x] **Step 3 : réalisation.** `updateSheets` entre dans la liste des fonctions précédées de `sync()`. `missingProblem` reçoit aussi `options` à l'import. Le tableau commun affiche « — » pour un point `null`. La barre d'avancement suit `progress`.
- [x] **Step 4 :** `bash .claude/verify.sh` → tout passe, tests de 7 Wonders inchangés
- [x] **Step 5 :** commit `refactor: feuilles de score incomplètes, saisie et affichage propres au jeu`

### Task 2 : points et anciennes feuilles d'Harmonies

**Files:** Rename `js/games/harmonies/scoring.js` → `legacy.js` · Create `js/games/harmonies/scoring.js`, `tests/fixtures/harmonies-v1.json` · Modify `js/games/harmonies/{deal,index,options,stats}.js`, `sw.js` · Test `tests/harmonies.test.js`, `tests/design.test.js`

**Interfaces:**
- Consumes: `isComplete`, `progress`, `resume`, `updateSheets` (tâche 1)
- Produces, dans `scoring.js` :
  - feuille : `{ playerId, points: { trees, mountains, fields, buildings, water, spirit, whispers }, animals: number[]|null, sanctuaries: number[]|null, cubes }`, chaque point valant `number|null`
  - `CARD_KEYS = ['animals', 'sanctuaries']`, `MAX_CARD = 99`, `MAX_POINTS = 200`, `emptySheet(playerId)`
  - `rows(options): { key, label, hint }[]`, dans l'ordre des contraintes
  - `toPoints(deal, options)` : feuille en points, convertie si elle est ancienne
  - `valueOf(sheet, key)`, `withValue(sheet, key, value)` (nouvelle feuille, `cubes` gardé)
  - `scoreDeal(...)` : comme avant ; `parts[key]` vaut `null` si la catégorie n'est pas comptée, `total` additionne le reste
  - `isCounted(game, key)`, `nextCategory(game, afterKey?): key|null` (première catégorie incomplète, après `afterKey` s'il est donné)
- Produces, dans `legacy.js` : `isLegacy(deal)` (pas de champ `points`), `cleanLegacy`, `legacyErrors`, `fromLegacy(deal, options)`

- [x] **Step 1 : figer l'existant, avant tout changement.** Avec le code actuel, exporter dans `tests/fixtures/harmonies-v1.json` les joueurs Anne et Benoît et cinq parties : quatre terminées, faces A, B, C, D avec les trois modules, Anne à `trees [2,1,1], mountains [1,2,0], fields 2, buildings 2, water 4, animals [16,9], spirit 10, sanctuaries [5,4], whispers { alone: 2, shared: 1 }`, Benoît à la feuille vierge ; une en cours, face A, sans module, avec la seule feuille d'Anne.
- [x] **Step 2 : tests**
  - fixture importée : totaux d'Anne 118, 130, 124, 125 (faces A à D) ; `parts` de la face D : 17, 7, 12, 10, 8, 25, 27, 10, 9 dans l'ordre des catégories ; ouvrir un magasin sur ces données et calculer n'écrit rien (`setItem` jamais appelé)
  - partie en cours de la fixture : après `updateSheets` avec `withValue(sheet ? toPoints(sheet, options) : emptySheet(id), 'trees', …)`, le total d'Anne n'a pas changé et `nextCategory` rend `'mountains'`
  - feuille photographiée, options `sanctuaries` et `whispers` : totaux 111, 97, 117 (valeurs du tableau « Vérification » de la conception)
  - `null` partout : `total` 0, `parts.trees` `null`, feuille incomplète ; 0 partout avec `animals: []` : complète ; `spirit: null` ne compte pas comme manquant sans le module Esprits
  - refus : `trees: 201`, `1.5`, `-1` → `/Arbres/` ; `animals: [100]` → `/Animaux/`
  - `describeOptions` : « Face B · Esprits » pour une ancienne partie, « Esprits » sans face, `null` sans rien ; `validateOptions({ …, side: null })` accepté, `'E'` refusé
  - `leaderText` d'une partie neuve (`tests/design.test.js`) : « Catégories comptées : 0 sur 6 »
  - les tests actuels de barème par face restent, avec des feuilles de l'ancienne forme
- [x] **Step 3 :** `node --test tests/harmonies.test.js` → échec attendu
- [x] **Step 4 : réalisation.** `DEFAULTS.side` devient `null`, calculé comme la face A pour une ancienne feuille ; le choix de la face quitte `options.js`. L'ancien `deal.js` lit ses constantes dans `legacy.js` en attendant la tâche 3. Rappels de barème (`hint`), à reprendre tels quels :
  - Arbres : « Taille 1, 2, 3 : 1, 3, 7 points (face D : 2, 4, 9, et 0 sur une case aride). »
  - Montagnes : « Taille 1, 2, 3 : 1, 3, 7 points, si elle en touche une autre. »
  - Champs : « 5 points par champ d'au moins 2 jetons (face D : 6, si l'un est sur une case ordinaire). »
  - Bâtiments : « 5 points avec au moins 3 couleurs autour (face C : 8 points, 4 couleurs). »
  - Eau : « Rivière de 1 à 6 jetons : 0, 2, 5, 8, 11, 15, puis 4 par jeton (face B : 5 par île). »
  - Animaux : « Par carte, même incomplète : le plus grand nombre qui n'a plus de cube. »
  - Sanctuaires : « Pour chacun, 3 points par case voisine de l'une de ses 2 couleurs. »
  - Esprit : « Points de la carte, 0 si son cube n'est pas posé. »
  - Murmures : « 2 points par cube seul, 5 par cube qui partage sa case avec un Animal ou un Esprit. »
- [x] **Step 5 :** `bash .claude/verify.sh` → tout passe ; commit `feat: feuilles d'Harmonies en points, anciennes parties conservées`

### Task 3 : saisie par catégorie

**Files:** Create `js/games/harmonies/entry.js` · Rewrite `js/games/harmonies/deal.js` · Modify `js/games/harmonies/legacy.js` (retirer ce qui ne sert plus), `js/games/harmonies/index.js`, `css/app.css`, `sw.js` · Test `tests/harmonies.test.js`

**Interfaces:**
- Consumes: `store.updateSheets` (tâche 1) ; `rows`, `toPoints`, `valueOf`, `withValue`, `emptySheet`, `nextCategory`, `CARD_KEYS` (tâche 2)
- Produces:
  - `readCategory(key, typed, validated)` dans `entry.js` ; `typed` est un texte, ou une liste de textes pour les cartes. Rend la valeur à ranger, ou lève une `Error` en français
  - `dealView(ctx, gameId, askedKey?)` : sans clé, enchaînement depuis la première catégorie incomplète ; avec une clé de catégorie, correction de celle-ci ; clé inconnue = sans clé
  - `resume(game)` : « Commencer le décompte », puis « Continuer : Bâtiments »

- [x] **Step 1 : tests de `readCategory`**
  - points : `'18'` → 18, `'0'` → 0, `''` → `null` ; `'1o'`, `'201'` → `/Arbres : un nombre entier de 0 à 200/`
  - cartes : `['16', '', '13']` → `[16, 13]` ; `['100']` → `/Animaux : de 0 à 99 points par carte/`
  - cartes toutes vides : validé → `[]` ; non validé → `null` (corrigé après la relecture : effacer n'est pas compter zéro)
  - ajouté après la relecture : `mergeCategory(key, { shown, typed, current, validated })`, ce qui n'a pas été touché garde la valeur enregistrée entre-temps par une autre page
  - `resume` : partie neuve, puis partie où seuls les Arbres sont comptés → « Continuer : Montagnes »
- [x] **Step 2 :** `node --test tests/harmonies.test.js` → échec attendu
- [x] **Step 3 : réalisation de l'écran**
  - titre de la catégorie, « 1 / 8 », rappel de barème, puis une ligne par joueur ; `inputmode: 'numeric'`, première case en `autofocus`, « Entrée » passe à la case suivante, puis au bouton principal
  - cartes : une case par carte, plus une vide au départ, « + » (`aria-label` « Ajouter une carte pour Anne ») en ajoute une et y place le curseur ; somme du joueur à droite ; les cases vont à la ligne
  - enchaînement : « Précédent » sauf sur la première catégorie, « Suivant : <catégorie> » selon `nextCategory(game, key)`, « Voir la feuille » s'il n'y en a plus. Correction : « Enregistrer » seul, retour à la feuille
  - Suivant, Voir la feuille et Enregistrer valident (`validated: true`) ; Précédent et tout retour enregistrent sans valider
  - valeur refusée : message dans `problemBox`, texte gardé, on reste sur l'écran, y compris avec la flèche de l'en-tête
  - bouton retour d'Android : un écouteur `hashchange` en phase de capture, retiré après usage, enregistre avant que `js/app.js` ne redessine ; si une valeur est refusée, rien n'est enregistré et un `toast` le dit. Ne rien écrire si rien n'a changé
  - partie terminée : `messagePage`, comme aujourd'hui
- [x] **Step 4 :** `bash .claude/verify.sh` → tout passe
- [x] **Step 5 : contrôle dans un navigateur** (serveur `compteur-tarot` de `.claude/launch.json`, données de test sauvegardées puis remises) : saisir la feuille photographiée ; recharger après Bâtiments, « Continuer : Eau » s'affiche ; retour du navigateur au milieu d'un écran, valeurs gardées ; retour avec « 1o » tapé, ancienne valeur intacte
- [x] **Step 6 :** commit `feat: Harmonies se compte une catégorie à la fois`

### Task 4 : la feuille du jeu

**Files:** Create `js/games/harmonies/sheetview.js`, `js/games/harmonies/symbols.js` · Modify `js/games/harmonies/scoring.js`, `js/games/harmonies/index.js`, `js/games/harmonies/deal.js` (symbole dans le titre), `css/app.css`, `sw.js` · Test `tests/harmonies.test.js`, `tests/design.test.js`

**Interfaces:**
- Consumes: `sheet.view({ game, deals, name, href })` (tâche 1), `toPoints` (tâche 2)
- Produces: `sheetColumns(deal|null, options): { boxes: { key: string, value: number|null }[], subtotal: number }[]` dans `scoring.js` ; `SYMBOLS: Record<key, string>` (tracé d'un SVG de 24 × 24, une couleur) ; variables CSS `--cat-<key>` sous le sélecteur `.harmonies-sheet`

- [x] **Step 1 : tests**
  - `sheetColumns` de J. (feuille photographiée) : sous-totaux 30, 62, 19 ; colonne 2 = cinq cases 16, 13, 16, 15, 2 ; colonne 3 = sanctuaire 15 puis murmures 4
  - sans extension : deux colonnes ; feuille `null` : cinq cases vides et une case Animaux vide ; `animals: []` : une case à 0
  - ancienne feuille (fixture, face D) : sanctuaires en points, 15 et 12
  - `SYMBOLS` a une entrée par clé de `rows` avec tous les modules ; contraste de `text` sur chaque `--cat-*` d'au moins 4,5 en clair et en sombre
- [x] **Step 2 :** `node --test tests/harmonies.test.js tests/design.test.js` → échec attendu
- [x] **Step 3 : réalisation**
  - un bloc par joueur dans une grille `repeat(auto-fit, minmax(136px, 1fr))` : nom sur une ligne coupé par « … » (`title` complet), colonnes, sous-totaux reliés par « + », total précédé de « = »
  - chaque case est un lien vers sa catégorie, haut d'au moins 44 px, `aria-label` « Anne, Arbres : 18 points, corriger » ou « Anne, Arbres : pas encore compté » ; partie terminée : texte simple, sans lien
  - symbole de la catégorie au-dessus de sa première case ; légende sous les blocs (symbole et nom), seulement pour les catégories de la partie
  - feuille incomplète : sous-totaux et total en `--muted`
  - teintes : arbres vert, montagnes gris, champs jaune, bâtiments rouge, eau bleu, animaux orange, sanctuaires brun, esprit rose, murmures violet
- [x] **Step 4 :** `bash .claude/verify.sh` → tout passe
- [x] **Step 5 : contrôle dans un navigateur** à 320, 360 et 412 px, en clair et en sombre, à 2, 3 et 4 joueurs, dont un nom de 30 caractères et 10 cartes Animal : pas de défilement de la page, deux blocs de front, chiffres entiers ; égalité en tête, terminer, rouvrir, corriger une case ; anciennes parties de la fixture ; 7 Wonders inchangé. Capture de la feuille photographiée envoyée au propriétaire
- [x] **Step 6 :** commit `feat: résultat d'Harmonies présenté comme la feuille du jeu`

### Task 5 : documents et version hors ligne

**Files:** Modify `sw.js`, `tests/sw.test.js`, `README.md`, `docs/charte-rendu.md`, `js/games.js` (relecture de la forme du type), `memory/INDEX.md`, `memory/decisions.md`, `memory/backlog.md`

- [x] **Step 1 :** `tests/sw.test.js` : ajouter `compteur-v11` aux caches présents et `compteur-v10` aux caches supprimés → échec ; `CACHE = 'compteur-v11'` → passe
- [x] **Step 2 :** README, section « À Harmonies » : saisie par catégorie, points déjà additionnés, animaux carte par carte, feuille du jeu, plus de choix de face. Charte : sur cette feuille, les couleurs désignent des catégories, et non des gains ou des pertes
- [x] **Step 3 :** mémoire : décisions du propriétaire (saisie 1, points additionnés) et de Claude (case vide, face retirée, `legacy.js`) ; état courant, « à essayer sur son téléphone » ; backlog : idée « Tout sauvegarder » (un fichier pour tous les jeux), proposée et mise de côté
- [x] **Step 4 :** `bash .claude/verify.sh` → tout passe ; commit `docs: décompte par catégorie à Harmonies`
- [x] **Step 5 :** montrer le résultat au propriétaire et demander son accord avant de publier
