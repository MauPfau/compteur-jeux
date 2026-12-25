# Tarot, nombre de donnes et feuille FFT : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** choisir un nombre de donnes en créant une partie de Tarot, et lire les scores sur une feuille de marque comme celle de la FFT.

**Architecture:** le nombre de donnes est un réglage du jeu (`options`, comme Harmonies) et sa fin passe par `ending` (comme la Coinche). La feuille est un onglet que le type de jeu ajoute à l'écran de partie commun (`extraTab`, nouveau champ facultatif) ; son calcul est séparé de son affichage.

**Tech Stack:** HTML, CSS, JavaScript (modules ES), tests avec `node --test`. Aucune dépendance.

**Spec:** `docs/plans/2026-12-25-tarot-feuille-fft-design.md`

risk: normal

## Global Constraints

- Aucune dépendance. Textes, documents et commits en français. Pas d'`innerHTML`.
- Les écrans communs ne citent aucun jeu ; les autres jeux ne changent pas.
- La clé `compteur-tarot` et `tests/fixtures/tarot-v1.json` ne changent pas ; ouvrir d'anciennes données n'écrit rien.
- Charte `docs/charte-rendu.md` : contraste d'au moins 4,5, zones à toucher de 44 px, pas de défilement horizontal de la page à 320 px.
- Tout nouveau fichier va dans `ASSETS` de `sw.js`. `CACHE` passe à `compteur-v8`, avec `tests/sw.test.js`.
- Publier demande l'accord du propriétaire.

## Review Focus

1. Champ illisible, à zéro ou négatif (« 1o », « 0 ») : message clair, partie non créée, texte tapé conservé (tâche 1).
2. Ancienne partie ou ancienne sauvegarde sans nombre de donnes : s'ouvre, s'importe et se joue comme avant (tâche 1).
3. Donne supprimée après l'annonce de fin, ou donne ajoutée en plus : l'annonce disparaît, ou reste avec un compte juste (tâche 1).
4. Donne à 0 point (possible avec un chelem annoncé raté) : un 0 s'affiche, pas une case vide (tâche 2).
5. Onglet Feuille FFT ouvert, puis passage à un autre jeu : l'onglet Scores s'affiche, pas un écran vide (tâche 3).

---

### Task 1 : nombre de donnes prévu

**Files:** Create `js/games/tarot/options.js` · Modify `js/games/tarot/index.js`, `js/views/game.js`, `js/games.js` (forme du type), `sw.js`, `tests/sw.test.js` · Test `tests/tarot-options.test.js`

**Interfaces — Produces:**
- `DEFAULTS = { dealCount: null }`, `validateOptions(options): string|null`, `cleanOptions(options): { dealCount: number|null }` (convertit le texte tapé), `describeOptions(options, game): string|null`, `ending(game): null | { message, canAdd: true }`, `optionsView(options, onChange): Node`
- `type.options.describe(options, game)` : la partie devient un second argument, facultatif pour les autres jeux.

- [ ] **Step 1 : tests** (`tests/tarot-options.test.js`, avec un vrai `createStore(tarot, memoryStorage())`)
  - créer avec `{ dealCount: '12' }` range `12` ; avec `''`, ou sans réglage, range `null`
  - `'1o'`, `'0'`, `'-3'`, `'2,5'` lèvent `/nombre de donnes doit être un nombre entier supérieur à zéro/i` et aucune partie n'est créée
  - `ending` : `null` à 1 donne sur 2 ; « Les 2 donnes prévues sont jouées. » à 2 et à 3, `canAdd: true` ; de nouveau `null` après suppression ; « La donne prévue est jouée. » pour 1 ; toujours `null` sans nombre
  - `describeOptions` : « 0 donne sur 12 », « 5 donnes sur 12 », « 13 donnes (12 prévues) », `null` sans nombre
  - export puis import garde `12` ; `tarot-v1.json` importé donne `null`
