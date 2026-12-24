# Lot 4 : Harmonies, plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** une partie d'Harmonies se compte à la fin, avec une feuille de score par joueur, sur les quatre faces du plateau et avec les modules de Crescendo.

**Architecture:** la base commune apprend trois choses facultatives : des réglages choisis à la création de la partie, des feuilles de score (une par joueur) à la place des manches, et une valeur de départage en cas d'égalité en tête. Une feuille est rangée comme une donne qui porte l'identifiant de son joueur : sauvegarde, import et corrections marchent donc comme pour les autres jeux. Harmonies est ensuite un nouveau type de jeu dans `js/games/harmonies/`.

**Tech Stack:** HTML, CSS, JavaScript (modules ES), tests avec `node --test`. Aucune dépendance.

**Spec:** `docs/plans/2026-12-24-multi-jeux-design.md`, section 6 « Harmonies »

**Ordre :** après le lot 3 (Coinche). Les deux lots modifient `js/results.js`, `js/views/game.js` et `js/views/home.js` : ne pas les réaliser en même temps.

risk: normal

## Global Constraints

- Aucune dépendance, aucune étape de construction. Textes, documents et commits en français. Pas d'`innerHTML`.
- Calculs et données du Tarot, de l'Uno, du Skull King et de la Coinche inchangés ; leurs tests passent sans changement. Seul `js/games/skullking/deal.js` change, pour importer `counter` et `fold` depuis leur nouvelle place.
- Aucun écran commun ne cite un jeu ni ne teste son identifiant.
- Clé de stockage : `compteur-harmonies`. Une feuille garde les **éléments comptés**, jamais les points calculés.
- Les règles qui protègent les données sont dans `js/store.js`, pas seulement dans les écrans : une page restée ouverte ne doit jamais produire une partie que l'app refuse de réimporter.
- Tout nouveau fichier de `js/` entre dans `ASSETS` de `sw.js` dans la même tâche.
- Hors périmètre : mode solo et soleils, calcul de l'effet des cartes Esprit.
- Vérification à la fin de chaque tâche : `bash .claude/verify.sh` (attendu : `fail 0`, `check : OK`). Les nombres de tests ci-dessous s'ajoutent à **N**, le nombre de tests de `master` au départ (97 si le lot 3 suit son plan sans test de plus).
- Branche : `harmonies`. **Ne rien pousser sans l'accord du propriétaire.**

## Review Focus

1. Remplir deux feuilles sur trois, fermer l'app, revenir : les deux feuilles sont là, la troisième reste à remplir (tâches 1 et 4).
2. Taper les points d'une carte Animal et valider la feuille sans toucher « Ajouter » : l'app le signale au lieu d'oublier la carte (tâche 4).
3. Égalité en tête, cubes saisis, puis correction d'une feuille qui casse l'égalité : les cubes ne comptent plus (tâche 1).
4. Une page restée ouverte efface une feuille ou en ajoute une deuxième au même joueur : refusé (tâche 1).
5. Feuille complète avec tous les modules à 4 joueurs, sur un écran de 375 px : tableau et saisie lisibles (tâche 4).

## Décisions

- (propriétaire) Pulse et Crescendo pris en compte ; barème et contrôles de la spécification.
- (Claude) Les réglages sont fixés à la création et rappelés en haut de chaque feuille (« Face B · Esprits »). En cas d'erreur, on recrée la partie.
- (Claude) Les compteurs partent de 0, car beaucoup de lignes valent vraiment 0 ; les îles partent de 1, le minimum du livret. Le total de chaque ligne est affiché pendant la saisie.
- (Claude) Une partie ne se termine que si toutes les feuilles sont remplies : le classement et les stats n'ont pas de sens sans elles.
- (Claude) Le nombre de cubes du départage est rangé dans la feuille du joueur. Il ne sert qu'entre joueurs à égalité.
- (Claude) Les moyennes par catégorie ne portent que sur les parties où la ligne existait.

