# Zombicide, app companion : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** garder la progression des survivants d'une session à l'autre, grâce à un bilan rempli à la fin de chaque mission.

**Architecture:** une campagne est une « partie » du magasin commun, et chaque bilan, correction ou arrivée est une « donne ». Les fiches sont recalculées depuis ces entrées, donc annuler = retirer la dernière. Un bilan commencé est une donne en attente (`isPending`, comme au Skull King). La base commune reçoit quelques ajouts facultatifs ; le reste est dans `js/games/zombicide/`.

**Tech Stack:** HTML, CSS, JavaScript (modules ES), tests avec `node --test`. Aucune dépendance.

**Spec:** `docs/plans/2026-12-26-zombicide-design.md`

risk: normal

## Global Constraints

- Aucune dépendance, aucune étape de construction. Textes, documents et commits en français. Pas d'`innerHTML`.
- Les dossiers des huit jeux existants ne sont pas modifiés, et leurs tests passent sans changement.
- Aucun écran commun ne cite un jeu ni ne teste son identifiant. Tout ajout au type de jeu est facultatif et décrit dans le typedef de `js/games.js`.
- `id: 'zombicide'`, clé `compteur-zombicide`, `dealWord: 'mission'`, `gameWord: 'campagne'`, `removable: 'last'`, `editable: 'last'`, 1 à 6 joueurs, 1 à 6 survivants vivants.
- Les fiches ne sont jamais stockées. Ouvrir une page n'écrit rien dans le stockage.
- L'app signale (palier, fin de campagne) mais ne décide jamais seule.
- Couleurs par variables seulement ; contraste ≥ 4,5 ; zones à toucher ≥ 44 px ; aucun logo d'éditeur ; règles résumées avec nos mots.
- Tout nouveau fichier de `js/` entre dans `ASSETS` de `sw.js` dans la même tâche.
- Fin de chaque tâche : `bash .claude/verify.sh` (attendu : `fail 0`, `check : OK`), puis un commit.
- Branche : `zombicide`. **Ne rien pousser sans l'accord du propriétaire.**
- Essais dans le navigateur : faire `location.reload()` après une modification du code ; copier les clés `compteur-*` de localStorage avant, et les remettre après.

## Review Focus

