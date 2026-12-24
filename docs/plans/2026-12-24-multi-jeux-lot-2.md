# Lot 2 : Skull King, plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Skull King est jouable de la création au classement final, avec les paris saisis avant la manche et les résultats après.

**Architecture:** la base commune apprend trois choses facultatives : une manche peut attendre ses résultats, une partie peut avoir une fin annoncée par le jeu, et un jeu peut n'autoriser que la suppression de la dernière manche. Skull King est ensuite un nouveau type de jeu dans `js/games/skullking/`. Le Tarot et l'Uno ne changent pas.

**Tech Stack:** HTML, CSS, JavaScript (modules ES), tests avec `node --test`. Aucune dépendance.

**Spec:** `docs/plans/2026-12-24-multi-jeux-design.md`, section 6 « Skull King »

risk: normal

## Global Constraints

- Aucune dépendance, aucune étape de construction. Textes, documents et commits en français. Pas d'`innerHTML`.
- `js/games/tarot/` et `js/games/uno/` ne sont pas modifiés. Leurs tests passent sans changement, sauf le chemin d'import de `targetMessage`.
- Aucun écran commun ne cite un jeu ni ne teste son identifiant. Les ajouts au type de jeu sont facultatifs.
- Clé de stockage : `compteur-skullking`. Les scores ne sont jamais stockés, ils sont recalculés.
- Ouvrir une page n'écrit rien dans le stockage.
- Tout nouveau fichier de `js/` entre dans `ASSETS` de `sw.js` dans la même tâche.
- Ne pas construire ce qui ne sert qu'aux lots suivants (équipes, feuille de score, départage), ni le barème « Rascal », ni un nombre de manches variable.
- Vérification à la fin de chaque tâche : `bash .claude/verify.sh` (attendu : `fail 0`, `check : OK`). Départ : 67 tests.
- Branche : `skull-king`. **Ne rien pousser sans l'accord du propriétaire.**
- Essais sur le port 8081 ; faire `location.reload()` après une modification du code.

## Review Focus

1. Saisir les paris, fermer l'app, revenir : la manche en attente est là, et la saisie reprend aux résultats (tâches 1 et 4).
2. Corriger une manche ancienne pendant qu'une autre est en attente : la correction passe et l'attente reste (tâche 1).
3. Un pari devient raté après correction alors que des bonus étaient saisis : les bonus ne comptent plus, sauf la mise Rascal, qui devient une perte (tâche 2).
4. Égalité en tête après la manche 10, puis correction qui la casse : la manche supplémentaire n'est plus proposée (tâche 2).
5. Partie à 8 joueurs : 8 cartes aux manches 8, 9 et 10 ; saisie lisible sur un écran de 375 px (tâches 2 et 4).

## Décisions

- (propriétaire) Règles et barème de la spécification, cartes avancées comprises.
- (Claude) L'alliance de Butin est enregistrée comme une **paire** de joueurs. Le livret exige que les deux réussissent leur pari ; avec une paire, l'app le vérifie seule, même après une correction. La spécification a été corrigée sur ce point.
- (Claude) Compteurs « − / + » vides au départ : « − » donne 0, « + » donne 1. Un oubli se voit, il n'est pas pris pour un 0.
- (Claude) Bouton « Pari tenu » par joueur, qui recopie le pari dans les plis.
- (Claude) Le tableau montre sous chaque score « 2/3 » (plis faits / pari), et « pari 3 » pour une manche en attente : on retrouve les paris pendant la manche.
- (Claude) Après la manche 10 sans égalité, on ne peut plus ajouter de manche. On peut toujours corriger.

## Ajouts facultatifs au type de jeu