## Ajouts facultatifs au type de jeu

```js
 * @property {{defaults: object, validate: (options: object) => string|null, describe: (options: object) => string,
 *   view: (options: object, onChange: (options: object) => void) => Node}} [options] réglages choisis à la création
 * @property {{rows: (options: object) => {key: string, label: string}[]}} [sheet]
 *   feuilles de score : une « donne » par joueur (champ `playerId`), et `scoreDeal` rend aussi `parts`, les points par ligne
 * @property {{label: string, value: (deal: object) => number|null, apply: (deal: object, n: number) => object}} [tieBreak]
 *   valeur demandée aux joueurs à égalité en tête ; la plus grande l'emporte
```

`validateDeal(deal, playerIds, options)` et `scoreDeal(deal, playerIds, options)` reçoivent les réglages de la partie en plus. Les autres jeux ignorent ce troisième argument.

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/store.js`, `js/results.js`, `js/games.js` | réglages, feuilles, départage |
| `js/views/sheet.js` (créé) | tableau par catégorie, feuilles à remplir, départage |
| `js/views/{game,home,newgame,dealform}.js`, `css/app.css` | branchement ; `counter` et `fold` deviennent communs |
| `js/games/harmonies/{index,scoring,stats,deal,options,statsview,rules}.js` (créés) | Harmonies |
| `tests/sheet.test.js`, `tests/harmonies.test.js` (créés) | tests |

---

### Task 1 : Base commune, réglages, feuilles et départage

**Files:**
- Modify: `js/games.js` (typedef), `js/store.js`, `js/results.js`
- Create: `tests/sheet.test.js`

**Interfaces:**
- Consumes: `computeGame(type, game)`, `rank(ids, totals)`
- Produces:
  - `store.createGame(ids, options)` : complète avec `type.options.defaults`, ne garde que les clés connues, refuse si `validate` rend un message ; même contrôle au chargement et à l'import
  - `results.js` : `missingSheets(type, game)` → identifiants des joueurs sans feuille ; `openTie(type, game)` → joueurs à égalité en tête dont le départage reste à saisir, sinon `[]` ; `rank(ids, totals, tieValue?)`

- [x] **Step 1 : Écrire `tests/sheet.test.js`** (imports : `createStore`, `memoryStorage`, `computeGame`, `missingSheets`, `openTie`)

```js
const sheetGame = {
  id: 'feuilles', name: 'Feuilles', storageKey: 'compteur-feuilles', dealWord: 'feuille', targetScore: null, signedScores: false,
  players: { min: 2, max: 3, error: 'Choisis 2 ou 3 joueurs.', hint: '' },
  options: { defaults: { double: false }, validate: (o) => (typeof o.double === 'boolean' ? null : 'Réglage inconnu.') },
  sheet: { rows: () => [{ key: 'pts', label: 'Points' }] },
  tieBreak: { label: 'Cubes', value: (d) => d.cubes, apply: (d, n) => ({ ...d, cubes: n }) },
  cleanDeal: ({ playerId, pts, cubes = null }) => ({ playerId, pts, cubes }),
  validateDeal: (d, ids) => (ids.includes(d.playerId) ? [] : ['Joueur inconnu.']),
  mapDeal: (d, mapId) => ({ ...d, playerId: mapId(d.playerId) }),
  scoreDeal: (d, ids, options) => ({ scores: Object.fromEntries(ids.map((id) => [id, id === d.playerId ? d.pts * (options.double ? 2 : 1) : 0])) }),
};
function setup(points, options) {
  const store = createStore(sheetGame, memoryStorage());
  const ids = ['A', 'B', 'C'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, options);
  const sheets = points.map((pts, i) => store.addDeal(g.id, { playerId: ids[i], pts }));
  return { store, ids, g, sheets, game: () => store.game(g.id), result: () => computeGame(sheetGame, store.game(g.id)) };
}
const reimport = (store, patch = {}) => {
  const file = JSON.parse(store.exportData());
  const to = createStore(sheetGame, memoryStorage());
  to.importData(JSON.stringify({ ...file, games: [{ ...file.games[0], ...patch }] }));
  return to.games()[0];
};

