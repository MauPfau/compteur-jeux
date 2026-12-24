# Lot 3 : Coinche, plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** la Coinche est jouable à deux équipes, de la création de la partie au classement final, avec le barème de la Fédération Française de Belote, annonces comprises.

**Architecture:** la base commune apprend une seule chose facultative : un jeu peut compter les points par équipe. Les colonnes du tableau, la courbe et le classement suivent alors les équipes, et non les joueurs. La Coinche est ensuite un nouveau type de jeu dans `js/games/coinche/`. Le Tarot, l'Uno et le Skull King ne changent pas.

**Tech Stack:** HTML, CSS, JavaScript (modules ES), tests avec `node --test`. Aucune dépendance.

**Spec:** `docs/plans/2026-12-24-multi-jeux-design.md`, section 6 « Coinche »

risk: normal

## Global Constraints

- Aucune dépendance, aucune étape de construction. Textes, documents et commits en français. Pas d'`innerHTML`.
- `js/games/tarot/`, `js/games/uno/` et `js/games/skullking/` ne sont pas modifiés, et leurs tests passent sans changement.
- Aucun écran commun ne cite un jeu ni ne teste son identifiant.
- Clé de stockage : `compteur-coinche`. Les scores ne sont jamais stockés, ils sont recalculés.
- Les règles qui protègent les données sont dans `js/store.js`, pas seulement dans les écrans.
- Tout nouveau fichier de `js/` entre dans `ASSETS` de `sw.js` dans la même tâche.
- Hors périmètre : comparaison des annonces des deux équipes (faite à la table), renonce, sans atout, tout atout, générale, couleur d'atout, indicateur du donneur. Rien pour Harmonies.
- Vérification à la fin de chaque tâche : `bash .claude/verify.sh` (attendu : `fail 0`, `check : OK`). Départ : 85 tests.
- Branche : `coinche`. **Ne rien pousser sans l'accord du propriétaire.**

## Review Focus

1. Corriger le preneur d'une donne déjà enregistrée : la belote et les annonces restent à l'équipe qui les avait (tâche 2).
2. Les deux équipes dépassent le score visé à la même donne : la plus haute gagne ; à égalité, une donne de plus (tâche 2).
3. Saisir les points de la défense au lieu de ceux des preneurs : même résultat (tâche 4).
4. Importer une sauvegarde dans un téléphone où les joueurs existent déjà sous le même nom : équipes et preneurs restent justes (tâche 2).
5. Noms longs : les deux équipes restent lisibles dans le tableau, la courbe et l'accueil sur un écran de 375 px (tâches 1 et 4).

## Décisions

- (propriétaire) Annonces comptées.
- (propriétaire) Équipes 1 et 3 contre 2 et 4, barème et contrôles de la spécification.
- (Claude) Une équipe s'appelle par ses joueurs : « Anne et Chloé ».
- (Claude) Fin de partie selon la FFB (10.4) : si les deux équipes dépassent le score visé, la plus haute gagne ; à égalité, l'app demande une donne de plus. L'app ne termine jamais seule, donc on peut continuer si le score n'est atteint que grâce à une belote ; la page Règles le rappelle.
- (Claude) La donne garde les points des **preneurs**. La saisie accepte ceux de la défense et les convertit (162 − points).
- (Claude) La belote et les annonces sont gardées par équipe, pas par camp preneur ou défense : corriger le preneur ne les déplace pas.
- (Claude) L'app garde le total des annonces d'une équipe, pas leur détail : les boutons l'additionnent. Une seule équipe en a, comme le veut le règlement.
- (Claude) Contrats de 80 à 240, ou capot : les annonces permettent de demander plus de 180.
- (Claude) Stats : prises et contrats coinchés comptent pour le preneur seul ; capots réalisés et meilleure donne comptent pour les deux joueurs de l'équipe.
- (Claude) Si les quatre joueurs passent, il n'y a rien à enregistrer.

## Ajout facultatif au type de jeu