```js
 * @property {(deal: object) => boolean} [isPending] la manche attend-elle ses résultats ?
 * @property {(game: object, totals: Record<string, number>, name: (id: string) => string) => null | {message: string, canAdd: boolean}} [ending]
 *   fin atteinte : texte à annoncer, et peut-on encore ajouter une manche ? (par défaut : le score visé)
 * @property {'last'} [removable] 'last' : seule la dernière manche peut être supprimée
 * @property {(deal: object, playerId: string) => string | null} [cellNote] petit texte sous le score
```

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/results.js` | + manche en attente ignorée, `gameEnding`, `targetMessage` (déplacé) |
| `js/store.js` | + règles des manches en attente et de la suppression |
| `js/views/{game,dealform}.js`, `js/games.js`, `css/app.css` | affichage de l'attente, de la fin, des notes |
| `js/games/skullking/{index,scoring,stats,deal,statsview,rules}.js` (créés) | Skull King |
| `tests/skullking.test.js` (créé), `tests/{results,store,views}.test.js` | tests |

---

### Task 1 : Base commune, manche en attente et fin de partie

**Files:**
- Modify: `js/games.js` (typedef), `js/results.js`, `js/store.js`, `js/views/game.js`, `js/views/dealform.js`, `css/app.css`
- Test: `tests/results.test.js`, `tests/store.test.js`, `tests/views.test.js` (import de `targetMessage` depuis `../js/results.js`)

**Interfaces:**
- Consumes: `computeGame(type, game)`, `targetReached(game, totals)`, `openDeal`, `saveDeal`, `removeDeal`
- Produces:
  - `results.js` : `computeGame` ne compte pas une manche en attente (`result: null`, aucun point ajouté à `cumulative`) ; `gameEnding(type, game, totals, name)` → `null | { message, canAdd }` ; `targetMessage(names, target)` ; `pendingDeal(type, game)` → manche ou `null`
  - `dealform.js` : `openDeal` rend aussi `canRemove: boolean` ; `saveDeal(ctx, game, existing, deal, message?)`

- [ ] **Step 1 : Écrire les tests**

```js
// results.test.js (compléter les imports : gameEnding, pendingDeal)
const waiting = {
  ...fake, isPending: (d) => d.points == null,
  scoreDeal: (d, ids) => ({ scores: Object.fromEntries(ids.map((id) => [id, d.points])) }),
};
test('une manche en attente ne compte pas', () => {
  const game = { playerIds: ['a', 'b'], deals: [{ points: 5 }, { points: null }] };
  const r = computeGame(waiting, game);
  assert.deepEqual(r.totals, { a: 5, b: 5 });
  assert.equal(r.cumulative.length, 2);
  assert.equal(r.deals[1].result, null);
  assert.equal(pendingDeal(waiting, game), game.deals[1]);
  assert.equal(pendingDeal(fake, game), null);
});
test('fin de partie : celle du jeu, sinon le score visé', () => {
  const name = (id) => id.toUpperCase();
  const game = { playerIds: ['a', 'b'], deals: [{ points: 5 }], options: { target: 5 } };
  assert.deepEqual(gameEnding(fake, game, { a: 5, b: 0 }, name), { message: 'A a atteint 5 points.', canAdd: true });
  assert.equal(gameEnding(fake, game, { a: 4, b: 0 }, name), null);
  const own = { ...waiting, ending: () => ({ message: 'Fini.', canAdd: false }) };
  assert.deepEqual(gameEnding(own, game, { a: 5, b: 0 }, name), { message: 'Fini.', canAdd: false });
  assert.equal(gameEnding(own, { ...game, deals: [{ points: null }] }, { a: 0, b: 0 }, name), null, 'rien à annoncer pendant une manche');
});
// store.test.js
const roundGame = {
  id: 'essai', name: 'Essai', storageKey: 'compteur-essai', dealWord: 'manche',
  players: { min: 2, max: 3, error: 'Choisis 2 ou 3 joueurs.', hint: '' }, targetScore: null, removable: 'last',
  cleanDeal: ({ points = null }) => ({ points }), validateDeal: () => [], mapDeal: (d) => d,
  isPending: (d) => d.points === null,
  scoreDeal: (d, ids) => ({ scores: Object.fromEntries(ids.map((id) => [id, d.points])) }),
};
function roundStore() {
  const store = createStore(roundGame, memoryStorage());
  const ids = ['A', 'B'].map((n) => store.addPlayer(n).id);
  return { store, g: store.createGame(ids) };
}
test('manche en attente : ni nouvelle manche, ni fin de partie', () => {
  const { store, g } = roundStore();
  const d = store.addDeal(g.id, {});
  assert.throws(() => store.addDeal(g.id, { points: 1 }), /Une manche attend ses résultats\./);
  assert.throws(() => store.finishGame(g.id), /Une manche attend ses résultats\./);
  store.updateDeal(g.id, d.id, { points: 3 });
  store.addDeal(g.id, { points: 1 });
  store.finishGame(g.id);
});
test('manche en attente : seulement la dernière, et on peut corriger les autres', () => {
  const { store, g } = roundStore();
  const first = store.addDeal(g.id, { points: 1 });
  store.addDeal(g.id, {});
  store.updateDeal(g.id, first.id, { points: 2 });
  assert.equal(store.game(g.id).deals[1].points, null);
  assert.throws(() => store.updateDeal(g.id, first.id, {}), /Seule la dernière manche peut attendre ses résultats\./);
});
test('suppression réservée à la dernière manche', () => {
  const { store, g } = roundStore();
  const [a, b] = [1, 2].map((points) => store.addDeal(g.id, { points }));
  assert.throws(() => store.deleteDeal(g.id, a.id), /Seule la dernière manche peut être supprimée\./);
  store.deleteDeal(g.id, b.id);
  assert.equal(store.game(g.id).deals.length, 1);
});
test('import : manche en attente acceptée en dernier d\'une partie ouverte, refusée ailleurs', () => {
  const { store, g } = roundStore();
  store.addDeal(g.id, { points: 1 });
  store.addDeal(g.id, {});
  const file = JSON.parse(store.exportData());
  const importGame = (patch) => {
    const to = createStore(roundGame, memoryStorage());
    to.importData(JSON.stringify({ ...file, games: [{ ...file.games[0], ...patch }] }));
    return to.games()[0];
  };
  assert.equal(importGame({}).deals[1].points, null);
  assert.throws(() => importGame({ finishedAt: 1 }), /Sauvegarde refusée/);
  assert.throws(() => importGame({ deals: [...file.games[0].deals].reverse() }), /Sauvegarde refusée/);
});
```

- [ ] **Step 2 : Lancer** `npm test`. Attendu : échec, `gameEnding` et `pendingDeal` introuvables, règles absentes du magasin.
- [ ] **Step 3 : `results.js` et `store.js`.** `targetMessage` quitte `views/game.js`. `gameEnding` rend `null` s'il y a une manche en attente, sinon `type.ending` s'il existe, sinon le score visé avec `canAdd: true`. Les mots des messages viennent de `type.dealWord`. Message à l'import : « Sauvegarde refusée : une manche en attente est mal placée. »
- [ ] **Step 4 : `dealform.js`.** Ouvrir `/donne` sans identifiant alors qu'une manche attend ouvre cette manche. Si `gameEnding(...).canAdd` est faux, même page que « Partie terminée », avec le message de fin et « Voir la partie ». `canRemove` est faux si `type.removable === 'last'` et que la manche n'est pas la dernière.
- [ ] **Step 5 : `game.js`.** L'encadré de fin affiche `gameEnding(...).message`. Manche en attente : le bouton principal devient « Saisir les résultats » et mène à cette manche, et « Terminer la partie » disparaît. `canAdd` faux : pas de bouton « + Nouvelle manche ». `cellNote` s'affiche en petit sous le score (`.cell-note`, couleur `--muted`). Avec `removable: 'last'`, l'aide sous le tableau dit « Touche une manche pour la corriger. Seule la dernière peut être supprimée. »
- [ ] **Step 6 : Lancer** les vérifications. Attendu : `pass 73`, `check : OK`. Navigateur : une partie de Tarot et une d'Uno (score visé atteint) s'affichent comme avant.
- [ ] **Step 7 : Commit** `feat: manche en attente et fin de partie annoncée par le jeu`

---

### Task 2 : Skull King, calcul et données

**Files:**
- Create: `js/games/skullking/scoring.js`, `js/games/skullking/index.js` (sans vues), `tests/skullking.test.js`
- Modify: `sw.js`

**Interfaces:**
- Consumes: ajouts de la tâche 1
- Produces:
  - Manche : `{ cards, entries: [{ playerId, bid, tricks, bonus }], alliances: [[id, id]] }` ; `tricks` vaut `null` pour tous tant que la manche attend ; `bonus = { fourteens: 0..3, black14: boolean, mermaids: 0..2, pirates: 0..6, king: boolean, rascal: 0|10|20 }`
  - `scoring.js` : `ROUNDS = 10`, `NO_BONUS`, `cardsFor(round, nPlayers)`, `cleanDeal`, `validateDeal`, `isPending`, `scoreDeal` → `{ scores, made: Record<id, boolean>, bonus: Record<id, number> }`, `mapDeal`, `tricksWarning(deal)` → texte ou `null`, `ending`, `dealFromForm(form, playerIds)`
  - `form` : `{ cards, bids: {id: n|null}, tricks: {id: n|null}, bonus: {id: bonus}, alliances }`

- [ ] **Step 1 : Écrire `tests/skullking.test.js`** (imports : `createStore` et `memoryStorage` de `store.js`, `computeGame` et `gameEnding` de `results.js`, `skullking` de son `index.js`, le reste de `scoring.js`)

```js
const IDS = ['a', 'b', 'c'];
const entry = (playerId, bid, tricks, bonus = {}) => ({ playerId, bid, tricks, bonus: { ...NO_BONUS, ...bonus } });
const deal = (cards, rows, alliances = []) => ({ cards, entries: rows.map((r, i) => entry(IDS[i], ...r)), alliances });
const scores = (...args) => scoreDeal(deal(...args), IDS).scores;