test('réglages : complétés, contrôlés, transmis au calcul', () => {
  assert.deepEqual(setup([], { inconnu: 1 }).game().options, { double: false });
  assert.throws(() => setup([], { double: 'oui' }), /Réglage inconnu\./);
  const { ids, result, store } = setup([5], { double: true });
  assert.equal(result().totals[ids[0]], 10);
  assert.deepEqual(reimport(store).options, { double: true });
  assert.throws(() => reimport(store, { options: { double: 3 } }), /Sauvegarde refusée/);
});

test('une feuille par joueur, et toutes pour terminer', () => {
  const { store, ids, g, sheets, game } = setup([5, 7]);
  assert.deepEqual(missingSheets(sheetGame, game()), [ids[2]]);
  assert.throws(() => store.addDeal(g.id, { playerId: ids[0], pts: 1 }), /La feuille de A est déjà remplie\./);
  assert.throws(() => store.updateDeal(g.id, sheets[1].id, { playerId: ids[0], pts: 1 }), /La feuille de A est déjà remplie\./);
  assert.throws(() => store.finishGame(g.id), /Il manque la feuille de C\./);
  store.addDeal(g.id, { playerId: ids[2], pts: 1 });
  store.finishGame(g.id);
  assert.throws(() => store.deleteDeal(g.id, sheets[0].id), /Cette partie est terminée\./);
});

test('import : feuilles en double ou manquantes', () => {
  const { store, sheets } = setup([5, 7]);
  assert.equal(reimport(store).deals.length, 2);
  assert.throws(() => reimport(store, { deals: [sheets[0], { ...sheets[0], id: 'autre' }] }), /Sauvegarde refusée/);
  assert.throws(() => reimport(store, { finishedAt: 1 }), /Sauvegarde refusée/);
});