1. Fermer l'app au milieu d'un bilan : on reprend au premier survivant non rempli, et les fiches n'ont pas bougé (tâches 2 et 4).
2. Taper une carte puis toucher « Suivant » sans toucher « Ajouter » : la carte est gardée, pas perdue (tâche 4).
3. Annuler une mission où un survivant est mort : il revient avec son matériel, et son remplaçant disparaît (tâche 2).
4. Récompense oubliée, ou deux paliers franchis d'un coup : tout ce qui est dû reste proposé au bilan suivant (tâche 2).
5. Survivant qui n'a pas joué : il garde son matériel et ne bloque pas le bilan (tâche 2).

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/games.js`, `js/store.js`, `js/views/{home,newgame,choice,settings}.js` | ajouts facultatifs au type de jeu |
| `js/games/zombicide/data.js` | survivants, missions, paliers, compétences : le seul fichier à corriger d'après la vraie feuille |
| `js/games/zombicide/state.js` | réglages, entrées, fiches recalculées, textes (sans affichage) |
| `js/games/zombicide/report.js` | logique du bilan : brouillon, étape suivante, résumé (sans affichage) |
| `js/games/zombicide/deal.js` | écran du bilan |
| `js/games/zombicide/campaign.js` | écran de campagne, en cours et terminée |
| `js/games/zombicide/member.js` | fiche d'un survivant et sa correction |
| `js/games/zombicide/{options,stats,statsview,rules,index}.js` | création, statistiques, règles, type de jeu |
| `css/app.css`, `sw.js` | couleur et mise en page, cache |
| `tests/zombicide.test.js`, `tests/{store,views,design,sw}.test.js` | tests |

---

### Task 1 : Ajouts facultatifs à la base commune

**Files:** Modify `js/games.js` (typedef), `js/store.js`, `js/views/{home,newgame,choice,settings}.js`. Test : `tests/store.test.js`, `tests/views.test.js`, `tests/design.test.js`.

**Interfaces — Produces:**
- `type.gameWord?: string` : mot féminin, « partie » par défaut. Employé par `home.js`, `newgame.js`, `choice.js` et le titre de `settings.js`.
- `type.countDeals?: (game) => number` : nombre affiché à la place de `game.deals.length` dans l'accueil du jeu et la confirmation de suppression.
- `type.homeText?: (game, name) => { title: string, detail: string, status: string }` : remplace, dans l'accueil du jeu, les noms, le nombre de donnes et le classement (carte en cours et historique). La date reste affichée.
- `type.editable?: 'last'` : `store.updateDeal` refuse toute autre donne que la dernière, et appelle aussi `validateNew(deal, partie sans cette dernière donne)`. Sans ce champ, rien ne change.
- `type.options.validateChange?: (next, game) => string | null` : appelée par `store.updateOptions` avant d'enregistrer.
- `type.options.view(options, onChange, players, game?)` : `settingsView` passe la partie, `newGameView` ne passe rien.
- `deleteGamesMessage(games, dealWord = 'donne', { gameWord = 'partie', countDeals } = {})` et `tileStatus(store, gameWord = 'partie')`.

- [ ] **Step 0 :** Créer la branche `zombicide` et y enregistrer la conception et ce plan : `docs: conception et plan de Zombicide`.
- [ ] **Step 1 : Écrire les tests** (`roundGame` et `seatType` existent déjà dans `store.test.js` ; placer les nouveaux tests après eux)

```js
// store.test.js
test('entrée modifiable seulement si c\'est la dernière, avec les contrôles d\'une nouvelle', () => {
  const seen = [];
  const type = { ...roundGame, isPending: undefined, editable: 'last',
    validateNew: (deal, game) => { seen.push(game.deals.length); return null; } };
  const store = createStore(type, memoryStorage());
  const ids = ['A', 'B'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids);
  const input = { points: 1 };
  const first = store.addDeal(g.id, input);
  const last = store.addDeal(g.id, input);
  assert.throws(() => store.updateDeal(g.id, first.id, input), /Seule la dernière/);
  store.updateDeal(g.id, last.id, input);
  assert.deepEqual(seen, [0, 1, 1]);
});
test('un jeu peut refuser un changement de réglages selon la partie', () => {
  const type = { ...seatType, options: { ...seatType.options, validateChange: (next, game) => (game.deals.length ? 'Trop tard.' : null) } };
  const store = createStore(type, memoryStorage());
  const ids = ['A', 'B'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids);
  store.updateOptions(g.id, { decks: { [ids[0]]: 'Elfes' } });
  store.addDeal(g.id, { points: 1 });
  assert.throws(() => store.updateOptions(g.id, { decks: {} }), /Trop tard/);
});
// views.test.js
test('suppression : mot et nombre propres au jeu', () => {
  const how = { gameWord: 'campagne', countDeals: () => 2 };
  assert.match(deleteGamesMessage([{ deals: [{}, {}, {}] }], 'mission', how), /^Supprimer cette campagne \(2 missions\) \? /);
  assert.match(deleteGamesMessage([{ deals: [] }, { deals: [] }], 'mission', how), /^Supprimer ces 2 campagnes \(4 missions\) \? /);
});
// design.test.js
test('tuile : mot propre au jeu', () => {
  const store = createStore(uno, memoryStorage());
  assert.equal(tileStatus(store, 'campagne'), 'Aucune campagne');
  assert.equal(tileStatus(store), 'Aucune partie');
});
```

- [ ] **Step 2 :** `npm test` → les nouveaux tests échouent, les autres passent.
- [ ] **Step 3 :** Écrire les ajouts, typedef compris. Dans `newgame.js`, le bouton devient `Commencer à ${plural(n, 'joueur')}`.
- [ ] **Step 4 :** `bash .claude/verify.sh` → `fail 0`, `check : OK`.
- [ ] **Step 5 :** Navigateur : accueil, nouvelle partie et réglages de l'Uno et du Tarot, textes inchangés.
- [ ] **Step 6 :** Commit `feat: mot, résumé et contrôles propres à un jeu dans les écrans communs`.

### Task 2 : Données et fiches recalculées

**Files:** Create `js/games/zombicide/{data,state}.js` (+ `sw.js`). Test : `tests/zombicide.test.js`.

**Interfaces — Produces** (`data.js`) :
- `CAMPAIGNS = { hendrix: 'Fort Hendrix', base: 'Jeu de base' }`, `BOXES = { base: 'Jeu de base', hendrix: 'Fort Hendrix', seven: 'The Seven' }`
- `SURVIVORS: Record<box, string[]>` et `MISSIONS: Record<campaign, { id, code, name }[]>` : noms exacts de la section « Contenu connu » de la conception. Identifiants `h1` à `h10` et `b0` à `b25`, `code` « M4 ».
- `MILESTONES = [2, 5, 8, 11, 14, 17, 20]`, `SKILLS` : les 14 de la conception. Un commentaire dit que ces deux listes viennent de Washington Z.C. et restent à vérifier.

**Interfaces — Produces** (`state.js`) :
- `DEFAULTS = { campaign: 'hendrix', boxes: ['hendrix', 'seven'], keepGear: true, team: [] }` ; `CAMPAIGN_DEFAULTS = { hendrix: { boxes: ['hendrix', 'seven'], keepGear: true }, base: { boxes: ['base'], keepGear: false } }` ; `MAX_TEAM = 6`, `MAX_TEXT = 40`
- `Member = { id, survivor, playerId: string | null }` ; `nextMemberId(members): string` : `m1`, `m2`… (plus grand numéro + 1)
- `cleanOptions(options, playerIds, mapId?)`, `validateOptions(options)`, `validateChange(next, game)`, `describeOptions(options)`
- `cleanDeal(input)`, `mapDeal(deal, mapId)`, `validateDeal(deal, playerIds, options): string[]`, `validateNew(deal, game): string | null`, `isPending(deal)`
- `campaignState(game)` → `{ members: MemberState[], missions: { id, deal }[], penny: boolean | null, result: 'won' | 'lost' | null }`
- `MemberState = { id, survivor, playerId, alive, diedIn: string | null, xp, skills: string[], bonus, gear: string[], feats: string[], played }`
- `rewardsDue({ xp, skills, bonus }): number` : paliers atteints moins récompenses déjà reçues, jamais négatif.
- `nextMission(game): string | null` : première mission jamais réussie. `suggestEnd(game): { won: boolean, reason: string } | null`
- `freeSurvivors(game, extra = []): Record<box, string[]>` : ceux des boîtes cochées qui n'ont jamais fait partie de la campagne, ni cités dans `extra`.
- `compute(game)`, `countMissions(game)`, `homeText(game, name)`, `liveText(game)`, `describeEntry(deal, game): string`

**Entrées**

```
{ kind: 'mission', mission, won, penny, done, reports: Report[] }
Report = { memberId, state: null | 'up' | 'ko' | 'dead' | 'absent', orange, red, extra, rewards: { kind: 'skill', name } | { kind: 'bonus' } [],
           gear: { name, kept: true | false | null }[] | null, feats: string[], replacement: Member | null }
{ kind: 'fix', memberId, xp?, skills?, bonus?, gear?, feats?, alive? }     { kind: 'join', member: Member, replaces: memberId | null }
{ kind: 'end', won }
```

Règles :
- `cleanDeal` : `absent` remet à zéro tout le rapport (`gear: []`) ; `ko` et `dead` donnent `gear: []` ; `replacement` seulement pour `dead` ; `penny` vaut `null` hors Fort Hendrix (à `validateDeal` de le contrôler) ; textes sans espaces autour, vides retirés.
- `validateDeal` : mission de cette campagne ; `playerId` nul ou joueur de la partie ; `red` exige `orange` ; `extra` entier de 0 à 20 ; `xp` de 0 à 99, `bonus` de 0 à 20 ; textes de 40 caractères au plus ; pas deux rapports pour un même survivant. Si `done` : chaque `state` rempli et chaque carte d'un survivant debout avec `kept` à `true` ou `false` (`gear: null` : matériel non suivi).
- `validateNew` : les rapports citent exactement les survivants vivants ; `fix` cite un membre connu ; `join` refusé au-delà de 6 vivants ; un nouveau venu ou un remplaçant porte un nom et un identifiant jamais utilisés, sans tenir compte des majuscules.
- `validateChange` : dès qu'il y a une entrée, `campaign` et les couples `id`/`survivor` de l'équipe ne changent plus. `playerId`, `boxes` et `keepGear` restent modifiables.
- Calcul : une mission en attente est ignorée ; +1 pour Orange, +1 pour Rouge, + `extra` ; `up` remplace le matériel par les cartes gardées (`gear: null` → aucune) ; `absent` ne change rien ; un remplaçant ou un `join` avec `replaces` reprend les hauts faits du mort ; son joueur est celui de l'entrée. Un membre inconnu est ignoré. `end` ne compte que si `finishedAt`.
- `suggestEnd`, dans cet ordre : Penny morte (« Penny est morte. ») ; aucun vivant (« Toute l'équipe est morte. ») ; tous K.-O. ou morts à la dernière mission, sans aucun absent (« Plus personne debout. ») ; `h10` réussie (gagnée, « Dernière mission réussie. »). Jeu de base : jamais gagnée automatiquement.
- `compute` : `ranking: []`, totaux à 0 ; les écrans communs passent par `homeText` et `liveText`.

- [ ] **Step 1 : Écrire les tests**

```js
const team = [{ id: 'm1', survivor: 'Michelle', playerId: 'a' }, { id: 'm2', survivor: 'Homelander', playerId: 'b' }];
const game = (deals, extra) => ({ playerIds: ['a', 'b'], options: { ...DEFAULTS, team }, finishedAt: null, deals, ...extra });
const rep = (memberId, over = {}) => ({ memberId, state: 'up', orange: false, red: false, extra: 0, rewards: [], gear: [], feats: [], replacement: null, ...over });
const mission = (id, reports, over = {}) => ({ kind: 'mission', mission: id, won: true, penny: true, done: true, reports, ...over });
const of = (g, id) => campaignState(g).members.find((m) => m.id === id);
const m1 = mission('h1', [
  rep('m1', { orange: true, red: true, rewards: [{ kind: 'skill', name: 'Lifesaver' }], gear: [{ name: 'Machette', kept: true }, { name: 'Pistolet', kept: false }], feats: ['Contaminé'] }),
  rep('m2', { orange: true }),
]);
const deathOf = (playerId) => mission('h2', [
  rep('m1', { state: 'dead', orange: true, replacement: { id: 'm3', survivor: 'Karl', playerId } }), rep('m2', { state: 'absent' })]);
