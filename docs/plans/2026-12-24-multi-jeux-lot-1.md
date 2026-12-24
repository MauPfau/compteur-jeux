# Lot 1 : base multi-jeux et Uno, plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** une page d'accueil demande à quoi on joue ; le Tarot marche exactement comme avant ; l'Uno est jouable de la création au classement final.

**Architecture:** chaque jeu est un objet (« type de jeu ») qui décrit ses règles et fournit ses écrans propres. Le magasin de données, les calculs de totaux et les écrans communs reçoivent ce type en paramètre et ne connaissent aucun jeu en particulier. Chaque jeu a sa clé de stockage et ses adresses (`#/tarot/...`, `#/uno/...`).

**Tech Stack:** HTML, CSS, JavaScript (modules ES), tests avec `node --test`. Aucune dépendance.

**Spec:** `docs/plans/2026-12-24-multi-jeux-design.md`

## Global Constraints

- Aucune dépendance, aucune étape de construction.
- Clé `compteur-tarot`, format et `version: 1` inchangés. Ouvrir l'app n'écrit rien dans le stockage.
- Barème, saisie, stats et règles du Tarot inchangés. Dans ses tests existants, seuls les chemins d'import et l'appel à `createStore` peuvent changer.
- Aucun écran commun ne teste l'identifiant d'un jeu (`if (type.id === ...)` interdit).
- Tout nouveau fichier de `css/`, `js/`, `icons/` entre dans `ASSETS` de `sw.js` dans la même tâche ; un fichier déplacé y change de chemin.
- Ne pas construire ce qui ne sert qu'aux lots suivants : manche en attente, équipes, feuille de score, départage.
- Textes de l'app, documents et messages de commit en français. Pas d'`innerHTML`.
- Branche de travail : `multi-jeux`. **Ne rien pousser sans l'accord du propriétaire** (pousser sur `main` publie le site).
- Vérification à la fin de chaque tâche : `npm test` et `node scripts/check.mjs` (attendu : `fail 0` et `check : OK`).
- Essais dans le navigateur sur le port **8081** (`node scripts/serve.mjs 8081`), pour ne pas toucher aux données de test du port 8080. Après une modification du code, faire `location.reload()`.

## Review Focus

1. Corriger une manche après avoir atteint 500 fait redescendre le total : l'annonce de fin doit disparaître (tâche 5).
2. Changer « qui a fini » après avoir saisi des points : les points du nouveau gagnant sont ignorés et ceux de l'ancien sont demandés (tâche 5).
3. Importer la sauvegarde du mauvais jeu : refus clair, rien n'est modifié (tâches 5 et 6).
4. Importer une partie d'Uno dont le score visé est absent (500 par défaut) ou absurde (refus) (tâche 5).
5. Jouer à deux jeux dans deux pages ouvertes : enregistrer dans l'un ne touche pas les données de l'autre (tâche 5).

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/games.js` (créé) | liste `GAMES`, dans l'ordre d'affichage |
| `js/routes.js` (créé) | lecture d'une adresse, fonction pure |
| `js/results.js` (créé) | totaux, évolution, classement, score visé atteint |
| `js/store.js` | données communes, configurées par un type de jeu |
| `js/app.js` | magasins par jeu, vue à afficher, barre d'onglets |
| `js/ui.js` | + `stat`, `orDash`, `scoreText`, `plural` |
| `js/views/choice.js` (créé) | page de choix du jeu |
| `js/views/dealform.js` (créé) | morceaux communs aux écrans de saisie |
| `js/views/{home,newgame,players,game,chart,backup}.js` | écrans communs, sans rien de propre au Tarot |
| `js/games/tarot/{index,scoring,stats,deal,statsview,rules}.js` | Tarot (déplacé) |
| `js/games/uno/{index,scoring,stats,deal,statsview,rules}.js` (créés) | Uno |

### Le type de jeu

Forme exacte, utilisée par toutes les tâches :

```js
/**
 * @typedef {object} GameType
 * @property {string} id            'tarot' | 'uno' : premier morceau de l'adresse
 * @property {string} name          'Tarot' | 'Uno'
 * @property {string} storageKey    'compteur-tarot' | 'compteur-uno' ; sert aussi de champ `app` à l'export
 * @property {'donne'|'manche'} dealWord   toujours un mot féminin
 * @property {{min:number, max:number, error:string, hint:string}} players
 * @property {number|null} targetScore     score visé par défaut, ou null
 * @property {boolean} signedScores        true : « +12 » ; false : « 12 »
 * @property {string} highlightHint        'Case verte = preneur.'
 * @property {(input) => object} cleanDeal
 * @property {(deal, playerIds: string[]) => string[]} validateDeal   liste de problèmes, vide si tout va bien
 * @property {(deal, playerIds: string[]) => {scores: Record<string, number>}} scoreDeal   lève une erreur si la donne est invalide
 * @property {(deal, mapId: (id) => id) => object} mapDeal            remplace les identifiants des joueurs (import)
 * @property {(deal, result, name: (id) => string) => {title: string, detail: string, highlight: string|null}} describeDeal
 * @property {(ctx, gameId, dealId?) => Node} dealView
 * @property {(ctx) => Node} statsView
 * @property {(ctx) => Node} rulesView
 */