test('départage entre joueurs à égalité en tête', () => {
  const { store, ids, g, sheets, game, result } = setup([9, 9]);
  assert.deepEqual(openTie(sheetGame, game()), [], 'feuilles incomplètes');
  store.addDeal(g.id, { playerId: ids[2], pts: 4 });
  assert.deepEqual(openTie(sheetGame, game()), [ids[0], ids[1]]);
  const cubes = (i, n, pts = 9) => store.updateDeal(g.id, sheets[i].id, { playerId: ids[i], pts, cubes: n });
  cubes(0, 10); cubes(1, 12);
  assert.deepEqual(openTie(sheetGame, game()), []);
  assert.deepEqual(result().ranking.map((r) => [r.id, r.rank]), [[ids[1], 1], [ids[0], 2], [ids[2], 3]]);
  cubes(1, 10);
  assert.deepEqual(result().ranking.map((r) => r.rank), [1, 1, 3], 'victoire partagée');
  cubes(0, 10, 8); cubes(1, 2);
  assert.equal(result().ranking[0].id, ids[1], 'sans égalité, les cubes ne comptent pas');
});
```

- [x] **Step 2 : Lancer** `npm test`. Attendu : échec, `missingSheets` et `openTie` introuvables.
- [x] **Step 3 : Écrire `results.js` et `store.js`.** Les contrôles « déjà remplie », « il manque » et « terminée » ne concernent que les jeux à feuilles. À l'import, les mêmes contrôles donnent « Sauvegarde refusée : … ». Dans `rank`, un départage absent vaut 0.
- [x] **Step 4 : Lancer** les vérifications. Attendu : `pass N+4`, `check : OK`.
- [x] **Step 5 : Commit** `feat: réglages de partie, feuilles de score et départage`

---

### Task 2 : Harmonies, calcul et données

**Files:**
- Create: `js/games/harmonies/scoring.js`, `js/games/harmonies/index.js` (sans vues), `tests/harmonies.test.js`
- Modify: `sw.js`

**Interfaces:**
- Consumes: `type.options`, `type.sheet`, `type.tieBreak` (tâche 1)
- Produces:
  - Réglages : `{ side: 'A' | 'B' | 'C' | 'D', spirits: boolean, sanctuaries: boolean, whispers: boolean }`, par défaut `{ side: 'A', spirits: false, sanctuaries: false, whispers: false }`
  - Feuille : `{ playerId, trees: [n, n, n], mountains: [n, n, n], fields, buildings, water, animals: number[], spirit, sanctuaries: number[], whispers: { alone, shared }, cubes: number | null }` ; `water` = longueur de la rivière, ou nombre d'îles sur la face B
  - `scoring.js` : `DEFAULTS`, `validateOptions`, `describeOptions(options)`, `emptySheet(playerId, options)`, `rows(options)` → `{ key, label, hint }[]`, `cleanDeal`, `validateDeal`, `scoreDeal(deal, playerIds, options)` → `{ scores, parts, total }`, `mapDeal`, `tieBreak`
  - Clés des lignes, dans l'ordre : `trees, mountains, fields, buildings, water, animals, spirit, sanctuaries, whispers` ; les trois dernières seulement si le module est joué

- [x] **Step 1 : Écrire `tests/harmonies.test.js`** (imports : `createStore`, `memoryStorage`, `computeGame`, `harmonies` de son `index.js`, le reste de `scoring.js`)

```js
const opt = (side = 'A', more = {}) => ({ ...DEFAULTS, side, ...more });
const ALL = { spirits: true, sanctuaries: true, whispers: true };
const parts = (sheet, options = opt()) => scoreDeal({ ...emptySheet('a', options), ...sheet }, ['a', 'b'], options).parts;

test('paysages, selon la face', () => {
  assert.equal(parts({ trees: [1, 1, 0] }).trees, 4);
  assert.equal(parts({ trees: [1, 1, 1] }, opt('C')).trees, 11);
  assert.equal(parts({ trees: [1, 1, 1] }, opt('D')).trees, 15);
  assert.equal(parts({ mountains: [3, 0, 1] }).mountains, 10);
  assert.equal(parts({ mountains: [0, 1, 0] }, opt('D')).mountains, 3);
  assert.deepEqual(['A', 'B', 'C', 'D'].map((s) => parts({ fields: 2 }, opt(s)).fields), [10, 10, 10, 12]);
  assert.deepEqual(['A', 'B', 'C', 'D'].map((s) => parts({ buildings: 2 }, opt(s)).buildings), [10, 10, 16, 10]);
});

test('eau : rivière, ou îles sur la face B', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 9].map((water) => parts({ water }).water), [0, 0, 2, 5, 8, 11, 15, 19, 27]);
  assert.equal(parts({ water: 7 }, opt('D')).water, 19);
  assert.equal(parts({ water: 4 }, opt('B')).water, 20);
  assert.equal(emptySheet('a', opt('B')).water, 1);
});

const BOOKLET = { trees: [1, 1, 0], mountains: [3, 0, 1], fields: 2, buildings: 2, water: 7, animals: [5, 10, 4, 12, 16, 16] };
const total = (sheet, options) => scoreDeal({ ...emptySheet('a', options), ...sheet }, ['a', 'b'], options);
test('feuille complète du livret, puis avec un Esprit', () => {
  assert.deepEqual(total(BOOKLET, opt()).scores, { a: 116, b: 0 });
  assert.equal(total({ ...BOOKLET, spirit: 14 }, opt('A', { spirits: true })).total, 130);
});