const death = deathOf('a');

test('une mission met les fiches à jour', () => {
  assert.deepEqual(of(game([m1]), 'm1'), { id: 'm1', survivor: 'Michelle', playerId: 'a', alive: true, diedIn: null,
    xp: 2, skills: ['Lifesaver'], bonus: 0, gear: ['Machette'], feats: ['Contaminé'], played: 1 });
  assert.equal(of(game([m1]), 'm2').xp, 1);
});
test('K.-O. : matériel perdu, survivant gardé', () => {
  const s = of(game([m1, mission('h2', [rep('m1', { state: 'ko' }), rep('m2')])]), 'm1');
  assert.deepEqual([s.alive, s.gear, s.xp], [true, [], 2]);
});
test('n\'a pas joué : rien ne change', () => {
  const s = of(game([m1, mission('h2', [rep('m1', { state: 'absent' }), rep('m2')])]), 'm1');
  assert.deepEqual([s.gear, s.xp, s.played], [['Machette'], 2, 1]);
});
test('mort et remplaçant, puis annulation', () => {
  const g = game([m1, death]);
  assert.deepEqual([of(g, 'm1').alive, of(g, 'm1').diedIn], [false, 'h2']);
  assert.deepEqual(of(g, 'm3'), { id: 'm3', survivor: 'Karl', playerId: 'a', alive: true, diedIn: null,
    xp: 0, skills: [], bonus: 0, gear: [], feats: ['Contaminé'], played: 0 });
  const undone = game([m1]);
  assert.equal(of(undone, 'm3'), undefined);
  assert.deepEqual([of(undone, 'm1').alive, of(undone, 'm1').gear], [true, ['Machette']]);
});
test('bilan en attente : rien n\'est encore compté', () => {
  const draft = { ...m1, done: false, reports: [rep('m1', { orange: true }), rep('m2', { state: null })] };
  assert.ok(isPending(draft));
  assert.deepEqual(validateDeal(cleanDeal(draft), ['a', 'b'], game([]).options), []);
  assert.equal(of(game([draft]), 'm1').xp, 0);
  assert.equal(nextMission(game([draft])), 'h1');
});
test('récompenses dues : oubliées ou deux paliers d\'un coup', () => {
  const due = (xp, skills, bonus) => rewardsDue({ xp, skills, bonus });
  assert.deepEqual([due(1, [], 0), due(2, [], 0), due(5, [], 0), due(5, ['x'], 1), due(20, [], 0), due(0, ['x'], 0)], [0, 1, 2, 0, 7, 0]);
});
test('correction et arrivée', () => {
  const g = game([m1, { kind: 'fix', memberId: 'm1', xp: 7, gear: [] }, { kind: 'join', member: { id: 'm3', survivor: 'Karl', playerId: null }, replaces: null }]);
  assert.deepEqual([of(g, 'm1').xp, of(g, 'm1').gear, of(g, 'm1').skills], [7, [], ['Lifesaver']]);
  assert.deepEqual([of(g, 'm3').alive, of(g, 'm3').feats], [true, []]);
  assert.equal(countMissions(g), 1);
});
test('entrées refusées', () => {
  const { options } = game([]);
  const ok = (d, o = options) => validateDeal(cleanDeal(d), ['a', 'b'], o).length === 0;
  assert.ok(ok(m1));
  assert.ok(!ok(mission('b3', [rep('m1')])), 'mission d\'une autre campagne');
  assert.ok(!ok(mission('h1', [rep('m1', { red: true })])), 'Rouge sans Orange');
  assert.ok(!ok(mission('h1', [rep('m1', { state: null })])), 'survivant non rempli');
  assert.ok(!ok(mission('h1', [rep('m1', { gear: [{ name: 'Machette', kept: null }] })])), 'carte non validée');
  assert.ok(!ok(mission('h1', [rep('m1'), rep('m1')])));
  assert.ok(!ok({ kind: 'fix', memberId: 'm1', xp: -1 }));
  assert.ok(!ok({ kind: 'autre' }));
});
test('entrées refusées selon la campagne', () => {
  assert.equal(validateNew(m1, game([])), null);
  assert.ok(validateNew(mission('h1', [rep('m1')]), game([])), 'il manque un survivant vivant');
  assert.ok(validateNew(mission('h3', [rep('m1'), rep('m2')]), game([m1, death])), 'm1 est mort');
  const join = (survivor, id = 'm9') => ({ kind: 'join', member: { id, survivor, playerId: null }, replaces: null });
  assert.equal(validateNew(join('Wayne'), game([])), null);
  assert.ok(validateNew(join('michelle'), game([])), 'déjà dans la campagne');
  assert.ok(validateNew(join('Wayne', 'm1'), game([])));
  const full = { ...DEFAULTS, team: SURVIVORS.hendrix.map((survivor, i) => ({ id: `m${i + 1}`, survivor, playerId: null })) };
  assert.ok(validateNew(join('Amy'), game([], { options: full })), 'déjà 6 vivants');
});
test('prochaine mission et fin proposée', () => {
  assert.equal(nextMission(game([m1])), 'h2');
  assert.equal(nextMission(game([{ ...m1, won: false }])), 'h1');
  assert.equal(suggestEnd(game([m1])), null);
  assert.equal(suggestEnd(game([{ ...m1, penny: false }])).won, false);
  assert.equal(suggestEnd(game([mission('h1', [rep('m1', { state: 'ko' }), rep('m2', { state: 'ko' })])])).reason, 'Plus personne debout.');
  assert.equal(suggestEnd(game([mission('h1', [rep('m1', { state: 'ko' }), rep('m2', { state: 'absent' })])])), null);
  assert.equal(suggestEnd(game([{ ...m1, mission: 'h10' }])).won, true);
});
test('réglages : équipe figée après la première entrée, joueur modifiable', () => {
  const { options } = game([]);
  const swap = [{ ...team[0], survivor: 'Karl' }, team[1]];
  assert.equal(validateChange({ ...options, team: swap }, game([])), null);
  assert.ok(validateChange({ ...options, team: swap }, game([m1])));
  assert.ok(validateChange({ ...options, campaign: 'base' }, game([m1])));
  assert.equal(validateChange({ ...options, keepGear: false, team: [{ ...team[0], playerId: 'b' }, team[1]] }, game([m1])), null);
  assert.ok(validateOptions({ ...options, team: [] }));
  assert.ok(validateOptions({ ...options, team: [team[0], { ...team[1], survivor: 'MICHELLE' }] }));
});
test('import : les joueurs suivent dans l\'équipe et les remplaçants', () => {
  const up = (id) => id.toUpperCase();
  assert.deepEqual(cleanOptions(game([]).options, ['A', 'B'], up).team.map((m) => m.playerId), ['A', 'B']);
  assert.equal(mapDeal(death, up).reports[0].replacement.playerId, 'A');
  assert.equal(mapDeal({ kind: 'join', member: { id: 'm4', survivor: 'Riley', playerId: null }, replaces: null }, up).member.playerId, null);
});
test('jeu de base : 26 missions, ni Penny ni extension', () => {
  const options = { ...DEFAULTS, campaign: 'base', ...CAMPAIGN_DEFAULTS.base, team };
  const g = game([mission('b0', [rep('m1', { gear: null }), rep('m2', { gear: null })], { penny: null })], { options });
  assert.deepEqual(validateDeal(cleanDeal(g.deals[0]), ['a', 'b'], options), []);
  assert.equal(campaignState(g).penny, null);
  assert.equal(MISSIONS.base.length, 26);
  assert.deepEqual(Object.keys(freeSurvivors(g)), ['base']);
});
test('textes', () => {
  assert.equal(liveText(game([m1])), 'Fort Hendrix · prochaine : M2 Digital Clues');
  assert.deepEqual(homeText(game([m1]), (id) => id.toUpperCase()), { title: 'Fort Hendrix', detail: 'A et B · 1 mission', status: 'Non terminée' });
  assert.equal(homeText(game([m1, { kind: 'end', won: false }], { finishedAt: 1 }), String).status, 'Perdue');
  assert.equal(describeEntry(m1, game([m1])), 'M1 Gathering the Braves : réussie');
});
```

- [ ] **Step 2 :** `npm test` → échec (modules absents).
- [ ] **Step 3 :** Écrire `data.js`, puis `state.js`.
- [ ] **Step 4 :** verify → OK. **Step 5 :** Commit `feat: progression des survivants de Zombicide, recalculée depuis les bilans`.

### Task 3 : Type de jeu, création et écran de campagne

**Files:** Create `js/games/zombicide/{options,campaign,member,rules,index}.js`, et `{stats,statsview}.js` (+ `sw.js`). Modify `js/games.js`, `css/app.css`. Test : `tests/zombicide.test.js`.

**Interfaces — Consumes:** tâches 1 et 2 ; `seg`, `field`, `counter`, `keepFocus`, `problemBox` de `dealform.js` ; `removeGame` de `home.js`. **Produces:**
- `optionsView(options, onChange, players, game?)`, `campaignView(ctx, gameId)`, `openMember(ctx, gameId, memberId)`, `rulesView()`, `statsView(ctx)`
- `finishWith(store, gameId, won)` : ajoute `end`, puis termine. `reopen(store, gameId)` : rouvre, puis retire l'entrée `end` finale.
- `zombicideStats(state)` → `{ players: { id, name, campaigns, missions, won, lost }[], survivors: { name, missions, reds, deaths }[] }` ; `lost` = survivants perdus. Une mission compte pour un joueur si l'un de ses survivants l'a jouée. Personnages regroupés sans tenir compte des majuscules, triés par missions décroissantes, puis par nom.
- `zombicide` : type de jeu, `gameView` = `campaignView`. `dealView` = `campaignView` jusqu'à la tâche 4.

- [ ] **Step 1 : Écrire les tests**

```js
const play = (over = {}) => {
  const store = createStore(zombicide, memoryStorage());
  const [a, b] = ['Anne', 'Tom'].map((n) => store.addPlayer(n).id);
  const g = store.createGame([a, b], { ...DEFAULTS, team: [{ ...team[0], playerId: a }, { ...team[1], playerId: b }], ...over });
  return { store, g, a, b, deals: () => store.game(g.id).deals };
};
test('terminer puis rouvrir : aucune trace de la fin', () => {
  const { store, g, deals } = play();
  store.addDeal(g.id, m1);
  finishWith(store, g.id, true);
  assert.equal(campaignState(store.game(g.id)).result, 'won');
  reopen(store, g.id);
  assert.deepEqual(deals().map((d) => d.kind), ['mission']);
  assert.equal(store.game(g.id).finishedAt, null);
});
test('export puis import, avec un joueur de même nom', () => {
  const { store, g, a } = play();
  store.addDeal(g.id, m1);
  store.addDeal(g.id, deathOf(a));
  const to = createStore(zombicide, memoryStorage());
  const local = to.addPlayer('anne').id;
  to.importData(store.exportData());
  const { members } = campaignState(to.games()[0]);
  assert.deepEqual(members.filter((m) => m.playerId === local).map((m) => m.survivor), ['Michelle', 'Karl']);
  assert.equal(members.find((m) => m.survivor === 'Michelle').xp, 3);
});
test('statistiques', () => {
  const { store, g, a } = play();
  store.addDeal(g.id, m1);
  store.addDeal(g.id, { ...deathOf(a), won: false });
  const { players, survivors } = zombicideStats(store.getState());
  assert.deepEqual(players.find((p) => p.id === a), { id: a, name: 'Anne', campaigns: 1, missions: 2, won: 1, lost: 1 });
  assert.deepEqual(survivors.find((s) => s.name === 'Michelle'), { name: 'Michelle', missions: 2, reds: 1, deaths: 1 });
});
```

- [ ] **Step 2 :** `npm test` → échec.
- [ ] **Step 3 :** Écrire `stats.js`, `finishWith` et `reopen` (dans `campaign.js`), puis `index.js`. `players` : `min: 1`, `max: 6`, erreur « Choisis 1 à 6 joueurs. », aide « Touche les joueurs de la campagne (1 à 6). ». Emblème dessiné pour l'app : une main qui sort de terre. Couleur : `--game: #46505a; --game-ink: #46505a; --game-soft: #e3e7ea` ; en sombre `#5a6672`, `#b9c6d2`, `#252c33` (à ajuster si le test de contraste échoue). Ajouter `zombicide` à la fin de `GAMES`.
- [ ] **Step 4 :** Écrire `options.js` :
  - campagne (`seg`) : en changer remet `CAMPAIGN_DEFAULTS` et vide l'équipe ; cases des boîtes ; case « Garder le matériel d'une mission à l'autre » ;
  - survivants des boîtes cochées en puces, « Autre personnage » (texte, 40 caractères, bouton « Ajouter ») ; décocher une boîte retire ses survivants de l'équipe ;
  - une ligne par survivant choisi, avec une liste de joueurs (« Personne » possible) ; un joueur retiré de la sélection redevient « Personne » ;
  - si `game` a déjà une entrée : campagne et équipe en texte simple, seuls les joueurs, les boîtes et le matériel changent, sans retirer personne.