```js
 * @property {(playerIds: string[]) => {id: string, playerIds: string[]}[]} [sides]
 *   équipes, dans l'ordre du tableau ; `scoreDeal` rend alors un score par équipe (par défaut : un camp par joueur)
```

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/results.js` | + `sidesOf`, `sideNamer` ; totaux, classement et fin par camp |
| `js/games.js` | description de `sides`, puis ajout de la Coinche à la liste |
| `js/views/{game,home,newgame}.js`, `css/app.css` | affichage des équipes |
| `js/games/coinche/{index,scoring,stats,deal,statsview,rules}.js` (créés) | Coinche |
| `tests/coinche.test.js` (créé), `tests/results.test.js` | tests |

---

### Task 1 : Base commune, compter par équipe

**Files:**
- Modify: `js/games.js` (typedef), `js/results.js`, `js/views/game.js`, `js/views/home.js`, `js/views/newgame.js`, `css/app.css`
- Test: `tests/results.test.js`

**Interfaces:**
- Consumes: `computeGame(type, game)`, `gameEnding(type, game, totals, name)`, `nameList`, `targetMessage`
- Produces:
  - `sidesOf(type, playerIds)` → `{ id, playerIds }[]` ; sans `type.sides`, un camp par joueur dont l'`id` est celui du joueur
  - `sideNamer(type, playerIds, playerName)` → `(sideId) => string` (« Anne et Chloé », ou le nom du joueur)
  - `computeGame` : `totals`, `cumulative` et `ranking` ont les identifiants des camps
  - `gameEnding` garde sa signature (`name` = nom d'un joueur) et passe à `type.ending` un `name` qui nomme les **camps**

- [x] **Step 1 : Écrire les tests** (compléter l'import : `sidesOf`, `sideNamer`)

```js
const teams = {
  ...fake, sides: ([a, b, c, d]) => [{ id: 't1', playerIds: [a, c] }, { id: 't2', playerIds: [b, d] }],
  scoreDeal: (d) => ({ scores: { t1: d.t1, t2: d.t2 } }),
};
const FOUR = ['a', 'b', 'c', 'd'];
test('jeu par équipes : totaux, évolution et classement par équipe', () => {
  const r = computeGame(teams, { playerIds: FOUR, deals: [{ t1: 10, t2: 50 }, { t1: 20, t2: 0 }] });
  assert.deepEqual(r.totals, { t1: 30, t2: 50 });
  assert.deepEqual(r.cumulative, [{ t1: 0, t2: 0 }, { t1: 10, t2: 50 }, { t1: 30, t2: 50 }]);
  assert.deepEqual(r.ranking.map((x) => [x.id, x.rank]), [['t2', 1], ['t1', 2]]);
});
test('nom des camps : l\'équipe, ou le joueur sans équipes', () => {
  const name = (id) => id.toUpperCase();
  assert.equal(sideNamer(teams, FOUR, name)('t2'), 'B et D');
  assert.equal(sideNamer(fake, FOUR, name)('b'), 'B');
  assert.deepEqual(sidesOf(fake, ['a', 'b']), [{ id: 'a', playerIds: ['a'] }, { id: 'b', playerIds: ['b'] }]);
});
test('fin de partie : le jeu reçoit le nom des équipes', () => {
  const type = { ...teams, ending: (game, totals, name) => ({ message: name('t1'), canAdd: true }) };
  assert.equal(gameEnding(type, { playerIds: FOUR, deals: [{ t1: 1, t2: 0 }] }, { t1: 1, t2: 0 }, (id) => id).message, 'a et c');
});
```

- [x] **Step 2 : Lancer** `npm test`. Attendu : échec, `sidesOf` et `sideNamer` introuvables.
- [x] **Step 3 : Écrire `results.js`**, puis brancher les écrans :
  - `game.js` : colonnes, totaux, podium et courbe suivent `sidesOf` ; « 4 joueurs » vient toujours de `playerIds` ; `describeDeal` reçoit toujours le nom des joueurs, et son `highlight` est un identifiant de camp. Avec des équipes, l'en-tête de colonne met un joueur par ligne, coupé par « … » s'il est trop long.
  - `home.js` : partie en cours, « 1er : … » et résumé de l'historique nomment les camps.
  - `newgame.js` : si le jeu a des équipes et que le compte de joueurs est bon, afficher sous les joueurs « Équipes : Anne et Chloé contre Benoît et David ».
- [x] **Step 4 : Lancer** les vérifications. Attendu : `pass 88`, `check : OK`. Comparer tous les écrans de Tarot, Uno et Skull King avec la version en ligne : HTML identique.
- [x] **Step 5 : Commit** `feat: compter par équipe`

---

### Task 2 : Coinche, calcul et données

**Files:**
- Create: `js/games/coinche/scoring.js`, `js/games/coinche/index.js` (sans vues), `tests/coinche.test.js`
- Modify: `sw.js`

**Interfaces:**
- Consumes: `type.sides`, `type.ending` (tâche 1)
- Produces:
  - Donne : `{ takerId, contract: 80 | 90 | … | 240 | 'capot', level: 1 | 2 | 4, points: 0..162 | null, capot: boolean, belote: 't1' | 't2' | null, announces: { side: 't1' | 't2', points: number } | null }` ; `points` = points des preneurs ; `null` si `capot` est vrai ou si `contract` vaut `'capot'`
  - `scoring.js` : `CONTRACTS`, `LEVELS` (1 « Normal », 2 « Coinché », 4 « Surcoinché »), `TOTAL = 162`, `ANNOUNCES` = `[{ points, label }]` (20 « Tierce », 50 « Cinquante », 100 « Cent ou carré », 150 « Carré de 9 », 200 « Carré de Valets »), `MAX_ANNOUNCES = 550`, `sides(playerIds)`, `cleanDeal`, `validateDeal`, `scoreDeal(deal, playerIds)` → `{ scores: { t1, t2 }, made: boolean, takers: 't1' | 't2' }`, `mapDeal`, `ending`

- [x] **Step 1 : Écrire `tests/coinche.test.js`** (imports : `createStore` et `memoryStorage` de `store.js`, `computeGame` et `gameEnding` de `results.js`, `coinche` de son `index.js`, le reste de `scoring.js`)

```js
const IDS = ['a', 'b', 'c', 'd'];
const deal = (contract, points, more = {}) => ({ takerId: 'a', contract, level: 1, points, capot: false, belote: null, announces: null, ...more });
const CAPOT = { capot: true };
const ann = (side, points) => ({ announces: { side, points } });
const score = (...args) => { const { scores } = scoreDeal(deal(...args), IDS); return [scores.t1, scores.t2]; };