test('Crescendo : sanctuaires et murmures, ignorés sans leur module', () => {
  const extra = { spirit: 14, sanctuaries: [4], whispers: { alone: 1, shared: 1 } };
  assert.equal(parts(extra, opt('C', ALL)).sanctuaries, 12);
  assert.equal(parts({ sanctuaries: [4, 0, 6] }, opt('C', ALL)).sanctuaries, 30);
  assert.equal(parts(extra, opt('C', ALL)).whispers, 7);
  assert.equal(total(extra, opt()).total, 0);
  assert.deepEqual(rows(opt()).map((r) => r.key), ['trees', 'mountains', 'fields', 'buildings', 'water', 'animals']);
  assert.deepEqual(rows(opt('B', ALL)).map((r) => r.key).slice(6), ['spirit', 'sanctuaries', 'whispers']);
});

test('feuille refusée', () => {
  const bad = (sheet, re, options = opt('A', ALL)) => assert.match(validateDeal({ ...emptySheet('a', options), ...sheet }, ['a', 'b'], options).join(' '), re);
  bad({ playerId: 'z' }, /Joueur inconnu/);
  bad({ trees: [1, -1, 0] }, /Arbres/);
  bad({ fields: 1.5 }, /Champs/);
  bad({ water: 0 }, /au moins une île/, opt('B'));
  bad({ animals: [5, null] }, /Cartes Animal/);
  bad({ sanctuaries: [7] }, /de 0 à 6/);
  bad({ cubes: -1 }, /cubes/);
  assert.equal(validateOptions(opt('E')), 'Choisis la face du plateau : A, B, C ou D.');
  assert.equal(describeOptions(opt('B', { spirits: true })), 'Face B · Esprits');
});

test('partie complète : départage, sauvegarde et réimport', () => {
  const store = createStore(harmonies, memoryStorage());
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, { side: 'B' });
  for (const [i, cubes] of [[0, 8], [1, 11]]) store.addDeal(g.id, { ...emptySheet(ids[i], g.options), fields: 2, cubes });
  store.finishGame(g.id);
  const to = createStore(harmonies, memoryStorage());
  to.addPlayer('Benoît');
  to.importData(store.exportData());
  const { ranking } = computeGame(harmonies, to.games()[0]);
  assert.deepEqual(ranking.map((r) => [to.playerName(r.id), r.total, r.rank]), [['Benoît', 15, 1], ['Anne', 15, 2]]);
});
```

- [x] **Step 2 : Lancer** `npm test`. Attendu : échec, modules introuvables.
- [x] **Step 3 : Écrire `scoring.js`** avec le tableau de la spécification. Chaque nombre d'éléments est un entier de 0 à 23 (le plateau a 23 cases), chaque carte Animal et l'Esprit de 0 à 99. `hint` rappelle la condition de la ligne pour la face choisie, par exemple « Montagnes qui en touchent une autre » ou « Entourés d'au moins 4 couleurs ».
- [x] **Step 4 : Écrire `index.js`** : `id: 'harmonies'`, `name: 'Harmonies'`, `storageKey: 'compteur-harmonies'`, `dealWord: 'feuille'`, `players: { min: 2, max: 4, error: 'Choisis 2 à 4 joueurs.', hint: 'Touche les joueurs de la partie (2 à 4). On compte une seule fois, à la fin.' }`, `targetScore: null`, `signedScores: false`, `tieBreak.label: 'Cubes Animal posés'`.
- [x] **Step 5 : Lancer** les vérifications. Attendu : `pass N+10`, `check : OK`.
- [x] **Step 6 : Commit** `feat: calcul et données d'Harmonies`

---

### Task 3 : Harmonies, statistiques

**Files:**
- Create: `js/games/harmonies/stats.js`
- Modify: `sw.js`, `tests/harmonies.test.js`

**Interfaces:**
- Produces: `harmoniesStats(state)` → tableau de `{ id, name, gamesPlayed, gamesFinished, gamesWon, best, average, parts: Record<clé de ligne, number|null> }`