- [ ] **Step 5 :** Écrire `campaign.js` selon le croquis de la conception (§5) :
  - en-tête : campagne, « n missions sur 10 » (jeu de base : « n missions réussies »), prochaine mission, état de Penny pour Fort Hendrix seulement ;
  - une carte par vivant : nom, joueur, expérience, nombre de compétences et d'actions bonus, matériel si `keepGear`, « Récompense à choisir » si `rewardsDue > 0` ; puis la ligne des morts ;
  - bouton collé en bas : « Terminer une mission », ou « Reprendre le bilan » s'il est en attente ; encart `suggestEnd` avec « Terminer la campagne » ;
  - historique, du plus récent au plus ancien, avec `describeEntry` ; toucher une mission déplie son résumé ; sur la dernière entrée : « Annuler », avec confirmation, et « Corriger » s'il s'agit d'une mission ;
  - « Ajouter un survivant » (`<dialog>` : `freeSurvivors` ou nom libre, joueur, « Remplace » un mort sans successeur), « Modifier les réglages », « Terminer la campagne » (gagnée ou perdue), « Supprimer » ;
  - campagne terminée : résultat, mêmes fiches en lecture seule, historique, « Rouvrir » et « Supprimer ».
- [ ] **Step 6 :** Écrire `member.js` : `<dialog>` avec la fiche complète, l'expérience sur une barre de 20 cases où les paliers sont marqués, et « Corriger », qui enregistre un `fix` avec les seules valeurs changées. Aucune valeur changée : rien n'est enregistré.
- [ ] **Step 7 :** Écrire `rules.js`, dans nos propres mots : §4 de la conception ; missions des deux campagnes ; effets de « Contaminated » (M9 : 1 → pas de compétence Rouge, 2 → ni Orange ni Rouge, 3 → rien à partir de Jaune, 4 ou plus → rien à partir de Bleu ; M10 : au moins un → mort à la fin de la campagne) ; un encart « Règles maison et valeurs à vérifier » (The Seven en campagne, progression en jeu de base, mission ratée, paliers et compétences à comparer avec sa feuille). Lien : `https://www.zombicide.com/fort-hendrix/`. Puis `statsview.js`, avec les mêmes cartes dépliables que Magic.
- [ ] **Step 8 :** verify → OK. Navigateur, 360 × 640 et 412 × 915, clair et sombre : créer une campagne à 6 survivants avec des noms de 40 caractères, une autre en jeu de base ; rien n'est coupé, aucune erreur en console.
- [ ] **Step 9 :** Commit `feat: campagnes de Zombicide, équipe et fiches des survivants`.