test('exemples du livret', () => {
  assert.equal(scores(5, [[3, 3], [0, 0], [2, 2]]).a, 60);
  assert.equal(scores(5, [[2, 4], [0, 0], [1, 1]]).a, -20);
  assert.equal(scores(7, [[0, 0], [4, 4], [3, 3]]).a, 70);
  assert.equal(scores(9, [[0, 2], [4, 4], [3, 3]]).a, -90);
});

test('bonus comptés seulement si le pari est réussi, mise Rascal gagnée ou perdue', () => {
  assert.deepEqual(scores(5, [
    [2, 2, { fourteens: 1, king: true }],
    [1, 2, { black14: true, rascal: 20 }],
    [1, 1, { mermaids: 1 }],
  ]), { a: 90, b: -30, c: 40 });
  assert.equal(scores(1, [[1, 1, { rascal: 10 }], [0, 0], [0, 0]]).a, 30);
  assert.equal(scores(4, [[4, 4, { black14: true, pirates: 2 }], [0, 0], [0, 0]]).a, 160);
});

test('alliance de Butin : les deux doivent réussir', () => {
  assert.deepEqual(scores(2, [[0, 0], [2, 2], [0, 0]], [['a', 'b']]), { a: 40, b: 60, c: 20 });
  assert.deepEqual(scores(2, [[0, 0], [1, 2], [0, 0]], [['a', 'b']]), { a: 20, b: -10, c: 20 });
});