```

`ctx`, reçu par toutes les vues : `{ type, store, go(hash), render(options), link(path) }`. `link('/partie/x')` rend l'adresse complète pour le jeu ouvert.

---

### Task 1 : Filet de sécurité sur les données du Tarot

Fige le comportement actuel **avant** toute modification.

**Files:**
- Create: `tests/fixtures/tarot-v1.json`, `tests/compat.test.js`

**Interfaces:**
- Produces: `tests/fixtures/tarot-v1.json` = `{ raw, backup, totals, stats }` : `raw` est le texte exact du stockage, `backup` le texte exporté, `totals` les totaux par identifiant de partie, `stats` le résultat de `playerStats`.

- [ ] **Step 1 : Générer les données avec le code actuel.** Écrire ce script hors du projet (dossier temporaire), le lancer depuis la racine du projet avec `node <script>`, puis ne pas le garder :

```js
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const load = (p) => import(pathToFileURL(resolve(p)).href);
const { createStore, memoryStorage, STORAGE_KEY } = await load('js/store.js');
const { computeGame, playerStats } = await load('js/stats.js');
let t = 1766000000000;
const storage = memoryStorage();
const store = createStore(storage, () => (t += 60000));
const [a, b, c, d, e] = ['Alice', 'Bob', 'Chloé', 'David', 'Ève'].map((n) => store.addPlayer(n).id);
const none = { announced: false, result: 'none' };
const deal = (takerId, over) => ({ takerId, contract: 'garde', bouts: 2, points: 52, pointsFor: 'attack', petitAuBoutBy: null, poignees: [], chelem: none, ...over });
const g4 = store.createGame([a, b, c, d]);
store.addDeal(g4.id, deal(a, { petitAuBoutBy: a, poignees: [{ playerId: b, size: 'simple' }] }));
store.addDeal(g4.id, deal(b, { contract: 'prise', points: 30 }));
store.addDeal(g4.id, deal(c, { contract: 'garde_sans', bouts: 3, points: 91, chelem: { announced: true, result: 'attack' } }));
store.finishGame(g4.id);
const g5 = store.createGame([a, b, c, d, e]);
store.addDeal(g5.id, deal(e, { partnerId: c }));
store.addDeal(g5.id, deal(a, { partnerId: null, contract: 'garde_contre', points: 40.5, pointsFor: 'defense' }));
store.finishGame(g5.id);
const g3 = store.createGame([c, a, e]);
store.addDeal(g3.id, deal(e, { points: 40.5 }));
const totals = Object.fromEntries(store.games().map((g) => [g.id, computeGame(g).totals]));
mkdirSync('tests/fixtures', { recursive: true });
writeFileSync('tests/fixtures/tarot-v1.json', JSON.stringify({
  raw: storage.getItem(STORAGE_KEY), backup: store.exportData(), totals, stats: playerStats(store.getState()),
}, null, 2) + '\n');
```

- [ ] **Step 2 : Écrire `tests/compat.test.js`**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame, playerStats } from '../js/stats.js';

const KEY = 'compteur-tarot';
const { raw, backup, totals, stats } = JSON.parse(readFileSync(new URL('./fixtures/tarot-v1.json', import.meta.url), 'utf8'));
const totalsOf = (store) => Object.fromEntries(store.games().map((g) => [g.id, computeGame(g).totals]));

test('données Tarot de la version 1 : mêmes parties, totaux et stats', () => {
  const store = createStore(memoryStorage({ [KEY]: raw }));
  assert.equal(store.players().length, 5);
  assert.equal(store.games().length, 3);
  assert.deepEqual(totalsOf(store), totals);
  assert.deepEqual(playerStats(store.getState()), stats);
  assert.equal(store.currentGame().playerIds.length, 3);
});

test('ouvrir des données Tarot existantes n\'écrit rien', () => {
  const storage = memoryStorage({ [KEY]: raw });
  const store = createStore(storage);
  store.games();
  store.sync();
  assert.equal(storage.getItem(KEY), raw);
  assert.deepEqual(storage.keys(), [KEY]);
});

test('une sauvegarde Tarot exportée avant le multi-jeux s\'importe', () => {
  const store = createStore(memoryStorage());
  assert.deepEqual(store.importData(backup), { playersAdded: 5, gamesAdded: 3, gamesSkipped: 0 });
  assert.deepEqual(totalsOf(store), totals);
});
```

- [ ] **Step 3 : Lancer** `npm test`. Attendu : `pass 42`, `fail 0` (39 tests existants + 3).
- [ ] **Step 4 : Commit** `test: données Tarot de référence avant le multi-jeux`

---

### Task 2 : Calculs et données configurés par un type de jeu

**Files:**
- Create: `js/results.js`, `js/games/tarot/index.js`
- Move (`git mv`): `js/scoring.js` → `js/games/tarot/scoring.js` ; `js/stats.js` → `js/games/tarot/stats.js`
- Modify: `js/store.js`, `js/app.js`, les imports de `js/views/*.js`, `sw.js`
- Test: `tests/scoring.test.js`, `tests/store.test.js`, `tests/compat.test.js` (imports et `createStore`), `tests/results.test.js` (créé)