test('exemples de la spécification (règlement FFB) : preneurs, défense', () => {
  assert.deepEqual(score(100, 110), [210, 50]);
  assert.deepEqual(score(80, 85), [170, 80]);
  assert.deepEqual(score(80, 120, { belote: 't2' }), [200, 60]);
  assert.deepEqual(score(90, 89), [0, 250]);
  assert.deepEqual(score(80, 81), [0, 240], 'égalité = chute');
  assert.deepEqual(score(80, 82, { belote: 't2' }), [0, 260]);
  assert.deepEqual(score(100, 110, { level: 2, belote: 't1' }), [560, 0]);
  assert.deepEqual(score(100, 70, { level: 2, belote: 't1' }), [20, 520]);
  assert.deepEqual(score('capot', null, { ...CAPOT, belote: 't1' }), [520, 0]);
  assert.deepEqual(score(120, null, CAPOT), [370, 0]);
  assert.deepEqual(score('capot', null), [0, 410]);
});

test('surcoinche, capot coinché, belote qui fait passer le contrat', () => {
  assert.deepEqual(score(100, 110, { level: 4 }), [1040, 0]);
  assert.deepEqual(score(100, 110, { level: 2, belote: 't2' }), [520, 20]);
  assert.deepEqual(score(100, null, { ...CAPOT, level: 2 }), [700, 0]);
  assert.deepEqual(score('capot', null, { ...CAPOT, level: 2 }), [1000, 0]);
  assert.deepEqual(score('capot', null, { level: 4, belote: 't2' }), [0, 1720]);
  assert.deepEqual(score(100, 80, { belote: 't1' }), [200, 80]);
});