test('cartes distribuées', () => {
  assert.deepEqual([[3, 4], [10, 7], [11, 4], [8, 8], [9, 8], [10, 8]].map(([r, n]) => cardsFor(r, n)), [3, 10, 10, 8, 8, 8]);
});

test('manche refusée', () => {
  const bad = (d, re) => assert.match(validateDeal(d, IDS).join(' '), re);
  bad(deal(2, [[null, null], [0, null], [1, null]]), /Indique le pari de chaque joueur\./);
  bad(deal(2, [[3, null], [0, null], [1, null]]), /Un pari va de 0 à 2\./);
  bad(deal(2, [[1, 1], [0, null], [1, 1]]), /Indique les plis de chaque joueur\./);
  bad(deal(2, [[1, 1], [0, 1], [1, 1]]), /3 plis pour 2 cartes/);
  bad(deal(2, [[0, 0, { black14: true }], [1, 1], [1, 1]]), /sans pli/);
  bad(deal(4, [[2, 2, { fourteens: 2 }], [2, 2, { fourteens: 2 }], [0, 0]]), /14 de couleur/);
  bad(deal(4, [[2, 2, { king: true }], [2, 2, { king: true }], [0, 0]]), /Skull King/);
  bad(deal(2, [[1, 1], [1, 1], [0, 0]], [['a', 'a']]), /deux joueurs différents/);
  bad(deal(2, [[1, 1], [1, 1], [0, 0]], [['a', 'b'], ['a', 'c'], ['b', 'c']]), /2 cartes Butin/);
  assert.deepEqual(validateDeal(deal(2, [[2, null], [0, null], [1, null]]), IDS), [], 'paris seuls');
});

