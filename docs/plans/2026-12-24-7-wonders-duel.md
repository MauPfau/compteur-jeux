# 7 Wonders Duel : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** enregistrer le résultat d'une partie de 7 Wonders Duel (2 joueurs), aux points ou par suprématie, avec ou sans Panthéon et Agora.

**Architecture:** un nouveau type de jeu dans `js/games/7wondersduel/`, avec son écran de partie (`gameView`) et son calcul (`compute`) comme Magic. Une partie contient une seule « feuille », commune aux deux joueurs : la façon dont la partie s'est terminée, puis le vainqueur ou les points de chacun. Enregistrer la feuille termine la partie.

**Tech Stack:** HTML, CSS, JavaScript (modules ES), tests avec `node --test`. Aucune dépendance.

**Spec:** `docs/plans/2026-12-24-7-wonders-design.md`, sections « 7 Wonders Duel » et « Commun »

risk: normal

## Global Constraints

- Aucune dépendance, aucune étape de construction. Textes, documents et commits en français. Pas d'`innerHTML`.
- Données et calculs des autres jeux inchangés : leurs tests passent sans changement. Les écrans communs ne citent aucun jeu.
- `id: '7wondersduel'`, `name: '7 Wonders Duel'`, `storageKey: 'compteur-7wondersduel'`, `dealWord: 'feuille'`, exactement 2 joueurs. Panthéon et Agora décochés au départ.
- Charte `docs/charte-rendu.md` : contraste d'au moins 4,5, zones à toucher de 44 px, pas de défilement horizontal de la page à 320 px, emblème dessiné pour l'app.
- Tout nouveau fichier va dans `ASSETS` de `sw.js`. `CACHE` passe à `compteur-v7`, avec `tests/sw.test.js`.
- Publier demande l'accord du propriétaire.

## Review Focus