test('annonces : elles comptent pour le contrat et vont à l\'équipe qui marque', () => {
  assert.deepEqual(score(100, 80, ann('t1', 20)), [200, 80]);
  assert.deepEqual(score(100, 110, ann('t2', 20)), [210, 70]);
  assert.deepEqual(score(100, 110, ann('t2', 100)), [0, 360], '152 contre 110');
  assert.deepEqual(score(120, 60, ann('t1', 50)), [0, 330]);
  assert.deepEqual(score(100, 110, { level: 2, ...ann('t2', 20) }), [560, 0]);
  assert.deepEqual(score(100, 70, { level: 2, ...ann('t1', 20) }), [0, 560]);
  assert.deepEqual(score(120, null, { ...CAPOT, ...ann('t2', 50) }), [420, 0]);
  assert.deepEqual(score('capot', null, ann('t1', 100)), [0, 510]);
  assert.deepEqual(score(200, 110, ann('t1', 100)), [410, 50]);
});

test('le preneur désigne l\'équipe ; la belote ne suit pas une correction du preneur', () => {
  const d = deal(100, 110, { belote: 't2' });
  assert.deepEqual(scoreDeal({ ...d, takerId: 'c' }, IDS).scores, { t1: 210, t2: 70 });
  assert.deepEqual(scoreDeal({ ...d, takerId: 'b' }, IDS).scores, { t1: 50, t2: 230 });
});

test('donne refusée', () => {
  const bad = (d, re) => assert.match(validateDeal(d, IDS).join(' '), re);
  bad(deal(100, 110, { takerId: 'z' }), /Choisis le preneur\./);
  bad(deal(null, 110), /Choisis le contrat\./);
  bad(deal(85, 110), /Choisis le contrat\./);
  bad(deal(250, 110), /Choisis le contrat\./);
  bad(deal(100, 110, { level: 3 }), /coinché/);
  bad(deal(100, null), /Indique les points/);
  bad(deal(100, 163), /de 0 à 162/);
  bad(deal(100, 80.5), /de 0 à 162/);
  bad(deal(100, 110, { belote: 'a' }), /Belote/);
  for (const points of [0, 10, 30, 25, 560]) bad(deal(100, 110, ann('t1', points)), /annonces/);
  bad(deal(100, 110, ann('a', 20)), /annonces/);
  assert.deepEqual(cleanDeal(deal(100, 110, CAPOT)).points, null);
});

function play(rows, target = 1000) {
  const store = createStore(coinche, memoryStorage());
  const ids = ['Anne', 'Benoît', 'Chloé', 'David'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, { target });
  for (const [seat, ...args] of rows) store.addDeal(g.id, { ...deal(...args), takerId: ids[seat] });
  const { totals } = computeGame(coinche, store.game(g.id));
  return { store, g, ids, totals, end: gameEnding(coinche, store.game(g.id), totals, store.playerName) };
}

test('fin de partie : une équipe, les deux, égalité', () => {
  assert.equal(play([[0, 100, 110]], 500).end, null);
  assert.deepEqual(play([[0, 100, 110]], 200).end, { message: 'Anne et Chloé gagnent avec 210 points, contre 50.', canAdd: true });
  const both = play([[0, 100, 110], [1, 100, 110]], 250);
  assert.deepEqual(both.totals, { t1: 260, t2: 260 });
  assert.deepEqual(both.end, { message: 'Égalité à 260 points. Jouez une donne de plus pour vous départager.', canAdd: true });
  assert.match(play([[0, 100, 110], [1, 110, 110]], 250).end.message, /^Benoît et David gagnent avec 270 points, contre 260\.$/);
});

test('exactement 4 joueurs', () => {
  const store = createStore(coinche, memoryStorage());
  const ids = ['A', 'B', 'C'].map((n) => store.addPlayer(n).id);
  assert.throws(() => store.createGame(ids), /Choisis 4 joueurs\./);
});