test('plis manquants : avertissement, sauf à 2 joueurs', () => {
  assert.match(tricksWarning(deal(3, [[1, 1], [1, 1], [0, 0]])), /2 plis pour 3 cartes/);
  assert.equal(tricksWarning(deal(2, [[1, 1], [1, 1], [0, 0]])), null);
  assert.equal(tricksWarning({ cards: 3, entries: [entry('a', 1, 1), entry('b', 0, 0)], alliances: [] }), null);
});

test('formulaire : les bonus d\'un pari raté sont retirés, pas la mise Rascal', () => {
  const form = {
    cards: 2, bids: { a: 1, b: 1, c: 0 }, tricks: { a: 2, b: 0, c: 0 }, alliances: [],
    bonus: { a: { ...NO_BONUS, king: true, rascal: 10 }, b: NO_BONUS, c: NO_BONUS },
  };
  const d = dealFromForm(form, IDS);
  assert.deepEqual(d.entries[0].bonus, { ...NO_BONUS, rascal: 10 });
  assert.deepEqual(validateDeal(d, IDS), []);
});

function play(rounds) {
  const store = createStore(skullking, memoryStorage());
  const ids = ['A', 'B', 'C'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids);
  const row = (id, [bid, tricks]) => entry(id, bid, tricks);
  for (const [i, rows] of rounds.entries()) store.addDeal(g.id, { cards: cardsFor(i + 1, 3), entries: rows.map((r, k) => row(ids[k], r)), alliances: [] });
  const end = () => gameEnding(skullking, store.game(g.id), computeGame(skullking, store.game(g.id)).totals, store.playerName);
  return { store, g, ids, row, end };
}
const NINE = Array.from({ length: 9 }, () => [[0, 0], [0, 0], [0, 0]]);

test('fin après la manche 10, sauf égalité en tête', () => {
  assert.equal(play(NINE).end(), null);
  assert.deepEqual(play([...NINE, [[1, 1], [0, 0], [1, 2]]]).end(),
    { message: 'Les 10 manches sont jouées. B gagne avec 550 points.', canAdd: false });
  const tied = play([...NINE, [[0, 0], [0, 0], [1, 2]]]);
  assert.deepEqual(tied.end(), { message: 'Égalité entre A et B après 10 manches. Jouez une manche de plus avec 10 cartes pour les départager.', canAdd: true });
  const { store, g, ids, row } = tied;
  store.updateDeal(g.id, store.game(g.id).deals[9].id, { cards: 10, entries: [row(ids[0], [0, 1]), row(ids[1], [0, 0]), row(ids[2], [1, 2])], alliances: [] });
  assert.equal(tied.end().canAdd, false);
});