1. Champ vide = 0 ; champ illisible (« 1o ») : message et enregistrement impossible (tâche 1 pour le calcul, tâche 3 à l'écran).
2. Passer de « Aux points » à une suprématie, puis revenir : les points tapés ne sont pas perdus avant l'enregistrement (tâche 3), et une suprématie enregistrée ne garde aucun point caché (tâche 1).
3. Correction d'une partie terminée, abandonnée en route : la partie reste lisible, sa feuille est intacte et peut être enregistrée de nouveau (tâche 2).
4. Feuille enregistrée deux fois (page restée ouverte, double appui) : une seule feuille par partie (tâche 1).
5. Import sur un téléphone où un joueur existe déjà sous un autre identifiant : vainqueur, points et militaire suivent le bon joueur (tâche 1).

---

### Task 1: Calcul, données et statistiques

**Files:**
- Create dans `js/games/7wondersduel/` : `scoring.js`, `stats.js`
- Test: `tests/7wondersduel.test.js`

**Interfaces:**
- Consumes: `fieldValue(text)` de `js/games/7wonders/scoring.js`, à déplacer dans `js/ui.js` (import mis à jour dans `js/games/7wonders/deal.js` et `tests/7wonders.test.js` : un jeu n'importe pas un autre jeu).
- Produces dans `scoring.js` :
  - `DEFAULTS = { pantheon: false, agora: false }`, `validateOptions`, `describeOptions` (« Jeu de base », « Panthéon · Agora »)
  - `ENDS: { points: 'Aux points', military: 'Suprématie militaire', science: 'Suprématie scientifique', politics: 'Suprématie politique' }`, `endsFor(options): string[]` (`politics` seulement avec Agora)
  - `Deal = { end, winnerId: string|null, sheets: Sheet[]|null, military: { playerId: string|null, points: 0|2|5|10 } | null }`. Aux points : `winnerId` à `null`, une `Sheet` par joueur. Suprématie : `sheets` et `military` à `null`.
  - `Sheet = { playerId, blue, green, yellow, guilds, temples, wonders, progress, coins, divinities, senate }`, nombres à 0 au départ ; `temples` est un nombre de temples (0 à 3)
  - `emptyDeal(playerIds): Deal` (aux points), `rows(options): {key, label}[]`
  - `sheetPoints(sheet, military, options): {parts, total}`
  - `cleanDeal`, `mapDeal`, `validateDeal(deal, playerIds, options): string[]`, `validateNew(deal, game): string|null`
  - `compute(game): {deals, totals, cumulative, ranking}` ; `deals[0].result.parts[playerId]` : points par ligne, absent pour une suprématie
- Produces dans `stats.js` : `duelStats(state): PlayerStats[]`, même forme que `sheetStats` (`js/sheetstats.js`), plus `wins: { points, military, science, politics }`

- [x] **Step 1 : tests qui échouent**

```js
const IDS = ['a', 'b'];
const ALL = { pantheon: true, agora: true };
const ANNE = { blue: 20, green: 8, yellow: 6, guilds: 7, temples: 2, wonders: 9, progress: 4, coins: 11, divinities: 9, senate: 3 };
const byPoints = (a, b = {}, military = { playerId: null, points: 0 }) => ({ ...emptyDeal(IDS), military, sheets: [{ ...emptyDeal(IDS).sheets[0], ...a }, { ...emptyDeal(IDS).sheets[1], ...b }] });
const supremacy = (end, winnerId) => ({ end, winnerId, sheets: null, military: null });
const result = (deal, options = DEFAULTS) => compute({ playerIds: IDS, options, deals: [cleanDeal(deal)], finishedAt: 1 });
const ranks = (deal, options) => result(deal, options).ranking.map((r) => [r.id, r.rank]);

test('points, avec puis sans extension', () => {
  const five = { playerId: 'a', points: 5 };
  assert.deepEqual(result(byPoints(ANNE, {}, five), ALL).totals, { a: 79, b: 0 });
  assert.deepEqual(result(byPoints(ANNE, {}, five)).totals, { a: 62, b: 0 });
  assert.deepEqual([0, 1, 2, 3].map((temples) => result(byPoints({ temples }), ALL).totals.a), [0, 5, 12, 21]);
  assert.deepEqual([2, 3, 11].map((coins) => result(byPoints({ coins })).totals.a), [0, 1, 3]);
});
test('égalité : le plus de points bleus, sinon victoire partagée', () => {
  assert.deepEqual(ranks(byPoints({ blue: 10, green: 5 }, { blue: 12, green: 3 })), [['b', 1], ['a', 2]]);
  assert.deepEqual(ranks(byPoints({ blue: 10 }, { blue: 10 })), [['a', 1], ['b', 1]]);
});
test('suprématie : un vainqueur, aucun point gardé', () => {
  assert.deepEqual(ranks(supremacy('science', 'b')), [['b', 1], ['a', 2]]);
  assert.deepEqual(cleanDeal({ ...byPoints(ANNE), end: 'military', winnerId: 'a' }), supremacy('military', 'a'));
  assert.equal(cleanDeal({ ...byPoints(ANNE), winnerId: 'a' }).winnerId, null);
});
test('lignes et fins selon les extensions', () => {
  assert.deepEqual(rows(DEFAULTS).map((r) => r.key), ['blue', 'green', 'yellow', 'guilds', 'wonders', 'progress', 'coins', 'military']);
  assert.deepEqual(rows(ALL).map((r) => r.key), ['blue', 'green', 'yellow', 'temples', 'wonders', 'progress', 'coins', 'military', 'divinities', 'senate']);
  assert.deepEqual(endsFor(DEFAULTS), ['points', 'military', 'science']);
  assert.deepEqual(endsFor(ALL), ['points', 'military', 'science', 'politics']);
});
test('feuille refusée', () => {
  const bad = (deal, re, options = ALL) => assert.match(validateDeal(cleanDeal(deal), IDS, options).join(' '), re);
  bad(byPoints({ blue: NaN }), /Bleu : de 0 à 199/);
  bad(byPoints({ temples: 2 }, { temples: 2 }), /3 Grands Temples au plus à vous deux/);
  bad(byPoints({}, {}, { playerId: 'a', points: 3 }), /Militaire : 2, 5 ou 10/);
  bad(byPoints({}, {}, { playerId: null, points: 5 }), /Militaire/);
  bad(supremacy('science', null), /Indique qui a gagné/);
  bad(supremacy('politics', 'a'), /Fin de partie inconnue/, DEFAULTS);
  bad({ ...byPoints({}), sheets: [byPoints({}).sheets[0]] }, /Joueur inconnu/);
});
test('une seule feuille par partie, sauvegarde et réimport', () => {
  const store = createStore(duel, memoryStorage());
  const [anne, bob] = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const g = store.createGame([anne, bob], ALL);
  const base = emptyDeal([anne, bob]);
  store.addDeal(g.id, { ...base, military: { playerId: bob, points: 10 }, sheets: [{ ...base.sheets[0], blue: 9 }, base.sheets[1]] });
  assert.throws(() => store.addDeal(g.id, supremacy('science', anne)), /Le résultat est déjà enregistré\./);
  store.finishGame(g.id);
  const g2 = store.createGame([anne, bob]);
  store.addDeal(g2.id, supremacy('military', bob));
  store.finishGame(g2.id);
  const to = createStore(duel, memoryStorage());
  const known = to.addPlayer('Benoît').id;
  to.importData(store.exportData());
  for (const game of to.games()) assert.equal(compute(game).ranking[0].id, known);
  assert.deepEqual(compute(to.game(g.id)).totals, { [anne]: 9, [known]: 10 });
});
test('statistiques : victoires par type, moyennes aux points seulement', () => {
  const store = createStore(duel, memoryStorage());
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const play = (deal) => { const g = store.createGame(ids); store.addDeal(g.id, deal); store.finishGame(g.id); };
  const base = emptyDeal(ids);
  play({ ...base, sheets: [{ ...base.sheets[0], blue: 30 }, { ...base.sheets[1], blue: 20 }] });
  play(supremacy('science', ids[0]));
  play(supremacy('military', ids[1]));
  const [anne, benoit] = duelStats(store.getState());
  assert.deepEqual([anne.name, anne.gamesPlayed, anne.gamesWon, anne.wins], ['Anne', 3, 2, { points: 1, military: 0, science: 1, politics: 0 }]);
  assert.deepEqual([anne.best, anne.average, anne.parts.blue, anne.parts.senate], [30, 30, 30, null]);
  assert.deepEqual([benoit.gamesWon, benoit.wins.military, benoit.best], [1, 1, 20]);
});
```

`duel` vient de `js/games/7wondersduel/index.js`, créé à la tâche 2. Pour cette tâche, le test définit `const duel = { id, storageKey, dealWord: 'feuille', targetScore: null, players: { min: 2, max: 2, error: 'Choisis 2 joueurs.' }, options: { defaults: DEFAULTS, validate: validateOptions }, cleanDeal, validateDeal, validateNew, mapDeal, compute }` avec les valeurs des contraintes ; la tâche 2 remplace cette ligne par l'import.

Vérification du total : 20 + 8 + 6 + 12 + 9 + 4 + 3 + 5 + 9 + 3 = 79 ; sans extension, les guildes remplacent les temples : 20 + 8 + 6 + 7 + 9 + 4 + 3 + 5 = 62.

- [x] **Step 2 :** `node --test tests/7wondersduel.test.js` → échec, module introuvable.
- [x] **Step 3 : écrire `scoring.js` et `stats.js`.** Points de `temples` : `[0, 5, 12, 21]`. Libellés : Bleu, Vert, Jaune, Guildes, Grands Temples, Merveilles, Progrès, Pièces, Militaire, Divinités, Sénat. `validateDeal` contrôle `end` avec `endsFor(options)`, puis les joueurs des feuilles (les deux, dans l'ordre de la partie). Une partie sans feuille : totaux à 0, tout le monde au rang 1, `deals` vide. Une suprématie : totaux à 0, vainqueur au rang 1, l'autre au rang 2. Statistiques : ex æquo = gagné pour les deux, comme les autres jeux à feuilles ; `best`, `average` et `parts` sur les parties aux points.
- [x] **Step 4 :** même commande → tout passe ; ajouter les deux fichiers à `ASSETS`, puis `bash .claude/verify.sh` → tout passe.
- [x] **Step 5 : commit** `feat: calcul et statistiques de 7 Wonders Duel`

### Task 2: Le jeu dans l'app, sans la saisie

**Files:**
- Create dans `js/games/7wondersduel/` : `index.js`, `options.js`, `result.js`, `statsview.js`, `rules.js`
- Modify: `js/views/sheetstats.js`, `js/games.js`, `css/app.css`, `sw.js`, `tests/sw.test.js`
- Test: `tests/7wondersduel.test.js`

**Interfaces:**
- Consumes: tout ce que produit la tâche 1 ; `removeGame(ctx, game)` de `js/games/magic/tools.js`, à déplacer dans `js/views/dealform.js` (import de Magic mis à jour, comportement inchangé).
- Produces:
  - `duel` (type de jeu), avec `compute`, `gameView: resultView`, `dealView` (tâche 3), `liveText`
  - `resultText(game, name): string|null` dans `result.js`
  - `sheetStatsView(ctx, stats, labels, extra?: (s: PlayerStats) => Node[])` : cases de plus sous « Score moyen » ; sans `extra`, page inchangée

- [x] **Step 1 : tests qui échouent**

```js
test('résultat en une phrase', () => {
  const game = (deal, options = ALL) => ({ playerIds: IDS, options, deals: deal ? [cleanDeal(deal)] : [], finishedAt: null });
  const name = (id) => ({ a: 'Anne', b: 'Benoît' })[id];
  assert.equal(resultText(game(null), name), null);
  assert.equal(resultText(game(byPoints({ blue: 30 }, { blue: 20 })), name), 'Anne gagne, 30 à 20.');
  assert.equal(resultText(game(byPoints({ blue: 10, green: 5 }, { blue: 12, green: 3 })), name), 'Benoît gagne, 15 à 15 : 12 points bleus contre 10.');
  assert.equal(resultText(game(byPoints({ blue: 10 }, { blue: 10 })), name), 'Victoire partagée, 10 à 10.');
  assert.equal(resultText(game(supremacy('politics', 'b')), name), 'Benoît gagne par suprématie politique.');
  assert.equal(duel.liveText(game(null), name), 'Anne contre Benoît');
});
```

Ajouter au test « une seule feuille par partie » : après `store.reopenGame(g.id)`, `compute(store.game(g.id)).totals` est inchangé, et `store.updateDeal` puis `store.finishGame` réussissent. Dans `tests/sw.test.js` : `'compteur-v7'` donné, `'compteur-v6'` supprimé.

- [x] **Step 2 :** `node --test tests/7wondersduel.test.js tests/sw.test.js` → échec.
- [x] **Step 3 : écrire le type de jeu**, après `7wonders` dans `GAMES`. Couleurs : clair `--game: #5c5e14; --game-ink: #5c5e14; --game-soft: #eff0d3` ; sombre `--game: #6b6e1c; --game-ink: #cdd07a; --game-soft: #2f3012`. Emblème : deux pyramides côte à côte, l'une à demi effacée. Joueurs : `min: 2, max: 2, error: 'Choisis 2 joueurs.'`.
- [x] **Step 4 : écrire `resultView`** (écran de partie) :
  - partie sans feuille : bandeau commun, « Anne contre Benoît », bouton « Saisir le résultat » vers `/partie/<id>/donne`, « Supprimer cette partie » ;
  - avec une feuille : `resultText` en titre ; aux points, classement (`podium`) et tableau à deux colonnes par ligne utile, avec le total ; bouton « Corriger le résultat » (rouvre la partie si elle est terminée, puis va à la saisie) ; « Supprimer cette partie ».
- [x] **Step 5 : réglages, stats, règles.** Réglages : deux cases sous « Avec ». Stats : `sheetStatsView` avec, en plus, les victoires aux points, militaires, scientifiques et politiques. Règles : résumé écrit pour l'app (fin de partie et suprématies : jeton Conflit dans la capitale adverse, 6 symboles scientifiques différents, les 6 chambres du Sénat avec Agora ; tableau des points ; égalité ; Grands Temples 5, 12 et 21 ; Sénat 1 à 3 points par chambre contrôlée), avec un lien vers https://www.rprod.com/en/games/7-wonders-duel.
- [x] **Step 6 :** `bash .claude/verify.sh` → tout passe. `dealView` peut n'être, à ce stade, que l'écran de partie.
- [x] **Step 7 : commit** `feat: 7 Wonders Duel, écran de partie, stats et règles`

### Task 3: La saisie

**Files:**
- Create: `js/games/7wondersduel/deal.js`
- Modify: `js/games/7wondersduel/index.js`, `css/app.css`, `sw.js`

**Interfaces:**
- Consumes: `seg`, `field`, `keepFocus`, `problemBox`, `messagePage` de `js/views/dealform.js` ; `fieldValue` de `js/ui.js` ; tâches 1 et 2.
- Produces: `dealView(ctx, gameId): Node`

- [x] **Step 1 : écrire l'écran.**
  - « Comment la partie s'est-elle terminée ? » : boutons `endsFor(options)`, « Aux points » choisi au départ.
  - Suprématie : « Qui a gagné ? », un bouton par joueur, aucun choisi au départ.
  - Aux points : grille à trois colonnes (ligne, joueur 1, joueur 2), un champ numérique par case, vide = 0, `aria-label` « Bleu, Anne ». Libellés de saisie « Pièces (1 point par 3) » et « Grands Temples (nombre) ». Militaire à part : « Personne », Anne, Benoît, puis 2, 5 ou 10 points si quelqu'un avance.
  - En bas, `.sticky-action` : le problème s'il y en a un, sinon `resultText` en direct ; bouton « Enregistrer et terminer » : `addDeal` ou `updateDeal`, puis `finishGame`, puis retour à la partie.
  - Les points tapés restent en mémoire de la page quand on change de fin. Partie déjà terminée : page « Partie terminée » (`messagePage`).
- [x] **Step 2 : essai** dans un navigateur sans fenêtre, profil temporaire, port libre, comme pour 7 Wonders, à 320, 360 et 768 px, en clair et en sombre :
  - feuille d'Anne du test (79 points avec les deux extensions), « 1o » dans Bleu (message, bouton désactivé) ;
  - aux points → science → aux points : les points sont toujours là ;
  - suprématie politique, correction d'une partie terminée, abandon de la correction puis reprise ;
  - historique (« 1er : … »), tuile (« Anne contre Benoît »), stats, règles, ouverture hors ligne sur `#/7wondersduel`.
  Attendu : aucune erreur dans la console, aucun défilement horizontal de la page.
- [x] **Step 3 :** `bash .claude/verify.sh` → tout passe.
- [x] **Step 4 : commit** `feat: saisie du résultat de 7 Wonders Duel`

### Task 4: Documents et publication

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `index.html`, `manifest.webmanifest`, `package.json`, `memory/INDEX.md`, `memory/decisions.md`, `memory/backlog.md`

- [x] **Step 1 : documents.** README : ligne du tableau, section « À 7 Wonders Duel », Magic et Duel comme exemples de `gameView` et `compute`, sources des règles. Mémoire : décisions du lot, Duel retiré de `backlog.md`.
- [x] **Step 2 :** `bash .claude/verify.sh`, puis commit `docs: 7 Wonders Duel`.
- [ ] **Step 3 : demander l'accord du propriétaire**, puis publier (`git push origin master:main`) et comparer les fichiers en ligne aux fichiers locaux.