**Interfaces:**
- Produces:
  - `js/results.js` : `computeGame(type, game)` → `{ deals: {deal, result}[], totals, cumulative, ranking }` ; `rank(ids, totals)` (déplacé de `stats.js`, inchangé)
  - `js/games/tarot/stats.js` : `computeGame(game)` (appelle celui de `results.js` avec le calcul du Tarot), `playerStats(state)`, et réexport de `rank`
  - `js/games/tarot/index.js` : `export const tarot` (GameType sans les trois vues, ajoutées à la tâche 3)
  - `js/store.js` : `createStore(type, storage?, now?)`, `checkShape(data, type)`, `memoryStorage`, `newId`, `DATA_VERSION`. `STORAGE_KEY` et `EXPORT_APP` disparaissent au profit de `type.storageKey`.

- [ ] **Step 1 : Adapter les tests existants.** Nouveaux chemins ; `createStore(storage, now)` devient `createStore(tarot, storage, now)` ; dans `store.test.js`, `const STORAGE_KEY = tarot.storageKey;`. Aucune valeur attendue ne change.
- [ ] **Step 2 : Écrire `tests/results.test.js`** avec un jeu fictif, pour prouver que le commun ne dépend pas du Tarot :

```js
const fake = {
  id: 'fictif', name: 'Fictif', storageKey: 'compteur-fictif', dealWord: 'manche', targetScore: null, signedScores: false,
  players: { min: 2, max: 6, error: 'Choisis 2 à 6 joueurs.', hint: '' },
  cleanDeal: (d) => ({ who: d.who, pts: d.pts }),
  validateDeal: (d, ids) => (ids.includes(d.who) ? [] : ['Joueur inconnu dans la manche.']),
  scoreDeal: (d, ids) => ({ scores: Object.fromEntries(ids.map((id) => [id, id === d.who ? d.pts : 0])) }),
  mapDeal: (d, mapId) => ({ ...d, who: mapId(d.who) }),
};

test('totaux, évolution et classement pour n\'importe quel jeu', () => {
  const r = computeGame(fake, { playerIds: ['a', 'b'], deals: [{ who: 'a', pts: 5 }, { who: 'b', pts: 8 }] });
  assert.deepEqual(r.totals, { a: 5, b: 8 });
  assert.deepEqual(r.cumulative, [{ a: 0, b: 0 }, { a: 5, b: 0 }, { a: 5, b: 8 }]);
  assert.equal(r.ranking[0].id, 'b');
});

test('le magasin applique le nombre de joueurs, le mot et la clé du jeu', () => {
  const storage = memoryStorage();
  const store = createStore(fake, storage);
  const ids = ['A', 'B'].map((n) => store.addPlayer(n).id);
  assert.throws(() => store.createGame([ids[0]]), /Choisis 2 à 6 joueurs\./);
  const g = store.createGame(ids);
  store.addDeal(g.id, { who: ids[0], pts: 3, inconnu: true });
  assert.deepEqual(Object.keys(store.game(g.id).deals[0]).sort(), ['createdAt', 'id', 'pts', 'who']);
  assert.throws(() => store.updateDeal(g.id, 'absente', { who: ids[0], pts: 1 }), /Manche introuvable\./);
  assert.deepEqual(storage.keys(), ['compteur-fictif']);
  assert.equal(JSON.parse(store.exportData()).app, 'compteur-fictif');
});

test('import : les joueurs fusionnés sont remplacés dans les donnes du jeu', () => {
  const from = createStore(fake, memoryStorage());
  const ids = ['Zoé', 'Yann'].map((n) => from.addPlayer(n).id);
  from.addDeal(from.createGame(ids).id, { who: ids[0], pts: 4 });
  const to = createStore(fake, memoryStorage());
  const zoe = to.addPlayer('zoé');
  to.importData(from.exportData());
  assert.equal(to.games()[0].deals[0].who, zoe.id);
});
```