### Task 4 : Bilan de fin de mission

**Files:** Create `js/games/zombicide/{report,deal}.js` (+ `sw.js`). Modify `js/games/zombicide/index.js`, `css/app.css`. Test : `tests/zombicide.test.js`.

**Interfaces — Consumes:** tâches 2 et 3 ; `openDeal`, `saveDeal` de `dealform.js`. **Produces:**
- `newDraft(game): MissionDeal` : `nextMission` (ou la première si toutes sont réussies), `won: true`, `penny` à `true` ou `null`, `done: false`, un rapport par vivant avec `state: null` et son matériel actuel à `kept: null` (`gear: null` si `keepGear` est faux).
- `firstOpen(deal): number` : indice du premier rapport sans `state`, ou `reports.length`.
- `addText(list, text, make = (x) => x): list` : ajoute le texte tapé, sans espaces autour ; vide : liste inchangée.
- `reportProblem(report): string | null` : « Indique son état. » ou « Gardée ou perdue : <carte> ? »
- `recap(game, deal): { name, lines: string[] }[]` : `game` sans cette mission.
- `dealView(ctx, gameId, dealId)`.

- [ ] **Step 1 : Écrire les tests**

```js
test('brouillon : survivants vivants, matériel à valider', () => {
  const draft = newDraft(game([m1]));
  assert.deepEqual([draft.mission, draft.won, draft.penny, draft.done], ['h2', true, true, false]);
  assert.deepEqual(draft.reports.map((r) => [r.memberId, r.state]), [['m1', null], ['m2', null]]);
  assert.deepEqual(draft.reports[0].gear, [{ name: 'Machette', kept: null }]);
  assert.equal(newDraft(game([m1], { options: { ...DEFAULTS, team, keepGear: false } })).reports[0].gear, null);
  assert.deepEqual(newDraft(game([m1, death])).reports.map((r) => r.memberId), ['m2', 'm3']);
});
test('bilan interrompu : repris au bon survivant, fiches intactes', () => {
  const { store, g } = play();
  const draft = newDraft(store.game(g.id));
  const saved = store.addDeal(g.id, draft);
  const reports = [rep('m1', { orange: true }), draft.reports[1]];
  store.updateDeal(g.id, saved.id, { ...draft, reports });
  const again = store.game(g.id).deals[0];
  assert.equal(firstOpen(again), 1);
  assert.equal(of(store.game(g.id), 'm1').xp, 0);
  assert.throws(() => store.addDeal(g.id, m1), /attend ses résultats/);
  store.updateDeal(g.id, saved.id, { ...draft, done: true, reports: [reports[0], rep('m2')] });
  assert.equal(of(store.game(g.id), 'm1').xp, 1);
});
test('texte tapé sans toucher « Ajouter » : gardé', () => {
  const make = (name) => ({ name, kept: true });
  assert.deepEqual(addText([], ' Hache ', make), [{ name: 'Hache', kept: true }]);
  assert.deepEqual(addText(['x'], '  '), ['x']);
});
test('rapport incomplet', () => {
  assert.equal(reportProblem(rep('m1', { state: null })), 'Indique son état.');
  assert.equal(reportProblem(rep('m1', { gear: [{ name: 'Machette', kept: null }] })), 'Gardée ou perdue : Machette ?');
  assert.equal(reportProblem(rep('m1', { state: 'ko', gear: [{ name: 'Machette', kept: null }] })), null);
  assert.equal(reportProblem(rep('m1', { state: 'absent' })), null);
});
test('résumé avant de valider', () => {
  assert.deepEqual(recap(game([]), m1), [
    { name: 'Michelle', lines: ['+2 expérience (2)', 'Compétence : Lifesaver', 'Garde : Machette', 'Perd : Pistolet', 'Haut fait : Contaminé'] },
    { name: 'Homelander', lines: ['+1 expérience (1)'] },
  ]);
  assert.deepEqual(recap(game([m1]), death), [
    { name: 'Michelle', lines: ['Mort', 'Remplaçant : Karl'] }, { name: 'Homelander', lines: ['N\'a pas joué'] },
  ]);
});
```