- [x] **Step 1 : Écrire le test**

```js
test('statistiques : moyennes par ligne sur les parties où elle existait', () => {
  const store = createStore(harmonies, memoryStorage());
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const add = (g, i, more) => store.addDeal(g.id, { ...emptySheet(ids[i], g.options), ...more });
  const g1 = store.createGame(ids);
  add(g1, 0, { trees: [1, 0, 0], water: 6 });
  add(g1, 1, { fields: 2 });
  store.finishGame(g1.id);
  const g2 = store.createGame(ids, { side: 'B', spirits: true });
  add(g2, 0, { spirit: 14 });
  const [anne, benoit] = harmoniesStats(store.getState());
  assert.deepEqual([anne.name, anne.gamesPlayed, anne.gamesFinished, anne.gamesWon, anne.best, anne.average], ['Anne', 2, 1, 1, 19, 17.5]);
  assert.deepEqual([anne.parts.trees, anne.parts.water, anne.parts.spirit, anne.parts.sanctuaries], [0.5, 10, 14, null]);
  assert.deepEqual([benoit.gamesPlayed, benoit.best, benoit.average, benoit.parts.spirit], [2, 10, 10, null]);
});
```

- [x] **Step 2 : Lancer** `npm test`. Attendu : échec, module introuvable.
- [x] **Step 3 : Écrire `stats.js`.** Scores et moyennes portent sur toutes les feuilles remplies. Tri : parties gagnées, puis score moyen, puis nom.
- [x] **Step 4 : Lancer** les vérifications. Attendu : `pass N+11`, `check : OK`.
- [x] **Step 5 : Commit** `feat: statistiques d'Harmonies`

---

### Task 4 : Écrans des feuilles et d'Harmonies

**Files:**
- Create: `js/views/sheet.js`, `js/games/harmonies/deal.js`, `js/games/harmonies/options.js`, `js/games/harmonies/statsview.js`, `js/games/harmonies/rules.js`
- Modify: `js/views/dealform.js`, `js/views/game.js`, `js/views/home.js`, `js/views/newgame.js`, `js/games/skullking/deal.js` (imports), `js/games/harmonies/index.js`, `js/games.js`, `css/app.css`, `sw.js`, `index.html` et `manifest.webmanifest` (description : « …, Harmonies. »)
- Test: le test « chaque jeu de la liste est complet » couvre le nouveau jeu

**Interfaces:**
- Consumes: `missingSheets`, `openTie`, `rows`, `describeOptions`, `emptySheet`, `harmoniesStats`
- Produces: `counter` et `fold(opened, key, title, ...content)` exportés par `js/views/dealform.js` ; pour un jeu à feuilles, l'adresse `/partie/<id>/donne/<joueur>` ouvre la feuille de ce joueur, remplie ou non

- [x] **Step 1 : Déplacer `counter` et `fold`** dans `dealform.js`, sans changer leur rendu. Attendu : tests verts, écrans du Skull King identiques à la version en ligne.
- [x] **Step 2 : Ajouter `harmonies` à `GAMES` et lancer** `npm test`. Attendu : échec de « chaque jeu de la liste est complet » sur `harmonies.dealView`.
- [x] **Step 3 : Nouvelle partie.** Sous les joueurs : « Face du plateau » A / B / C / D (« C et D : Crescendo »), puis trois cases « Esprits de la nature », « Sanctuaires (Crescendo) », « Murmures (Crescendo) ». Note : « Pulse se joue sans réglage. »
- [x] **Step 4 : Écran de partie** (`sheet.js`, sans onglet Courbe).