- [ ] **Step 3 : Lancer** `npm test`. Attendu : échec, modules introuvables.
- [ ] **Step 4 : Déplacer les fichiers et écrire `js/results.js`.** Le corps de `computeGame` est celui de l'actuel `stats.js`, avec `type.scoreDeal`.
- [ ] **Step 5 : Écrire `js/games/tarot/index.js`.** Valeurs : `id: 'tarot'`, `name: 'Tarot'`, `storageKey: 'compteur-tarot'`, `dealWord: 'donne'`, `players: { min: 3, max: 5, error: 'Choisis 3, 4 ou 5 joueurs.', hint: 'Touche les joueurs dans l\'ordre autour de la table (3 à 5 joueurs).' }`, `targetScore: null`, `signedScores: true`, `highlightHint: 'Case verte = preneur.'`. `cleanDeal` vient de `store.js`. `mapDeal` reprend le remplacement des identifiants d'`importData` (preneur, partenaire en gardant `undefined`, petit au bout, poignées). `describeDeal` rend le libellé du contrat, « gagnée de 11 » / « chutée de 3 » (« invalide » sans résultat) et le preneur.
- [ ] **Step 6 : Adapter `js/store.js`.** Remplacer chaque référence au Tarot par le type : clé, limites de joueurs (création et `checkShape`), `cleanDeal`, `validateDeal`, `mapDeal`, « Donne introuvable. » et « donne invalide » d'après `dealWord`. `store.js` n'importe plus rien du Tarot.
- [ ] **Step 7 : Raccorder** `js/app.js` (`createStore(tarot, storage)`, `tarot.storageKey` pour l'événement `storage`), les imports des vues et `ASSETS`.
- [ ] **Step 8 : Lancer** les vérifications. Attendu : `pass 45`, `check : OK`. Ouvrir l'app sur le port 8081 : créer une partie, saisir une donne, voir les stats ; aucune erreur en console.
- [ ] **Step 9 : Commit** `refactor: calculs et données configurés par un type de jeu`

---

### Task 3 : Écrans communs séparés de ceux du Tarot

Aucun changement visible à la fin de cette tâche.

**Files:**
- Create: `js/views/dealform.js`
- Move: `js/views/deal.js` → `js/games/tarot/deal.js` ; `js/views/rules.js` → `js/games/tarot/rules.js` ; `js/views/stats.js` → `js/games/tarot/statsview.js`
- Modify: `js/ui.js`, `js/app.js`, `js/games/tarot/index.js`, `js/views/{home,newgame,players,game,chart,backup}.js`, `sw.js`
- Test: `tests/views.test.js`

**Interfaces:**
- Consumes: `computeGame(type, game)`, `GameType` (tâche 2)
- Produces:
  - `js/ui.js` : `plural(n, word)` ; `scoreText(type, n)` = `signed(n)` ou `fmt(n)` selon `type.signedScores` ; `stat(label, value, cls?)` et `orDash(v, format?)` (venus des stats du Tarot)
  - `js/views/dealform.js` : `seg(options, current, onPick, { cols, label }?)`, `field(label, ...content)` (venus de la saisie du Tarot, inchangés) ; `openDeal(ctx, gameId, dealId)` → `{ game, existing, number, back, locked }`, où `locked` est la page « Partie terminée » ou `null`, et qui lève « Partie introuvable. » ou « Donne introuvable. » ; `saveDeal(ctx, game, existing, deal)` ; `removeDeal(ctx, game, existing, number)` → promesse
  - `deleteGamesMessage(games, dealWord = 'donne')`, `backupFileName(date = new Date(), storageKey = 'compteur-tarot')`, `scoreChart(type, players, cumulative)`
  - `ctx.type` et `ctx.link(path)`. Ici, `link` rend `'#' + path`.

- [ ] **Step 1 : Compléter `tests/views.test.js`** (imports mis à jour) :

```js
test('textes selon le jeu : mot employé et nom de fichier', () => {
  assert.match(deleteGamesMessage([{ deals: [{}, {}] }], 'manche'), /^Supprimer cette partie \(2 manches\) \? /);
  assert.equal(backupFileName(new Date(2026, 11, 9), 'compteur-uno'), 'compteur-uno-sauvegarde-2026-12-09.json');
});

test('affichage des scores avec ou sans signe', () => {
  assert.equal(scoreText({ signedScores: true }, 12), '+12');
  assert.equal(scoreText({ signedScores: false }, 12), '12');
  assert.equal(plural(1, 'manche'), '1 manche');
  assert.equal(plural(3, 'manche'), '3 manches');
});
```

- [ ] **Step 2 : Lancer** `npm test`. Attendu : échec sur ces deux tests.
- [ ] **Step 3 : Déplacer les écrans du Tarot**, extraire `dealform.js`, ajouter les trois vues à l'objet `tarot`. `app.js` appelle `type.dealView`, `type.statsView` et `type.rulesView`.
- [ ] **Step 4 : Rendre les écrans communs génériques.** Remplacer les adresses écrites en dur par `ctx.link(...)`, « donne » par `type.dealWord`, `signed` par `scoreText`, 3 et 5 par `type.players`. Le tableau de `game.js` utilise `type.describeDeal` et `type.highlightHint`. La page Sauvegarde ajoute la phrase « Chaque jeu a sa propre sauvegarde : celle-ci ne contient que le jeu <nom>. »
- [ ] **Step 5 : Contrôler** : `grep -rnE "scoring|CONTRACTS|games/|preneur" js/views js/store.js js/results.js` ne rend rien.
- [ ] **Step 6 : Lancer** les vérifications. Attendu : `pass 47`, `check : OK`. Dans le navigateur, à 375×812 : saisir, corriger et supprimer une donne à 4 et à 5 joueurs, terminer et rouvrir la partie, courbe, stats, règles, export puis import, mode « Trier ». Comparer avec la version publiée : seule la phrase ajoutée à la page Sauvegarde diffère.
- [ ] **Step 7 : Commit** `refactor: écrans communs séparés de ceux du Tarot`

---

### Task 4 : Choix du jeu, adresses par jeu et nouveau nom

**Files:**
- Create: `js/games.js`, `js/routes.js`, `js/views/choice.js`, `tests/routes.test.js`
- Modify: `js/app.js`, `js/ui.js` (`header`), `js/views/home.js`, `css/app.css`, `index.html`, `manifest.webmanifest`, `sw.js`

**Interfaces:**
- Consumes: `tarot`, `ctx.link`
- Produces:
  - `js/games.js` : `GAMES: GameType[]` (ici `[tarot]`)
  - `js/routes.js` : `parseRoute(hash: string, gameIds: string[])` → `{ page: 'choice' }` | `{ page: 'game', gameId, path }` (`path` commence par `/`) | `{ page: 'redirect', to }` | `{ page: 'unknown' }`
  - `js/views/choice.js` : `choiceView({ games, storeOf })`, `tileStatus(store)` → `'Partie en cours'` | `'Aucune partie'` | `'1 partie'` | `'12 parties'`
  - `ctx.link(path)` rend `#/<id><path>`, et `#/<id>` pour `'/'`
  - `header(title, { back, backLabel, actions })`, `backLabel` valant « Retour » par défaut

- [ ] **Step 1 : Écrire `tests/routes.test.js`**

```js
const ids = ['tarot', 'uno'];
test('adresses : choix du jeu, jeu, page inconnue', () => {
  for (const hash of ['', '#', '#/']) assert.deepEqual(parseRoute(hash, ids), { page: 'choice' });
  assert.deepEqual(parseRoute('#/tarot', ids), { page: 'game', gameId: 'tarot', path: '/' });
  assert.deepEqual(parseRoute('#/uno/', ids), { page: 'game', gameId: 'uno', path: '/' });
  assert.deepEqual(parseRoute('#/uno/partie/ab-1/donne', ids), { page: 'game', gameId: 'uno', path: '/partie/ab-1/donne' });
  assert.deepEqual(parseRoute('#/belote', ids), { page: 'unknown' });
});
test('les anciennes adresses renvoient vers le Tarot', () => {
  for (const p of ['nouvelle', 'joueurs', 'stats', 'regles', 'sauvegarde', 'partie/ab-1', 'partie/ab-1/donne/cd-2']) {
    assert.deepEqual(parseRoute(`#/${p}`, ids), { page: 'redirect', to: `#/tarot/${p}` });
  }
});
test('état affiché sur la tuile d\'un jeu', () => {
  const store = (current, n) => ({ currentGame: () => current, games: () => Array(n).fill({}) });
  assert.equal(tileStatus(store({}, 3)), 'Partie en cours');
  assert.equal(tileStatus(store(null, 0)), 'Aucune partie');
  assert.equal(tileStatus(store(null, 1)), '1 partie');
  assert.equal(tileStatus(store(null, 12)), '12 parties');
});
```

- [ ] **Step 2 : Lancer** `npm test`. Attendu : échec, modules introuvables.
- [ ] **Step 3 : Écrire** `routes.js`, `games.js` et `choice.js`. Page : titre « Compteur de points », sous-titre « À quoi on joue ? », grille de deux colonnes de tuiles (lien vers `#/<id>`, nom, état), au moins 96 px de haut, avec les couleurs existantes. Pas de barre d'onglets sur cette page.
- [ ] **Step 4 : Raccorder `app.js`.** Un magasin par jeu, créé à la première demande et gardé. Une redirection utilise `location.replace`. Les onglets passent par `ctx.link`. L'événement `storage` retrouve le jeu par `e.key`, met à jour son magasin, et ne redessine que si ce jeu ou la page de choix est affiché, jamais pendant une saisie.
- [ ] **Step 5 : Accueil d'un jeu** : titre `type.name`, bouton retour vers `#/` avec le libellé « Choisir un autre jeu ».
- [ ] **Step 6 : Nouveau nom.** `index.html` : titre « Compteur de points », description « Compteur de points pour les soirées jeux : Tarot, Uno. ». Manifeste : `name` « Compteur de points », `short_name` « Compteur », même description. `id`, `start_url`, `scope` et icônes inchangés.
- [ ] **Step 7 : `sw.js`** : `CACHE = 'compteur-v2'`. À l'activation, ne supprimer que les caches dont le nom commence par `compteur-` : l'adresse `maupfau.github.io` est partagée avec les autres sites du propriétaire, dont les caches sont effacés aujourd'hui.
- [ ] **Step 8 : Lancer** les vérifications. Attendu : `pass 50`, `check : OK`. Navigateur : choix → Tarot → retour ; `#/stats` mène à `#/tarot/stats`, et le bouton retour du navigateur ne boucle pas ; page inconnue ; clair et sombre à 375×812.
- [ ] **Step 9 : Commit** `feat: page de choix du jeu et adresses par jeu`