- [ ] **Step 2 :** `npm test` → échec.
- [ ] **Step 3 :** Écrire `report.js`. Pour un mort, le résumé ne parle ni d'expérience ni de matériel ; pour un K.-O. : « K.-O. : matériel perdu ». Une récompense non choisie ajoute « Récompense à choisir » ; rien à dire : « Aucun changement ».
- [ ] **Step 4 :** Écrire `deal.js`, page `no-nav`, une étape à la fois, « Retour » et « Suivant » collés en bas, avec « 2 sur 6 » en titre :
  - étape 1 : mission (liste, la prochaine choisie), Réussie ou Ratée, Penny en vie ou morte (Fort Hendrix) ;
  - une étape par rapport : état (`seg`) ; sauf « N'a pas joué » : Orange et Rouge (cocher Rouge coche Orange, décocher Orange décoche Rouge), « Expérience en plus » (`counter`), autant de choix de récompense que `rewardsDue` calculé avec l'expérience de ce bilan, hauts faits ;
  - matériel, si debout et `gear` non nul : par carte, « Gardée » ou « Perdue » (`seg`), champ d'ajout avec les noms déjà tapés dans la campagne en suggestions (`<datalist>`), et le rappel « Lance autant de dés que la valeur Keep de la carte : un seul Break et elle est perdue. » ;
  - récompense : « Action bonus », une compétence de `SKILLS` que le survivant n'a pas, ou « Autre compétence » en texte ; la laisser vide est permis ;
  - mort : remplaçant parmi `freeSurvivors` (en excluant ceux déjà pris dans ce bilan), nom libre, ou « Plus tard » ; identifiant par `nextMemberId`, en comptant les remplaçants de ce bilan ;
  - dernière étape : `recap`, puis « Valider le bilan ».
  - « Suivant » ajoute d'abord les textes tapés (`addText`), puis refuse si `reportProblem`, affiché par `problemBox`. Changer d'état puis revenir ne perd pas la saisie de l'écran.
  - Enregistrement : brouillon créé par `addDeal` au premier « Suivant », puis `updateDeal` à chaque étape, `done: true` à la fin. Correction d'un bilan déjà validé : un seul `updateDeal`, à la fin. Reprise à `firstOpen`.
  - Adresse d'une entrée qui n'est pas une mission : `messagePage`.