- [ ] **Step 2 :** `node --test tests/tarot-options.test.js` → échec (module absent)
- [ ] **Step 3 : réalisation.** Champ « Nombre de donnes (facultatif) », `id: 'deal-count'`, `inputmode: 'numeric'`, classe `target`, saisie avec `redraw: false`. Aide sous le champ : « Laisse vide pour jouer sans limite. »
- [ ] **Step 4 :** `bash .claude/verify.sh` → tout passe
- [ ] **Step 5 :** commit `feat: nombre de donnes prévu au Tarot`

### Task 2 : calcul de la feuille de marque

**Files:** Create `js/games/tarot/marksheet.js` · Modify `sw.js` · Test `tests/marksheet.test.js`

**Interfaces — Produces:** `markSheet(playerIds, deals): { rows, totals, balance }`, où `deals` est `computeGame(...).deals` ; `rows[i]` = `{ deal, cells }` avec `cells[id] = { plus: number|null, minus: number|null }` (`cells` vaut `null` si la donne est illisible) ; `totals[id]` a la même forme ; `balance[id]` est un nombre signé.

- [ ] **Step 1 : tests**
  - exemple du règlement, 5 vraies donnes (Est garde +318, Ouest garde sans +228, Sud prise −126, Nord garde +276, Sud garde +1746) : totaux 318/764, 1746/400, 360/750, 270/780 ; bilans −446, 1346, −390, −510, de somme nulle
  - donne à 0 point : `plus: 0`, `minus: null` ; colonne sans aucun point : total `null`
  - donne illisible (`result: null`) : `cells: null`, ignorée dans les totaux
  - à 5 joueurs, le bilan égale `computeGame(...).totals`
- [ ] **Step 2 :** `node --test tests/marksheet.test.js` → échec
- [ ] **Step 3 :** réaliser `markSheet`
- [ ] **Step 4 :** test → passe ; commit `feat: calcul de la feuille de marque FFT`

### Task 3 : onglet « Feuille FFT »

**Files:** Create `js/games/tarot/marksheetview.js` · Modify `js/games/tarot/index.js`, `js/views/game.js`, `js/games.js`, `css/app.css`, `sw.js` · Test `tests/results.test.js` ou `tests/views.test.js` pour `tabsOf`

**Interfaces:**
- Consumes: `markSheet` (tâche 2)
- Produces: champ facultatif du type de jeu `extraTab: { key: string, label: string, view: ({ ids, deals, name, rowAttrs }) => Node }` ; `tabsOf(type): [key, label][]` et `openTab(type, key): string` (retombe sur `'scores'`), exportés par `js/views/game.js` ; `rowAttrs(deal, i)` rend les attributs d'une ligne (toucher, clavier, partie terminée).

- [ ] **Step 1 : tests** : `tabsOf(tarot)` = Scores, Feuille FFT, Courbe ; `tabsOf(uno)` = Scores, Courbe ; `openTab(uno, 'feuille')` = `'scores'` ; `openTab(tarot, 'feuille')` = `'feuille'`
- [ ] **Step 2 :** échec attendu, puis réalisation. En-tête sur deux lignes comme la feuille FFT : « Nom » et les joueurs (deux colonnes chacun), puis « Contrat » et + / −. Pied : Total, puis Bilan. Nombres sans séparateur de milliers ni signe, sauf le − d'un bilan négatif.
- [ ] **Step 3 : contrôle dans un navigateur**, à 320, 360 et 412 px, clair et sombre, avec l'exemple du règlement et une partie à 5 : pas de défilement de la page, feuille entière à 360 px pour 4 joueurs, ligne touchée = donne ouverte, partie terminée = lecture seule, passage à l'Uno
- [ ] **Step 4 :** `bash .claude/verify.sh` → tout passe ; commit `feat: onglet Feuille FFT au Tarot`

### Task 4 : documents

**Files:** Modify `README.md`, `memory/INDEX.md`, `memory/decisions.md`

- [ ] Décrire les deux ajouts et le champ `extraTab` ; noter l'état (non publié) ; commit `docs: nombre de donnes et feuille FFT au Tarot`