---

### Task 5 : Uno, calcul, données et statistiques

**Files:**
- Create: `js/games/uno/scoring.js`, `js/games/uno/stats.js`, `js/games/uno/index.js` (sans vues), `tests/uno.test.js`
- Modify: `js/store.js` (options, refus d'une sauvegarde étrangère), `js/results.js`, `sw.js`

**Interfaces:**
- Consumes: `createStore(type, …)`, `computeGame(type, game)`, `GAMES`
- Produces:
  - Manche d'Uno : `{ winnerId, hands: [{ playerId, points }] }`, une main par autre joueur
  - `scoring.js` : `cleanDeal`, `validateDeal`, `scoreDeal` → `{ scores, total }`, `mapDeal`, `MAX_HAND = 1500`, `parseWhole(text)` → nombre ou `NaN`, `dealFromForm({ winnerId, texts }, playerIds)` → manche (`texts` : texte saisi par identifiant)
  - `stats.js` : `unoStats(state)` → tableau de `{ id, name, gamesPlayed, gamesFinished, gamesWon, rounds, roundsWon, roundPct, bestRound, avgHand }`
  - `results.js` : `targetReached(game, totals)` → identifiants ayant atteint `game.options.target`, ou `[]`
  - `store.js` : `createGame(playerIds, options = {})` ; si `type.targetScore` n'est pas `null`, la partie a `options: { target }`, sinon aucun champ `options`

- [ ] **Step 1 : Écrire `tests/uno.test.js`**

```js
const hand = (playerId, points) => ({ playerId, points });
const IDS = ['a', 'b', 'c'];

test('le gagnant marque les points des autres', () => {
  const r = scoreDeal({ winnerId: 'a', hands: [hand('b', 27), hand('c', 50)] }, IDS);
  assert.deepEqual(r.scores, { a: 77, b: 0, c: 0 });
  assert.equal(r.total, 77);
  assert.deepEqual(scoreDeal({ winnerId: 'a', hands: [hand('b', 0)] }, ['a', 'b']).scores, { a: 0, b: 0 });
});

test('manche refusée si elle est incomplète ou incohérente', () => {
  const bad = (d, re) => assert.match(validateDeal(d, IDS).join(' '), re);
  bad({ winnerId: null, hands: [] }, /Choisis qui a fini\./);
  bad({ winnerId: 'a', hands: [hand('b', 5)] }, /Indique les points de chaque joueur\./);
  bad({ winnerId: 'a', hands: [hand('b', 5), hand('b', 5)] }, /Indique les points de chaque joueur\./);
  for (const p of [-1, 2.5, NaN, 1501]) bad({ winnerId: 'a', hands: [hand('b', p), hand('c', 0)] }, /nombre entier de 0 à 1500/);
  assert.deepEqual(validateDeal({ winnerId: 'a', hands: [hand('b', 0), hand('c', 1500)] }, IDS), []);
});

test('saisie : nombre entier seulement', () => {
  assert.equal(parseWhole(' 27 '), 27);
  for (const t of ['', '2,5', '-3', 'abc']) assert.ok(Number.isNaN(parseWhole(t)));
});

test('changer de gagnant ignore ses points et redemande ceux de l\'ancien', () => {
  const texts = { b: '27', c: '50' };
  assert.deepEqual(validateDeal(dealFromForm({ winnerId: 'a', texts }, IDS), IDS), []);
  const changed = dealFromForm({ winnerId: 'b', texts }, IDS);
  assert.deepEqual(changed.hands.map((h) => h.playerId), ['a', 'c']);
  assert.equal(validateDeal(changed, IDS).length, 1);
});

function unoStore(names = ['A', 'B', 'C']) {
  const storage = memoryStorage();
  const store = createStore(uno, storage);
  return { storage, store, ids: names.map((n) => store.addPlayer(n).id) };
}

test('score visé : 500 par défaut, modifiable, vérifié', () => {
  const { store, ids } = unoStore();
  assert.deepEqual(store.createGame(ids).options, { target: 500 });
  assert.deepEqual(store.createGame(ids, { target: 200 }).options, { target: 200 });
  for (const target of [0, -5, 1.5, NaN, 'abc']) assert.throws(() => store.createGame(ids, { target }), /score visé/);
  assert.throws(() => store.createGame([ids[0]]), /Choisis 2 à 10 joueurs\./);
});

test('score visé atteint, puis plus atteint après une correction', () => {
  const { store, ids: [a, b] } = unoStore(['A', 'B']);
  const g = store.createGame([a, b], { target: 100 });
  const d = store.addDeal(g.id, { winnerId: a, hands: [hand(b, 100)] });
  const reached = () => targetReached(store.game(g.id), computeGame(uno, store.game(g.id)).totals);
  assert.deepEqual(reached(), [a]);
  store.updateDeal(g.id, d.id, { winnerId: a, hands: [hand(b, 99)] });
  assert.deepEqual(reached(), []);
  assert.deepEqual(targetReached({ playerIds: ['x'] }, { x: 900 }), [], 'jeu sans score visé');
});

test('import : score visé absent = 500, absurde = refusé', () => {
  const { store, ids } = unoStore();
  store.createGame(ids, { target: 300 });
  const file = JSON.parse(store.exportData());
  const importWith = (options) => {
    const to = createStore(uno, memoryStorage());
    to.importData(JSON.stringify({ ...file, games: [{ ...file.games[0], options }] }));
    return to.games()[0].options;
  };
  assert.deepEqual(importWith({ target: 300 }), { target: 300 });
  assert.deepEqual(importWith(undefined), { target: 500 });
  assert.throws(() => importWith({ target: -1 }), /Sauvegarde refusée/);
});

test('import : une sauvegarde de Tarot est refusée dans l\'Uno, sans rien modifier', () => {
  const { store, storage } = unoStore();
  const before = storage.getItem('compteur-uno');
  const tarotFile = createStore(tarot, memoryStorage()).exportData();
  assert.throws(() => store.importData(tarotFile), /c'est une sauvegarde de Tarot/);
  assert.equal(storage.getItem('compteur-uno'), before);
});

test('deux jeux sur le même téléphone ne se touchent pas', () => {
  const storage = memoryStorage();
  const t = createStore(tarot, storage);
  t.addPlayer('Alice');
  const before = storage.getItem('compteur-tarot');
  const u = createStore(uno, storage);
  u.createGame(['Alice', 'Bob'].map((n) => u.addPlayer(n).id));
  assert.equal(storage.getItem('compteur-tarot'), before);
  assert.equal(t.sync(), false);
  assert.equal(t.players().length, 1);
});

test('statistiques d\'Uno', () => {
  const { store, ids: [a, b, c] } = unoStore();
  const g = store.createGame([a, b, c]);
  store.addDeal(g.id, { winnerId: a, hands: [hand(b, 27), hand(c, 50)] });
  store.addDeal(g.id, { winnerId: b, hands: [hand(a, 10), hand(c, 5)] });
  store.finishGame(g.id);
  const st = Object.fromEntries(unoStats(store.getState()).map((s) => [s.name, s]));
  assert.deepEqual(st.A, { id: a, name: 'A', gamesPlayed: 1, gamesFinished: 1, gamesWon: 1, rounds: 2, roundsWon: 1, roundPct: 50, bestRound: 77, avgHand: 10 });
  assert.equal(st.B.gamesWon, 0);
  assert.equal(st.C.bestRound, null);
  assert.equal(st.C.avgHand, 27.5);
});
```

- [ ] **Step 2 : Lancer** `npm test`. Attendu : échec, modules introuvables.
- [ ] **Step 3 : Écrire le calcul et les stats.** `avgHand` est la moyenne sur les manches que le joueur n'a pas gagnées (`null` s'il n'y en a pas), `bestRound` le plus grand gain sur une manche gagnée. Partie gagnée = premier (ex æquo compris) d'une partie terminée ayant au moins une manche, comme au Tarot. Tri : parties gagnées, puis manches gagnées, puis nom.
- [ ] **Step 4 : Écrire `uno/index.js`** : `id: 'uno'`, `name: 'Uno'`, `storageKey: 'compteur-uno'`, `dealWord: 'manche'`, `players: { min: 2, max: 10, error: 'Choisis 2 à 10 joueurs.', hint: 'Touche les joueurs de la partie (2 à 10).' }`, `targetScore: 500`, `signedScores: false`, `highlightHint: 'Case verte = gagnant de la manche.'`. `describeDeal` : titre = nom du gagnant, détail = « 77 points », mise en valeur = gagnant.
- [ ] **Step 5 : Compléter `store.js` et `results.js`.** Message : « Le score visé doit être un nombre entier supérieur à zéro. » À l'import, un fichier sans champ `app` est traité comme du Tarot (règle actuelle). Un fichier d'un autre jeu de `GAMES` donne « Sauvegarde refusée : c'est une sauvegarde de Tarot. Ouvre ce jeu pour l'importer. » ; un `app` inconnu donne « Sauvegarde refusée : ce fichier ne vient pas de ce compteur. »
- [ ] **Step 6 : Lancer** les vérifications. Attendu : `pass 60`, `check : OK`.
- [ ] **Step 7 : Commit** `feat: calcul, données et statistiques de l'Uno`

---

### Task 6 : Uno, écrans

**Files:**
- Create: `js/games/uno/deal.js`, `js/games/uno/statsview.js`, `js/games/uno/rules.js`
- Modify: `js/games/uno/index.js`, `js/games.js`, `js/views/newgame.js`, `js/views/game.js`, `js/views/chart.js`, `css/app.css`, `sw.js`
- Test: `tests/chart.test.js`, `tests/uno.test.js`, `tests/views.test.js`

**Interfaces:**
- Consumes: `dealform.js`, `dealFromForm`, `unoStats`, `targetReached`, `stat`, `orDash`, `scoreText`
- Produces: `GAMES = [tarot, uno]` ; `chart.js` : `seriesStyle(k)` → `{ color: 'var(--pN)', dashed: boolean }` ; `game.js` : `targetMessage(names, target)`

- [ ] **Step 1 : Écrire les tests**

```js
// chart.test.js
test('au-delà de 5 joueurs, les couleurs reviennent en pointillé', () => {
  assert.deepEqual(seriesStyle(0), { color: 'var(--p0)', dashed: false });
  assert.deepEqual(seriesStyle(4), { color: 'var(--p4)', dashed: false });
  assert.deepEqual(seriesStyle(5), { color: 'var(--p0)', dashed: true });
  assert.deepEqual(seriesStyle(9), { color: 'var(--p4)', dashed: true });
});
// uno.test.js
test('import : une sauvegarde d\'Uno est refusée dans le Tarot', () => {
  const { store } = unoStore();
  assert.throws(() => createStore(tarot, memoryStorage()).importData(store.exportData()), /c'est une sauvegarde de Uno/);
});
test('chaque jeu de la liste est complet', () => {
  assert.equal(new Set(GAMES.map((g) => g.storageKey)).size, GAMES.length);
  for (const g of GAMES) {
    for (const k of ['cleanDeal', 'validateDeal', 'scoreDeal', 'mapDeal', 'describeDeal', 'dealView', 'statsView', 'rulesView']) {
      assert.equal(typeof g[k], 'function', `${g.id}.${k}`);
    }
  }
});
// views.test.js
test('annonce du score visé atteint', () => {
  assert.equal(targetMessage(['Alice'], 500), 'Alice a atteint 500 points.');
  assert.equal(targetMessage(['Alice', 'Bob'], 500), 'Alice et Bob ont atteint 500 points.');
});
```

- [ ] **Step 2 : Lancer** `npm test`. Attendu : échec sur ces quatre tests.
- [ ] **Step 3 : Saisie d'une manche (`deal.js`).** « Qui a fini ? » (choix d'un joueur), puis pour chaque autre joueur : nom, champ numérique (`inputmode="numeric"`), boutons « +20 » et « +50 » qui ajoutent au nombre saisi (vide = 0). Aide : « +20 : +2, Inversion, Passe. +50 : Joker, +4. Les autres cartes valent leur chiffre. » Aperçu : « Indique encore … », ou « Alice marque 77 points. » « Valider la manche » reste inactif tant que `validateDeal` signale un problème. Taper dans un champ ne redessine pas la page, pour garder le curseur. Correction et suppression passent par `dealform.js`.
- [ ] **Step 4 : Stats et règles.** Stats : une carte dépliable par joueur, avec Parties jouées, Parties gagnées (gagnées / terminées), Manches gagnées (nombre et %), Plus grosse manche, Points laissés en main (moyenne). Règles : résumé écrit pour l'app (but, valeur des cartes : chiffre, 20, 50 ; le gagnant marque la main des autres ; premier à 500 ; crier « Uno » à une carte) et le lien `https://service.mattel.com/instruction_sheets/GVP48-FR.pdf` (notice Mattel en français, vérifiée le 2026-12-24).
- [ ] **Step 5 : Nouvelle partie.** Si `type.targetScore` existe, un champ « Score visé » prérempli ; sa valeur survit au choix d'un joueur, et une valeur refusée affiche l'erreur du magasin.
- [ ] **Step 6 : Écran de partie.** Sous le titre, ajouter « premier à 500 » s'il y a un score visé. Partie non terminée et `targetReached` non vide : encadré avec `targetMessage` et un bouton « Terminer la partie », qui remplace celui du bas. « + Nouvelle manche » reste disponible.
- [ ] **Step 7 : Plus de 5 joueurs.** Courbe et légende utilisent `seriesStyle` (trait `stroke-dasharray: 6 4`, pastille pointillée). Tableau : première colonne fixe au défilement de côté (`position: sticky; left: 0`, fond `var(--bg)`).
- [ ] **Step 8 : Ajouter `uno` à `GAMES`** et les fichiers à `ASSETS`. Lancer les vérifications. Attendu : `pass 64`, `check : OK`.
- [ ] **Step 9 : Essai dans le navigateur**, à 375×812, en clair et en sombre :
  - partie à 2 joueurs avec un score visé de 100 : l'atteindre, corriger la manche pour repasser dessous (l'annonce disparaît), l'atteindre de nouveau, terminer, classement final ;
  - partie à 10 joueurs : saisie, tableau qui défile, courbe et légende lisibles ;
  - les noms des joueurs du Tarot n'apparaissent pas dans l'Uno ;
  - console sans erreur.