- [ ] **Step 5 :** Brancher `dealView` dans `index.js`. verify → OK.
- [ ] **Step 6 :** Navigateur, 360 × 640, clair et sombre : campagne Fort Hendrix à 6 survivants dont Homelander, de M1 à M10, avec un K.-O., une mort, un remplaçant, une carte gardée et une perdue ; recharger au milieu d'un bilan ; corriger puis annuler le dernier ; terminer et rouvrir. Même parcours court en jeu de base : aucun contenu d'extension, à part les noms des boîtes à cocher.
- [ ] **Step 7 :** Commit `feat: bilan de fin de mission à Zombicide, avec matériel à valider`.

### Task 5 : Documentation et préparation de la publication

**Files:** Modify `README.md`, `CLAUDE.md`, `memory/{INDEX,decisions,backlog}.md`, `sw.js`, `tests/sw.test.js`.

- [ ] **Step 1 :** `sw.js` : `CACHE = 'compteur-v13'`. `tests/sw.test.js` : ajouter `compteur-v13` aux caches présents et `compteur-v12` aux caches supprimés.
- [ ] **Step 2 :** README : ligne du tableau (« 1 à 6 », app companion : progression des survivants, campagne Fort Hendrix ou jeu de base), section « À Zombicide », exemple dans « Ajouter un jeu » (`gameWord`, `homeText`, `editable`), source des règles. CLAUDE.md : Zombicide parmi les apps companion.
- [ ] **Step 3 :** Mémoire : état actuel, décisions du propriétaire (progression partout, bilan par mission, matériel validé carte par carte) et de Claude (données provisoires de Washington Z.C., règles maison). Backlog : « comparer `js/games/zombicide/data.js` avec la feuille de campagne Fort Hendrix du propriétaire », « noms français des missions », « essayer sur son téléphone ».
- [ ] **Step 4 :** verify → OK. Relire l'import de `tests/fixtures/tarot-v1.json` et `harmonies-v1.json` : résultats inchangés (déjà couverts par `npm test`).
- [ ] **Step 5 :** Commit `docs: Zombicide, app companion`. Demander l'accord du propriétaire avant de fusionner et de publier.