test('sauvegarde et réimport avec des joueurs déjà connus', () => {
  const { store, totals } = play([[0, 100, 110, { belote: 't2' }], [3, 'capot', null, CAPOT]]);
  const to = createStore(coinche, memoryStorage());
  to.addPlayer('David');
  to.addPlayer('Anne');
  to.importData(store.exportData());
  assert.equal(to.players().length, 4);
  assert.deepEqual(computeGame(coinche, to.games()[0]).totals, totals);
  assert.equal(to.playerName(to.games()[0].deals[1].takerId), 'David');
});
```

- [x] **Step 2 : Lancer** `npm test`. Attendu : échec, modules introuvables.
- [x] **Step 3 : Écrire `scoring.js`** avec le barème de la spécification. Un total d'annonces est un multiple de 10, de 20 à 550, sauf 30. Un contrat est jugé sur les points exacts ; l'arrondi à la dizaine (85 → 90) vient après.
- [x] **Step 4 : Écrire `index.js`** : `id: 'coinche'`, `name: 'Coinche'`, `storageKey: 'compteur-coinche'`, `dealWord: 'donne'`, `players: { min: 4, max: 4, error: 'Choisis 4 joueurs.', hint: 'Touche les 4 joueurs dans l\'ordre autour de la table : le 1er joue avec le 3e, le 2e avec le 4e.' }`, `targetScore: 1000`, `signedScores: false`, `highlightHint: 'Case verte = équipe qui a pris.'`. `describeDeal` : titre « Anne, 100 » ou « Anne, capot », détail « réussi » ou « chuté », suivi de « coinché » ou « surcoinché » s'il y a lieu, équipe du preneur en valeur.
- [x] **Step 5 : Lancer** les vérifications. Attendu : `pass 96`, `check : OK`.
- [x] **Step 6 : Commit** `feat: calcul et données de la Coinche`

---

### Task 3 : Coinche, statistiques

**Files:**
- Create: `js/games/coinche/stats.js`
- Modify: `sw.js`, `tests/coinche.test.js`

**Interfaces:**
- Produces: `coincheStats(state)` → tableau de `{ id, name, gamesPlayed, gamesFinished, gamesWon, taken, takenMade, takenPct, doubledMade, doubledLost, capots, bestDeal }`

- [x] **Step 1 : Écrire le test**

```js
test('statistiques : prises au preneur, victoire et capots à l\'équipe', () => {
  const { store, g } = play([[0, 100, 110], [0, 100, 70, { level: 2 }], [1, 120, null, CAPOT]]);
  store.finishGame(g.id);
  const st = Object.fromEntries(coincheStats(store.getState()).map((s) => [s.name, s]));
  const { id, ...anne } = st.Anne;
  assert.deepEqual(anne, {
    name: 'Anne', gamesPlayed: 1, gamesFinished: 1, gamesWon: 0,
    taken: 2, takenMade: 1, takenPct: 50, doubledMade: 0, doubledLost: 1, capots: 0, bestDeal: 210,
  });
  assert.deepEqual([st.David.gamesWon, st.David.taken, st.David.takenPct, st.David.capots, st.David.bestDeal], [1, 0, null, 1, 520]);
});
```

- [x] **Step 2 : Lancer** `npm test`. Attendu : échec, module introuvable.
- [x] **Step 3 : Écrire `stats.js`.** Une partie gagnée = équipe 1re (ex æquo compris) d'une partie terminée. Tri : parties gagnées, puis pourcentage de prises réussies, puis nom.
- [x] **Step 4 : Lancer** les vérifications. Attendu : `pass 97`, `check : OK`.
- [x] **Step 5 : Commit** `feat: statistiques de la Coinche`

---

### Task 4 : Coinche, écrans

**Files:**
- Create: `js/games/coinche/deal.js`, `js/games/coinche/statsview.js`, `js/games/coinche/rules.js`
- Modify: `js/games/coinche/index.js`, `js/games.js` (`GAMES = [tarot, uno, skullking, coinche]`), `css/app.css`, `sw.js`, `index.html` et `manifest.webmanifest` (description : « … : Tarot, Uno, Skull King, Coinche. »)
- Test: le test « chaque jeu de la liste est complet » couvre le nouveau jeu

**Interfaces:**
- Consumes: `openDeal`, `saveDeal`, `removeDeal`, `field`, `seg`, `parseWhole`, `sideNamer`, `coincheStats`

- [x] **Step 1 : Ajouter `coinche` à `GAMES` et lancer** `npm test`. Attendu : échec de « chaque jeu de la liste est complet » sur `coinche.dealView`.
- [x] **Step 2 : Saisie d'une donne.** « Normal » et « Aucune » sont choisis au départ ; le reste est vide. Boutons de contrat sur 6 colonnes (3 lignes).

```
Nouvelle donne (n° 3)
Qui prend ?      [Anne] [Benoît] [Chloé] [David]
Contrat          [80] [90] [100] [110] … [240] [Capot]
                 [Normal] [Coinché] [Surcoinché]