```
Face A · Esprits
Feuilles remplies : 2 sur 3
              Anne   Benoît   Chloé
Arbres           4       11       —
Montagnes       10        3       —
…
Total          116       98       —
[ Remplir la feuille de Chloé ]
[ Anne : corriger ]  [ Benoît : corriger ]
```

  - Toucher une colonne ouvre la feuille du joueur. Le bouton principal vise la première feuille manquante.
  - Toutes remplies : classement, puis « Terminer la partie ».
  - `openTie` non vide : « Égalité entre Anne et Benoît. Combien de cubes Animal chacun a-t-il posés ? », un champ par joueur, « Départager ».
  - Accueil du jeu : tant qu'il manque une feuille, la carte de la partie en cours dit « Feuilles remplies : 2 sur 3 » au lieu du classement.
- [x] **Step 5 : Saisie d'une feuille.** Titre « Feuille d'Anne » ou « Feuille de Benoît », réglages rappelés dessous. Une carte par ligne : nom, points de la ligne, condition, compteurs.
  - Arbres et Montagnes : trois compteurs « Taille 1 / 2 / 3 ».
  - Cartes Animal : champ de points et bouton « Ajouter » ; chaque carte devient une pastille « 12 ✕ » qu'on touche pour la retirer. Un nombre tapé mais pas ajouté bloque la validation : « Ajoute la carte de 12 points, ou efface-la. »
  - Sanctuaires : « + Ajouter un sanctuaire », puis un compteur de 0 à 6 par sanctuaire, avec un bouton pour le retirer.
  - En bas : total, « Enregistrer la feuille », et « Effacer cette feuille » (avec confirmation) si elle existe.
- [x] **Step 6 : Stats et règles.** Stats : Parties jouées, Parties gagnées / terminées, Meilleur score, Score moyen, puis les moyennes par ligne. Règles : résumé écrit pour l'app (tour de jeu, empilements, comptage face par face, cartes, Esprits, Pulse, Crescendo, égalité) et les liens vers les trois livrets donnés dans les sources de la spécification.
- [x] **Step 7 : Lancer** les vérifications. Attendu : `pass N+11`, `check : OK`.
- [x] **Step 8 : Essai dans Edge sans fenêtre**, à 375×812, en clair et en sombre :
  - une partie de bout en bout sur chacune des faces A, B, C et D, sans module puis avec les trois ; seules les lignes utiles sont affichées ;
  - feuille du livret : 116, puis 130 avec un Esprit à 14 ;
  - deux feuilles remplies, page rechargée, reprise de la troisième ;
  - carte Animal tapée sans « Ajouter » ; égalité, cubes, correction qui casse l'égalité ;
  - 4 joueurs avec tous les modules : ni débordement, ni texte coupé ;
  - tous les écrans des autres jeux identiques à la version en ligne ; console sans erreur.
- [x] **Step 9 : Commit** `feat: Harmonies jouable, une feuille de score par joueur`

---

### Task 5 : Contrôle final, documents et publication

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `package.json` (description), `memory/{INDEX,decisions,lessons,backlog}.md`

- [x] **Step 1 : Mise à jour depuis la version publiée** dans Edge sans fenêtre, avec un serveur qui envoie `Cache-Control: max-age=600` : données des autres jeux intactes, aucun ancien fichier dans le cache, tous les jeux s'ouvrent hors ligne.
- [x] **Step 2 : Documents** : README (tableau des jeux, section Harmonies, sources, « Ajouter un jeu » avec les options, les équipes et les feuilles), mémoire, lot 4 retiré de `backlog.md`.
- [x] **Step 3 : Vérifications**, puis commit `docs: README et mémoire d'Harmonies`.
- [x] **Step 4 : Relecture finale** de la branche par un relecteur neuf, puis une passe de correction.
- [x] **Step 5 : Demander l'accord du propriétaire** pour publier. **Ne pas continuer sans un oui.**
- [x] **Step 6 : Publier** : `git switch master`, `git merge --ff-only harmonies`, `git push origin master:main`, suivre jusqu'à `built`, puis comparer les fichiers en ligne avec ceux du projet.