- [ ] **Step 10 : Commit** `feat: Uno jouable, de la saisie au classement`

---

### Task 7 : Contrôle final, documents et publication

**Files:**
- Modify: `README.md`, `CLAUDE.md` (section « About this project »), `memory/{INDEX,decisions,lessons,backlog}.md`, `package.json` (description)

- [ ] **Step 1 : Mise à jour depuis la version publiée.** Dans un dossier temporaire, récupérer la version en ligne (`git worktree add <dossier> origin/main`) et la servir sur le port 8082. Y charger `raw` de `tests/fixtures/tarot-v1.json` sous la clé `compteur-tarot`, recharger. Arrêter ce serveur, servir la nouvelle version sur ce même port 8082, recharger deux fois. Attendu : 3 parties, mêmes totaux, contenu de `compteur-tarot` identique, un seul cache nommé `compteur-v2`. Retirer ensuite le dossier avec `git worktree remove`.
- [ ] **Step 2 : Hors ligne.** Arrêter le serveur et recharger : choix du jeu, Tarot et Uno s'ouvrent.
- [ ] **Step 3 : Documents.** README : nom, liste des jeux, une sauvegarde par jeu, arborescence, marche à suivre pour ajouter un jeu (dossier `js/games/<id>/`, `GAMES`, `ASSETS`, tests). Mémoire : décisions du lot, piège du cache partagé sur `maupfau.github.io`, lots 2 à 4 dans `backlog.md` avec les questions ouvertes (Coinche : barème FFB sans annonces ; Skull King : cartes avancées).
- [ ] **Step 4 : Vérifications**, puis commit `docs: README et mémoire du compteur multi-jeux`.
- [ ] **Step 5 : Demander l'accord du propriétaire** pour publier, en lui conseillant d'exporter d'abord une sauvegarde du Tarot depuis son téléphone. **Ne pas continuer sans un oui.**
- [ ] **Step 6 : Publier** : `git switch master`, `git merge --ff-only multi-jeux`, `git push origin master:main`. Suivre avec `gh api repos/MauPfau/compteur-tarot/pages/builds/latest` jusqu'à `built`, puis vérifier que l'adresse affiche la page de choix.
- [ ] **Step 7 : À vérifier par le propriétaire sur son téléphone** : parties de Tarot présentes, app en mode avion, nouveau nom (il peut mettre du temps à apparaître).