test('sauvegarde et réimport, paris en attente compris', () => {
  const { store, g, ids } = play([[[0, 0], [1, 1], [0, 0]]]);
  store.addDeal(g.id, { cards: 2, entries: ids.map((id) => entry(id, 1, null)), alliances: [] });
  const to = createStore(skullking, memoryStorage());
  to.addPlayer('A');
  to.importData(store.exportData());
  const game = to.games()[0];
  assert.equal(to.players().length, 3);
  assert.equal(game.deals[1].entries[0].tricks, null);
  assert.deepEqual(game.deals[1].entries.map((e) => e.playerId), game.playerIds);
});
```

- [ ] **Step 2 : Lancer** `npm test`. Attendu : échec, modules introuvables.
- [ ] **Step 3 : Écrire `scoring.js`.** Barème de la spécification. Les captures (14, Sirènes, Pirates, Skull King) demandent au moins un pli. Maximums par manche, tous joueurs confondus : 3 cartes 14 de couleur, 1 carte 14 noire, 2 Sirènes, 6 Pirates (Tigresse comprise), 1 Skull King, 2 alliances (aucune à 2 joueurs). `cards` est un entier de 1 à 10 (8 à 8 joueurs). `dealFromForm` ne crée des résultats que si tous les plis sont saisis ; sinon tous les `tricks` valent `null`.
- [ ] **Step 4 : Écrire `index.js`** : `id: 'skullking'`, `name: 'Skull King'`, `storageKey: 'compteur-skullking'`, `dealWord: 'manche'`, `players: { min: 2, max: 8, error: 'Choisis 2 à 8 joueurs.', hint: 'Touche les joueurs dans l\'ordre autour de la table (2 à 8 joueurs).' }`, `targetScore: null`, `signedScores: true`, `highlightHint: 'Sous le score : plis faits / pari.'`, `removable: 'last'`. `describeDeal` : titre « 3 cartes » ou « 1 carte », détail « 2 paris tenus » ou « en attente », pas de case en valeur. `cellNote` : « 2/3 » ou « pari 3 ».
- [ ] **Step 5 : Lancer** les vérifications. Attendu : `pass 82`, `check : OK`.
- [ ] **Step 6 : Commit** `feat: calcul et données du Skull King`

---

### Task 3 : Skull King, statistiques

**Files:**
- Create: `js/games/skullking/stats.js`
- Modify: `sw.js`, `tests/skullking.test.js`

**Interfaces:**
- Produces: `skullStats(state)` → tableau de `{ id, name, gamesPlayed, gamesFinished, gamesWon, rounds, bidsMade, bidPct, zeroTried, zeroMade, bestRound, worstRound, bestGame }`

- [ ] **Step 1 : Écrire le test**

```js
test('statistiques, sans compter une manche en attente', () => {
  const { store, g, ids } = play([[[0, 0], [1, 1], [0, 0]], [[0, 1], [1, 1], [1, 0]]]);
  store.finishGame(g.id);
  const next = store.createGame(ids);
  store.addDeal(next.id, { cards: 1, entries: ids.map((id) => entry(id, 0, null)), alliances: [] });
  const st = Object.fromEntries(skullStats(store.getState()).map((s) => [s.name, s]));
  assert.deepEqual(st.A, {
    id: ids[0], name: 'A', gamesPlayed: 2, gamesFinished: 1, gamesWon: 0, rounds: 2, bidsMade: 1, bidPct: 50,
    zeroTried: 2, zeroMade: 1, bestRound: 10, worstRound: -20, bestGame: -10,
  });
  assert.equal(st.B.gamesWon, 1);
  assert.equal(st.B.bestGame, 40);
  assert.equal(st.C.zeroTried, 1);
});
```

- [ ] **Step 2 : Lancer** `npm test`. Attendu : échec, module introuvable.
- [ ] **Step 3 : Écrire `stats.js`.** Mêmes règles que les autres jeux pour les parties gagnées. `bestGame` porte sur les parties ayant au moins une manche comptée. Tri : parties gagnées, puis pourcentage de paris tenus, puis nom.
- [ ] **Step 4 : Lancer** les vérifications. Attendu : `pass 83`, `check : OK`.
- [ ] **Step 5 : Commit** `feat: statistiques du Skull King`

---

### Task 4 : Skull King, écrans

**Files:**
- Create: `js/games/skullking/deal.js`, `js/games/skullking/statsview.js`, `js/games/skullking/rules.js`
- Modify: `js/games/skullking/index.js`, `js/games.js` (`GAMES = [tarot, uno, skullking]`), `css/app.css`, `sw.js`, `index.html` et `manifest.webmanifest` (description : « … : Tarot, Uno, Skull King. »)
- Test: le test « chaque jeu de la liste est complet » couvre le nouveau jeu

**Interfaces:**
- Consumes: `openDeal` (avec `canRemove`), `saveDeal`, `removeDeal`, `field`, `seg`, `dealFromForm`, `tricksWarning`, `skullStats`

- [ ] **Step 1 : Ajouter `skullking` à `GAMES` et lancer** `npm test`. Attendu : échec de « chaque jeu de la liste est complet » sur `skullking.dealView`.
- [ ] **Step 2 : Saisie des paris.** Titre « Manche 3 · 3 cartes ». Une ligne par joueur : nom et compteur « − / + » (vide au départ, bornes 0 et le nombre de cartes). Sous la liste : « Total des paris : 4 pour 3 cartes ». Bouton « Commencer la manche », inactif tant qu'un pari manque. Message : « Paris enregistrés. »

```
Manche 3 · 3 cartes
Alice        [−]  1  [+]
Bob          [−]  –  [+]
Chloé        [−]  2  [+]
Total des paris : 3 pour 3 cartes
[ Commencer la manche ]
```

- [ ] **Step 3 : Saisie des résultats** (manche en attente ou déjà jouée). Une carte par joueur : nom, « pari 2 », compteur de plis, bouton « Pari tenu ». Dessous, « Bonus » dépliable : 14 de couleur, 14 noir, Sirènes, Pirates, Skull King (visibles si le pari est tenu avec au moins un pli) et « Mise Rascal » 0 / 10 / 20 (visible dès que les plis sont saisis). Une section dépliable « Cartes Butin » en bas (à partir de 3 joueurs) : pour chaque carte, toucher les deux alliés ; la deuxième carte apparaît quand la première est complète. Un lien « Corriger les paris » affiche les compteurs de l'étape précédente, sans perdre les résultats saisis.
- [ ] **Step 4 : Aperçu.** Liste des joueurs avec leur score, l'avertissement de `tricksWarning` en rouge sans bloquer, ou la première erreur de `validateDeal`, qui bloque « Valider la manche ». Changer un compteur garde la position de défilement et le focus.
- [ ] **Step 5 : Stats et règles.** Stats : Parties jouées, Parties gagnées / terminées, Paris tenus (nombre et %), Paris 0 (réussis / tentés), Meilleure manche, Pire manche, Meilleur score de partie. Règles : résumé écrit pour l'app (déroulé, ordre de force des cartes, barème, bonus, cartes avancées, 2 et 8 joueurs) et le lien vers le livret officiel en anglais donné dans les sources de la spécification.
- [ ] **Step 6 : Lancer** les vérifications. Attendu : `pass 83`, `check : OK`.
- [ ] **Step 7 : Essai dans le navigateur**, à 375×812, en clair et en sombre :
  - paris saisis, page rechargée, reprise par « Saisir les résultats » ; corriger la manche précédente pendant l'attente ;
  - partie à 3 joueurs jusqu'à la manche 10, égalité, manche supplémentaire, classement final ;
  - partie à 8 joueurs : 8 cartes aux manches 8 à 10, saisie et tableau lisibles ;
  - partie à 2 joueurs : pas de section Butin, pas d'avertissement de plis ;
  - une partie de Tarot et une d'Uno restent identiques ; console sans erreur.
- [ ] **Step 8 : Commit** `feat: Skull King jouable, des paris au classement`

---

### Task 5 : Contrôle final, documents et publication

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `package.json` (description), `memory/{INDEX,decisions,lessons,backlog}.md`

- [ ] **Step 1 : Mise à jour depuis la version publiée**, dans un Edge sans fenêtre, avec un serveur qui envoie `Cache-Control: max-age` : données de Tarot et d'Uno intactes, aucun ancien fichier dans le cache, les trois jeux s'ouvrent hors ligne.
- [ ] **Step 2 : Documents** : README (tableau des jeux, section Skull King), mémoire, lot 2 retiré de `backlog.md`.
- [ ] **Step 3 : Vérifications**, puis commit `docs: README et mémoire du Skull King`.
- [ ] **Step 4 : Relecture finale** de la branche par un relecteur neuf, puis une passe de correction.
- [ ] **Step 5 : Demander l'accord du propriétaire** pour publier. **Ne pas continuer sans un oui.**
- [ ] **Step 6 : Publier** : `git switch master`, `git merge --ff-only skull-king`, `git push origin master:main`, suivre jusqu'à `built`, puis comparer les fichiers en ligne avec ceux du projet.