Points de        [Anne et Chloé] [Benoît et David]
                 [ 110 ]   l'autre équipe : 52
                 [ ] Capot : les preneurs ont fait les 8 plis
Belote           [Aucune] [Anne et Chloé] [Benoît et David]
Annonces         [Aucune] [Anne et Chloé] [Benoît et David]
                 [Tierce +20] [Cinquante +50] [Cent ou carré +100]
                 [Carré de 9 +150] [Carré de Valets +200]
                 Total : 20   [Effacer]
Contrat réussi : 130 pour 100
Anne et Chloé 230 · Benoît et David 50
[ Valider la donne ]
```

  - « Points de » est réglé au départ sur l'équipe qui prend. Changer d'équipe garde le nombre saisi et le rapporte à l'autre équipe.
  - Contrat « Capot » : les points et la case sont remplacés par « Réussi » / « Chuté ».
  - Case « Capot » cochée : le champ de points disparaît.
  - Annonces : les boutons apparaissent quand une équipe est choisie, avec le rappel « Seule l'équipe qui a la plus forte annonce les compte toutes. » Changer d'équipe garde le total.
  - Tant qu'il manque quelque chose, l'aperçu dit quoi et le bouton reste inactif.
- [x] **Step 3 : Stats et règles.** Stats : Parties jouées, Parties gagnées / terminées, Prises réussies (nombre et %), Coinchés réussis / chutés, Capots réalisés, Meilleure donne. Règles : résumé écrit pour l'app (enchères, valeur des cartes, belote, annonces et façon de les départager, dix de der, capot, calcul, fin de partie dont le cas de la belote seule), avec ce que l'app ne compte pas, et le lien vers le règlement FFB donné dans les sources de la spécification.
- [x] **Step 4 : Lancer** les vérifications. Attendu : `pass 97`, `check : OK`.
- [x] **Step 5 : Essai dans Edge sans fenêtre**, à 375×812, en clair et en sombre :
  - partie complète jusqu'au score visé, égalité puis donne de départage, classement final par équipe ;
  - points saisis pour les preneurs puis pour la défense : même score ;
  - annonces : tierce puis cent ajoutés, effacés, équipe changée ; annonce de la défense qui fait chuter le contrat ;
  - capot demandé réussi et chuté, capot non demandé ;
  - correction du preneur d'une ancienne donne, belote inchangée ;
  - noms de 30 caractères : tableau, courbe et accueil sans débordement ;
  - tous les écrans de Tarot, Uno et Skull King identiques à la version en ligne ; console sans erreur.
- [x] **Step 6 : Commit** `feat: Coinche jouable, à deux équipes`

---

### Task 5 : Contrôle final, documents et publication

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `package.json` (description), `memory/{INDEX,decisions,lessons,backlog}.md`

- [x] **Step 1 : Mise à jour depuis la version publiée** dans Edge sans fenêtre, avec un serveur qui envoie `Cache-Control: max-age=600` : données des trois autres jeux intactes, aucun ancien fichier dans le cache, les quatre jeux s'ouvrent hors ligne.
- [x] **Step 2 : Documents** : README (tableau des jeux, section Coinche, source des règles), mémoire, lot 3 retiré de `backlog.md`.
- [x] **Step 3 : Vérifications**, puis commit `docs: README et mémoire de la Coinche`.
- [ ] **Step 4 : Relecture finale** de la branche par un relecteur neuf, puis une passe de correction.
- [ ] **Step 5 : Demander l'accord du propriétaire** pour publier. **Ne pas continuer sans un oui.**
- [ ] **Step 6 : Publier** : `git switch master`, `git merge --ff-only coinche`, `git push origin master:main`, suivre jusqu'à `built`, puis comparer les fichiers en ligne avec ceux du projet.
