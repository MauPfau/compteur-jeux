# Loup-Garou, étape 1 (Base et Personnages) : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** guider le meneur, du tour de table à la victoire, avec les 29 personnages du jeu de base et de l'extension Personnages.

**Architecture:** chaque geste du meneur est une « donne » du magasin commun ; tout l'état est recalculé depuis ce journal, comme à Magic. Les fonctions `suggest…` et `propose…` calculent les conséquences, l'écran les affiche, et seul ce que le meneur valide est enregistré. Les règles (sans affichage) et les écrans sont dans des fichiers séparés de `js/games/loupgarou/`.

**Tech Stack:** HTML, CSS, JavaScript (modules ES), tests avec `node --test`. Aucune dépendance.

**Spec:** `docs/plans/2026-12-26-loup-garou-design.md` (§4 à §6, §9 à §11)

risk: normal

## Global Constraints

- Aucune dépendance, aucune étape de construction. Textes, documents et commits en français. Pas d'`innerHTML`.
- Les neuf jeux existants gardent leurs résultats et leurs tests. Seul changement permis dans leurs dossiers : l'adresse d'import de `keepAwake` dans `js/games/magic/board.js`.
- Aucun écran commun ne cite un jeu ni ne teste son identifiant. Tout ajout au type de jeu est facultatif et décrit dans le typedef de `js/games.js`.
- `id: 'loupgarou'`, nom « Loup-Garou », clé `compteur-loupgarou`, `dealWord: 'action'`, `removable: 'last'`, 5 à 43 joueurs.
- **Aucun rôle, ni nom de mort, hors de l'écran de partie** tant que `finishedAt` est nul.
- Les contrôles à l'enregistrement portent sur la forme, jamais sur les règles du jeu : pas de `validateNew`, pas de `editable`.
- L'app propose, le meneur valide. Tout choix grisé peut être forcé.
- L'état n'est jamais stocké. Ouvrir une page n'écrit rien dans le stockage.
- Couleurs par variables seulement ; contraste ≥ 4,5 ; zones à toucher ≥ 44 px ; aucun logo ni illustration d'éditeur ; règles résumées avec nos mots.
- Tout nouveau fichier de `js/` entre dans `ASSETS` de `sw.js` dans la même tâche.
- Fin de chaque tâche : `bash .claude/verify.sh` (attendu : `fail 0`, `check : OK`), puis un commit.
- Branche : `loup-garou`. **Ne rien pousser sans l'accord du propriétaire.**
- Essais dans le navigateur : `location.reload()` après une modification du code ; copier les clés `compteur-*` de localStorage avant, et les remettre après.

## Review Focus

1. Double appui sur « Suivant » : l'étape d'après ne doit pas être sautée sans être vue (tâche 5, `createGate`).
2. Annuler le bilan du matin : les morts reviennent et on retrouve le bilan à valider, pas le jour (tâche 3).
3. Voisins quand des joueurs sont morts, ou au bout de la table : on saute les morts et on fait le tour (tâche 2).
4. Rôle pris en cours de partie (Voleur, Servante) : appelé au bon moment, avec un pouvoir neuf (tâches 3 et 4).
5. Import sur un téléphone où un joueur de même nom existe : cibles, morts, potions et groupe suivent le bon joueur (tâche 2).

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/games.js`, `js/store.js` | nombre de joueurs transmis au contrôle des réglages |
| `js/views/awake.js` | écran allumé, déplacé depuis `js/games/magic/` |
| `js/games/loupgarou/roles.js` | les 29 personnages : nom, camp, cartes, fiche courte |
| `js/games/loupgarou/actions.js` | réglages et actions : nettoyage, contrôle, import |
| `js/games/loupgarou/state.js` | état recalculé, voisins, qui a quel pouvoir |
| `js/games/loupgarou/night.js` | étapes de nuit, choix impossibles, réponses, bilan proposé |
| `js/games/loupgarou/day.js` | vote, suites d'une mort, victoire proposée |
| `js/games/loupgarou/texts.js` | tuile, accueil, journal |
| `js/games/loupgarou/{board,tour,nightview,dayview,tools,result}.js` | écrans de la partie |
| `js/games/loupgarou/{options,stats,statsview,rules,index}.js` | création, statistiques, règles, type de jeu |
| `css/app.css`, `sw.js` | couleur et mise en page, cache |
| `tests/loupgarou.test.js`, `tests/{store,design,sw}.test.js` | tests |

---

### Task 1 : Ajouts à la base commune

**Files:** Modify `js/games.js` (typedef), `js/store.js`, `js/games/magic/board.js`, `sw.js`. Move `js/games/magic/awake.js` → `js/views/awake.js`. Test : `tests/store.test.js`.

**Interfaces — Produces:**
- `type.options.validate(options, playerIds?)` : second argument passé par `createGame` et `updateOptions` seulement. **Pas** par `checkShape` : un refus y mettrait de côté toutes les données au démarrage. Aucun jeu existant ne lit ce second argument.
- `keepAwake(root)` exporté par `js/views/awake.js`, inchangé.

- [x] **Step 0 :** Créer la branche `loup-garou` et y enregistrer la conception et ce plan : `docs: conception et plan du Loup-Garou`.
- [x] **Step 1 : Écrire le test** (après ceux de `seatType`)

```js
test('les réglages peuvent dépendre du nombre de joueurs, sans bloquer le chargement', () => {
  const type = { ...seatType, options: { ...seatType.options,
    validate: (options, ids) => (ids && ids.length !== 2 ? 'Il faut 2 joueurs.' : null) } };
  const storage = memoryStorage();
  const store = createStore(type, storage);
  const ids = ['A', 'B', 'C'].map((n) => store.addPlayer(n).id);
  assert.throws(() => store.createGame(ids), /Il faut 2 joueurs/);
  store.createGame(ids.slice(0, 2));
  assert.equal(createStore(type, storage).games().length, 1);
});
```

- [x] **Step 2 :** `npm test` → ce test échoue, les autres passent.
- [x] **Step 3 :** Passer `ids` dans `createGame`, `g.playerIds` dans `updateOptions` ; compléter le typedef ; déplacer `awake.js` et corriger l'import de Magic et `ASSETS`.
- [x] **Step 4 :** verify → OK. **Step 5 :** Commit `refactor: contrôle des réglages selon les joueurs, écran allumé partagé`.

### Task 2 : Personnages, actions et état

**Files:** Create `js/games/loupgarou/{roles,actions,state}.js` (+ `sw.js`). Test : `tests/loupgarou.test.js`.

**Interfaces — Produces** (`roles.js`) :
- `ROLES: Record<RoleId, { name, side: 'loups' | 'village' | 'ambigu' | 'solitaire', max: number, short: string }>`, dans cet ordre, avec les nombres de cartes de la conception : `loup, grandloup, infect, villageois, villageois2, voyante, cupidon, sorciere, chasseur, petitefille, salvateur, ancien, bouc, idiot, soeur, frere, renard, ours, juge, chevalier, voleur, servante, comedien, enfant, chienloup, loupblanc, ange, flute, sectaire`. `villageois2` : « Villageois-Villageois ». `short` : la fiche courte, une ou deux phrases écrites pour l'app.
- `WOLF_CARDS = ['loup', 'grandloup', 'infect', 'loupblanc']`

**Interfaces — Produces** (`actions.js`) :
- `DEFAULTS = { deck: {} }`, `cleanOptions(options)` (retire les zéros et les rôles inconnus), `deckSize(deck): number`, `deckProblem(deck, playerCount): string | null`, `validateOptions(options, playerIds?)`, `validateChange(next, game)` (« Les cartes ne changent plus une fois le tour de table commencé. »), `describeOptions(options)` (« 12 cartes · 3 loups », `WOLF_CARDS` seulement)
- `cleanDeal(input)`, `mapDeal(deal, mapId)`, `validateDeal(deal, playerIds, options): string[]`
- `CAUSES = { loups: 'victime des loups', grandloup: 'victime du Grand-Méchant-Loup', blanc: 'victime du Loup-Garou Blanc', sorciere: 'poison de la Sorcière', rouille: 'épée rouillée', vote: 'vote du village', egalite: 'égalité au vote', chasseur: 'tir du Chasseur', chagrin: 'chagrin', autre: 'autre raison' }` (sans accord au masculin ou au féminin)

**Actions** (un champ vide ou faux n'est pas écrit ; son absence vaut vide) :

```
Death = { playerId, cause, text? }                         text : 60 caractères, pour « autre »
{ kind: 'role', playerId, role }                           { kind: 'setup', actor?: RoleId[], group?: PlayerId[] }
{ kind: 'night' }                                          { kind: 'dawn', deaths? }
{ kind: 'step', step, skipped?, targets?, choice?, heal?, poison?, caught?, text? }
{ kind: 'vote', result: 'out' | 'spared' | 'tie' | 'none', playerId?, deaths?, servant?, second? }
{ kind: 'death', by?, deaths? }                            { kind: 'captain', playerId? }     { kind: 'voters', playerIds }
{ kind: 'fix', playerId?, role?, wolf?, alive?, charmed?, voteless?, lovers?, heal?, poison? }
{ kind: 'note', playerId, text }  (200 caractères)         { kind: 'end', team, winnerIds }
```

Pour `fix`, les booléens faux sont gardés. `fix` avec `alive: true` fait revenir un joueur ; pour tuer, on emploie `death`.

**Interfaces — Produces** (`state.js`) :
- `gameState(game): State`

```
State = { phase: 'roles' | 'setup' | 'day' | 'night', night: number, players: P[], center: RoleId[], actor: RoleId[], actorPower: RoleId | null,
  group: string[], captain: string | null, captainLost, lovers: string[], potions: { heal, poison }, infectUsed, foxLost, judgeSign: string, judgeUsed,
  protectedId, lastProtected, wolfDied, powersLost, voters: { night, ids } | null, rust: string | null, tonight: Record<StepId, StepAction>, voted,
  toShoot: string[], scapegoat: string | null, end: { team, winnerIds } | null }
P = { id, role, first, alive, wolf, infected, charmed, voteless, fresh, elderHit, model: string | null, death: { night, when: 'night' | 'day', cause } | null, note }
```
- `player(state, id): P`, `living(state): P[]`, `neighbours(state, id): { left, right }` (vivants ; `left` = suivant dans l'ordre de la table, `right` = précédent)
- `hasPower(state, id, role): boolean`, `holders(state, role): string[]`
- `remaining(game): RoleId[]` (cartes pas encore données, sans doublon, dans l'ordre de `ROLES`), `nextSeat(game): string | null`

**Règles de l'état**
- `phase` : `roles` tant qu'un joueur n'a pas de rôle ; `setup` si la partie a un Comédien ou un Abominable Sectaire et pas encore d'action `setup` ; puis `day` avec `night: 0`. L'action `night` ouvre la nuit suivante, `dawn` ouvre le jour.
- `center` : avec le Voleur, les 2 cartes qui restent après le tour de table. Rien à saisir.
- `wolf` : vrai pour `WOLF_CARDS`, puis pour l'infecté, le Chien-Loup qui l'a choisi, l'Enfant Sauvage dont le modèle meurt. Il ne redevient faux que par `fix`.
- `first` : rôle du tour de table. `role` : rôle actuel. `fresh` : rôle pris en cours de partie, jusqu'à la fin de la nuit suivante.
- `hasPower` : le joueur est vivant et a ce rôle, ou il est le Comédien et `actorPower` vaut ce rôle ; faux si `powersLost` et qu'il est du village (`ROLES[role].side` village ou ambigu, et pas `wolf`). Faux aussi pour `flute` et `sectaire` infectés : ils deviennent simples loups. Les autres infectés gardent leur pouvoir.
- Une mort n'est appliquée que si une action la cite. Elle met à jour `wolfDied` (joueur `wolf`, ou rôle `enfant` ou `chienloup`), `toShoot` (pouvoir de Chasseur au moment de sa mort), `scapegoat` (cause `egalite`), `rust` (Chevalier mort par `loups` ou `grandloup` : premier vivant `wolf` à sa gauche) et `powersLost` (Ancien mort par `vote`, `sorciere` ou `chasseur`).
- Une action sur un joueur ou un rôle inconnu est ignorée, sans erreur.

**Contrôles** : `deckProblem` dans cet ordre : trop de cartes d'un rôle ; `soeur` autre que 0 ou 2 (« Les Deux Sœurs se jouent à 2 cartes. ») ; `frere` autre que 0 ou 3 (« Les Trois Frères se jouent à 3 cartes. ») ; total différent de joueurs + 2 si Voleur (« Il faut 6 cartes pour 6 joueurs : il y en a 5. »). `validateDeal` : sorte, étape, rôle, cause et camp connus ; joueurs de la partie ; textes pas trop longs ; `actor` de 3 cartes au plus, sans `WOLF_CARDS`.

- [x] **Step 1 : Écrire les tests**

```js
const IDS = [...'abcdefghijklmnopqrstuvwxyz'];
const count = (roles) => roles.reduce((d, r) => ({ ...d, [r]: (d[r] ?? 0) + 1 }), {});
/** Partie dont le tour de table est fait ; joueurs a, b, c… dans l'ordre. */
const table = (...roles) => ({ playerIds: IDS.slice(0, roles.length), options: { deck: count(roles) }, finishedAt: null,
  deals: roles.map((role, i) => cleanDeal({ kind: 'role', playerId: IDS[i], role })) });
const play = (g, ...actions) => ({ ...g, deals: [...g.deals, ...actions.map(cleanDeal)] });
const at = (g, ...actions) => gameState(play(g, ...actions));
const of = (s, id) => player(s, id);
const NIGHT = { kind: 'night' };
const step = (id, over = {}) => ({ kind: 'step', step: id, ...over });
const on = (id, ...targets) => step(id, { targets });
const dead = (playerId, cause = 'loups') => ({ playerId, cause });
const dawn = (...deaths) => ({ kind: 'dawn', deaths });
const out = (id, over = {}) => ({ kind: 'vote', result: 'out', playerId: id, deaths: [dead(id, 'vote')], ...over });

test('personnages : 29, 43 cartes, chacun avec sa fiche', () => {
  const all = Object.values(ROLES);
  assert.deepEqual([all.length, all.reduce((n, r) => n + r.max, 0)], [29, 43]);
  assert.ok(all.every((r) => r.name && r.short));
});
test('cartes en jeu', () => {
  assert.equal(deckProblem({ loup: 2, villageois: 3 }, 5), null);
  assert.equal(deckProblem({ loup: 2, villageois: 3 }, 6), 'Il faut 6 cartes pour 6 joueurs : il y en a 5.');
  assert.equal(deckProblem({ loup: 1, voleur: 1, villageois: 5 }, 5), null, 'Voleur : 2 cartes de plus');
  assert.equal(deckProblem({ soeur: 1, villageois: 4 }, 5), 'Les Deux Sœurs se jouent à 2 cartes.');
  assert.ok(deckProblem({ loup: 5 }, 5));
  assert.deepEqual(cleanOptions({ deck: { loup: 2, voyante: 0, inconnu: 1 } }), { deck: { loup: 2 } });
  assert.ok(validateChange({ deck: {} }, table('loup')));
});
test('tour de table', () => {
  const g = table('loup', 'voyante', 'villageois', 'villageois', 'villageois');
  const half = { ...g, deals: g.deals.slice(0, 2) };
  assert.deepEqual([gameState(half).phase, nextSeat(half), remaining(half)], ['roles', 'c', ['villageois']]);
  assert.deepEqual([gameState(g).phase, gameState(g).night, nextSeat(g)], ['day', 0, null]);
  assert.equal(gameState(table('loup', 'sectaire', 'villageois')).phase, 'setup');
  assert.equal(at(table('loup', 'sectaire', 'villageois'), { kind: 'setup', group: ['a', 'b'] }).phase, 'day');
});
test('voisins : on saute les morts et on fait le tour', () => {
  const g = table('loup', 'villageois', 'villageois', 'villageois', 'villageois');
  assert.deepEqual(neighbours(gameState(g), 'a'), { left: 'b', right: 'e' });
  assert.deepEqual(neighbours(at(g, out('b'), { kind: 'death', deaths: [dead('e', 'autre')] }), 'a'), { left: 'c', right: 'd' });
});
test('Enfant Sauvage : devient loup quand son modèle meurt', () => {
  const g = play(table('loup', 'enfant', 'villageois', 'villageois'), NIGHT, on('enfant', 'c'));
  assert.equal(of(gameState(g), 'b').wolf, false);
  assert.equal(of(at(g, dawn(dead('c'))), 'b').wolf, true);
});
test('mort de l\'Ancien par le vote : le village perd ses pouvoirs, pas les loups', () => {
  const s = at(table('infect', 'ancien', 'voyante', 'flute'), out('b'));
  assert.deepEqual([s.powersLost, hasPower(s, 'c', 'voyante'), hasPower(s, 'a', 'infect'), hasPower(s, 'd', 'flute')], [true, false, true, true]);
  assert.equal(at(table('loup', 'ancien', 'voyante'), NIGHT, dawn(dead('b'))).powersLost, false);
});
test('corriger, noter, faire revenir', () => {
  const s = at(table('loup', 'voyante', 'villageois'), out('b'), { kind: 'fix', playerId: 'b', alive: true, role: 'sorciere' },
    { kind: 'fix', playerId: 'a', wolf: false }, { kind: 'note', playerId: 'c', text: 'bluffe' });
  assert.deepEqual([of(s, 'b').alive, of(s, 'b').death, of(s, 'b').role, of(s, 'a').wolf, of(s, 'c').note], [true, null, 'sorciere', false, 'bluffe']);
});
test('actions refusées', () => {
  const ok = (d) => validateDeal(cleanDeal(d), ['a', 'b'], DEFAULTS).length === 0;
  for (const d of [NIGHT, dawn(), on('loups', 'a'), step('voyante', { skipped: true }), { kind: 'captain' }]) assert.ok(ok(d), JSON.stringify(d));
  for (const d of [{ kind: 'x' }, step('x'), on('loups', 'z'), dawn(dead('a', 'x')), { kind: 'role', playerId: 'a', role: 'x' },
    { kind: 'note', playerId: 'a', text: 'x'.repeat(201) }, { kind: 'setup', actor: ['loup', 'voyante', 'ancien'] }]) assert.ok(!ok(d), JSON.stringify(d));
});
test('import : tous les joueurs cités suivent', () => {
  const up = (id) => id.toUpperCase();
  assert.deepEqual(mapDeal(cleanDeal(step('sorciere', { heal: 'a', poison: 'b' })), up), step('sorciere', { heal: 'A', poison: 'B' }));
  assert.deepEqual(mapDeal(cleanDeal(on('cupidon', 'a', 'b')), up).targets, ['A', 'B']);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'death', by: 'a', deaths: [dead('b', 'chasseur')] }), up), { kind: 'death', by: 'A', deaths: [dead('B', 'chasseur')] });
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'setup', group: ['a'] }), up).group, ['A']);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'voters', playerIds: ['a'] }), up).playerIds, ['A']);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'fix', lovers: ['a', 'b'] }), up).lovers, ['A', 'B']);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'fix', heal: true }), up).heal, true);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'end', team: 'village', winnerIds: ['a'] }), up).winnerIds, ['A']);
});
```

- [x] **Step 2 :** `npm test` → échec (modules absents).
- [x] **Step 3 :** Écrire `roles.js`, `actions.js`, puis `state.js` (un réducteur : une fonction par sorte d'action).
- [x] **Step 4 :** verify → OK. **Step 5 :** Commit `feat: personnages et état d'une partie de Loup-Garou`.

### Task 3 : La nuit

**Files:** Create `js/games/loupgarou/night.js` (+ `sw.js`). Modify `state.js`. Test : `tests/loupgarou.test.js`.

**Interfaces — Consumes:** tâche 2. **Produces:**
- `STEPS: { id, role, title, ask, max }[]`, dans l'ordre d'appel, valable pour toutes les nuits : `voleur, comedien, cupidon, voyante, renard, amoureux, juge, soeurs, freres, enfant, chienloup, salvateur, loups, loupblanc, infect, grandloup, sorciere, flute, charmes`. `title` : « La Voyante se réveille » ; `ask` : ce qu'il faut demander ; `max` : nombre de joueurs à toucher.
- `nightSteps(state): StepId[]` (étapes de cette nuit, faites ou non), `nextStep(state): StepId | null` (null : passer au bilan)
- `callees(state, stepId): string[]` : joueurs à réveiller
- `blocked(state, stepId, playerId): string | null` : raison de griser un joueur
- `seerAnswer(state, id): RoleId` (la carte, même infectée), `foxAnswer(state, id): boolean`, `bearGrowls(state): boolean`
- `nightVictims(state)` et `proposeDawn(state)` → `{ deaths: Death[], saved: { playerId, why: 'protege' | 'gueri' | 'ancien' | 'infecte' }[] }`
- `withLovers(state, deaths): Death[]` : ajoute l'amoureux, cause `chagrin`, sans doublon

**Quand une étape est présente** (il faut au moins un appelé ; une étape déjà faite cette nuit reste dans la liste)

| Étape | Condition |
|---|---|
| `voleur`, `cupidon`, `juge`, `enfant`, `chienloup` | nuit 1, ou rôle `fresh`. Jamais `cupidon` pour l'ex-Servante |
| `amoureux` | deux amoureux désignés cette nuit |
| `soeurs`, `freres` | nuits impaires, au moins deux vivants |
| `comedien` | il reste des cartes dans `actor` |
| `renard`, `infect` | pouvoir pas encore perdu ou utilisé ; `infect` aussi absent si l'étape `loups` est faite sans victime |
| `grandloup` | `wolfDied` faux |
| `loupblanc` | nuits paires |
| `loups` | appelés : tous les vivants `wolf` |
| `sorciere` | il reste une potion |
| `charmes` | au moins un vivant charmé |
| `voyante`, `salvateur`, `flute` | toujours |

**Effets, appliqués dès l'étape :** `voleur` avec `choice` : prend cette carte ; `comedien` avec `choice` : `actorPower` jusqu'à la nuit suivante, carte retirée de `actor` ; `cupidon` : `lovers` ; `juge` avec `text` : `judgeSign` ; `enfant` : `model` ; `chienloup` avec `choice` `loups` ou `village` ; `salvateur` : `protectedId` ; `renard` : `foxLost` si `foxAnswer` est faux ; `infect` avec `choice: 'oui'` : `infectUsed`, et la victime devient `wolf` et `infected` ; `sorciere` : potions ; `flute` : `charmed`. Une étape passée n'a aucun effet. Une étape déjà faite cette nuit et rejouée remplace la première.

**Bilan proposé**, dans l'ordre `loups`, `grandloup`, `blanc`, `sorciere`, `rouille`, puis `chagrin` :
- `loups` avec `caught` : la victime est la Petite Fille, jamais protégée par le Salvateur.
- Pour `loups` et `grandloup`, la première ligne qui convient : infection demandée sur l'Ancien jamais touché → `ancien`, sans infection ; infectée → `infecte`, même protégée ; protégée → `protege` ; soignée → `gueri` ; Ancien jamais touché → `ancien` ; sinon morte. `elderHit` est mis au `dawn`, seulement dans les cas `ancien`.
- `rouille` : le joueur `rust`, s'il vit encore. Il est appelé avec les loups comme d'habitude.
- `bearGrowls` : un Montreur d'Ours vivant, qui est `infected` ou dont un voisin vivant est `wolf`.
- (Claude) Le Loup-Garou Blanc : ni protection ni potion contre lui.
- Un joueur cité deux fois ne meurt qu'une fois, avec la première cause.

**Joueurs grisés** : mort (« Mort. ») ; `salvateur` (« Déjà protégé la nuit dernière. ») ; `loups` et `grandloup` sur un `wolf` (« C'est un loup. ») ; `loupblanc` sur un non-`wolf` (« Ce n'est pas un loup. ») ou lui-même ; `flute` sur lui-même (« C'est lui. ») ou déjà charmé (« Déjà charmé. ») ; `voyante` et `enfant` sur eux-mêmes (« C'est lui. »).

- [ ] **Step 1 : Écrire les tests**

```js
test('ordre d\'appel : première nuit, puis les suivantes', () => {
  const g = play(table('comedien', 'cupidon', 'voyante', 'renard', 'juge', 'soeur', 'soeur', 'frere', 'frere', 'frere', 'enfant', 'chienloup',
    'salvateur', 'loup', 'infect', 'grandloup', 'loupblanc', 'sorciere', 'flute'), { kind: 'setup', actor: ['ancien', 'chasseur', 'idiot'] }, NIGHT);
  const first = ['comedien', 'cupidon', 'voyante', 'renard', 'juge', 'soeurs', 'freres', 'enfant', 'chienloup', 'salvateur', 'loups', 'infect', 'grandloup', 'sorciere', 'flute'];
  assert.deepEqual(nightSteps(gameState(g)), first);
  assert.equal(nextStep(gameState(g)), 'comedien');
  assert.equal(nextStep(at(g, step('comedien', { skipped: true }))), 'cupidon');
  assert.ok(nightSteps(at(g, on('cupidon', 'a', 'b'))).includes('amoureux'));
  assert.deepEqual(nightSteps(at(g, dawn(), NIGHT)), ['comedien', 'voyante', 'renard', 'salvateur', 'loups', 'loupblanc', 'infect', 'grandloup', 'sorciere', 'flute']);
});
test('Salvateur : protège, mais pas deux nuits de suite', () => {
  const g = play(table('loup', 'salvateur', 'villageois', 'villageois'), NIGHT, on('salvateur', 'c'));
  assert.deepEqual(proposeDawn(at(g, on('loups', 'c'))), { deaths: [], saved: [{ playerId: 'c', why: 'protege' }] });
  assert.equal(blocked(at(g, dawn(), NIGHT), 'salvateur', 'c'), 'Déjà protégé la nuit dernière.');
  assert.equal(blocked(at(g, dawn(), NIGHT, step('salvateur', { skipped: true }), dawn(), NIGHT), 'salvateur', 'c'), null);
});
test('Sorcière : deux potions la même nuit, une seule victime sauvée', () => {
  const g = play(table('loup', 'grandloup', 'sorciere', 'villageois', 'villageois', 'villageois'), NIGHT, on('loups', 'd'), on('grandloup', 'e'));
  const s = at(g, step('sorciere', { heal: 'd', poison: 'f' }));
  assert.deepEqual(proposeDawn(s), { deaths: [dead('e', 'grandloup'), dead('f', 'sorciere')], saved: [{ playerId: 'd', why: 'gueri' }] });
  assert.deepEqual(s.potions, { heal: false, poison: false });
});
test('amoureux : le chagrin suit', () => {
  const g = play(table('loup', 'cupidon', 'villageois', 'villageois'), NIGHT, on('cupidon', 'c', 'd'), on('loups', 'c'));
  assert.deepEqual(proposeDawn(gameState(g)).deaths, [dead('c'), dead('d', 'chagrin')]);
});
test('infection : malgré la protection, et le pouvoir reste', () => {
  const g = play(table('infect', 'voyante', 'villageois', 'salvateur'), NIGHT, on('salvateur', 'b'), on('loups', 'b'), step('infect', { choice: 'oui' }));
  const s = gameState(g);
  assert.deepEqual([proposeDawn(s).deaths, of(s, 'b').wolf, of(s, 'b').infected], [[], true, true]);
  const next = at(g, dawn(), NIGHT);
  assert.deepEqual([nightSteps(next), callees(next, 'loups')], [['voyante', 'salvateur', 'loups'], ['a', 'b']]);
});
test('Ancien : survit une fois, même à l\'infection', () => {
  const g = play(table('infect', 'ancien', 'villageois'), NIGHT, on('loups', 'b'), step('infect', { choice: 'oui' }));
  assert.deepEqual([proposeDawn(gameState(g)).saved, of(gameState(g), 'b').wolf], [[{ playerId: 'b', why: 'ancien' }], false]);
  assert.deepEqual(proposeDawn(at(g, dawn(), NIGHT, on('loups', 'b'))).deaths, [dead('b')]);
});
test('Petite Fille surprise : elle meurt à la place, même protégée', () => {
  const g = play(table('loup', 'petitefille', 'salvateur', 'villageois'), NIGHT, on('salvateur', 'b'), step('loups', { targets: ['d'], caught: true }));
  assert.deepEqual(proposeDawn(gameState(g)).deaths, [dead('b')]);
});
test('Grand-Méchant-Loup : plus de seconde victime dès qu\'un loup est mort', () => {
  const g = table('loup', 'grandloup', 'villageois', 'villageois');
  assert.ok(nightSteps(at(g, NIGHT)).includes('grandloup'));
  assert.ok(!nightSteps(at(g, out('a'), NIGHT)).includes('grandloup'));
});
test('Chevalier : le premier loup à sa gauche meurt la nuit suivante', () => {
  const g = play(table('villageois', 'chevalier', 'villageois', 'loup', 'loup'), NIGHT, on('loups', 'b'), dawn(dead('b')));
  assert.equal(of(gameState(g), 'd').alive, true);
  assert.deepEqual(proposeDawn(at(g, NIGHT)).deaths, [dead('d', 'rouille')]);
});
test('Voyante, Chien-Loup et Loup-Garou Blanc', () => {
  const g = play(table('loupblanc', 'chienloup', 'voyante', 'villageois'), NIGHT, step('chienloup', { choice: 'loups' }));
  assert.deepEqual([callees(gameState(g), 'loups'), seerAnswer(gameState(g), 'b')], [['a', 'b'], 'chienloup']);
  assert.deepEqual(proposeDawn(at(g, dawn(), NIGHT, on('loupblanc', 'b'))).deaths, [dead('b', 'blanc')]);
});
test('infecté : l\'ours grogne toujours, le Joueur de Flûte n\'est plus appelé', () => {
  const hit = (role) => play(table('infect', 'villageois', role, 'villageois', 'villageois'), NIGHT, on('loups', 'c'), step('infect', { choice: 'oui' }), dawn());
  assert.equal(bearGrowls(gameState(hit('ours'))), true);
  assert.equal(seerAnswer(gameState(hit('ours')), 'c'), 'ours', 'la carte ne change pas');
  assert.deepEqual(nightSteps(at(hit('flute'), NIGHT)), ['loups']);
});
test('Renard et Montreur d\'Ours : voisins vivants', () => {
  const g = table('renard', 'loup', 'villageois', 'ours', 'villageois', 'villageois');
  assert.deepEqual([foxAnswer(gameState(g), 'c'), foxAnswer(gameState(g), 'e')], [true, false]);
  assert.equal(at(g, NIGHT, on('renard', 'e')).foxLost, true);
  assert.equal(at(g, NIGHT, on('renard', 'c')).foxLost, false);
  assert.equal(bearGrowls(gameState(g)), false);
  assert.equal(bearGrowls(at(g, out('c'))), true);
});
test('Comédien : emprunte un pouvoir pour une nuit', () => {
  const g = play(table('loup', 'comedien', 'villageois', 'villageois'), { kind: 'setup', actor: ['voyante', 'salvateur', 'chasseur'] }, NIGHT, step('comedien', { choice: 'voyante' }));
  assert.deepEqual([nightSteps(gameState(g)), callees(gameState(g), 'voyante')], [['comedien', 'voyante', 'loups'], ['b']]);
  const s = at(g, dawn(), NIGHT);
  assert.deepEqual([s.actor, s.actorPower], [['salvateur', 'chasseur'], null]);
});
test('Voleur : prend une carte du centre, appelée la même nuit', () => {
  const g = { ...table('loup', 'voleur', 'villageois', 'villageois', 'villageois'), options: { deck: { loup: 1, voleur: 1, villageois: 3, voyante: 1, cupidon: 1 } } };
  assert.deepEqual(gameState(g).center, ['voyante', 'cupidon']);
  const s = at(g, NIGHT, step('voleur', { choice: 'cupidon' }));
  assert.deepEqual([of(s, 'b').role, of(s, 'b').first, nextStep(s)], ['cupidon', 'voleur', 'cupidon']);
});
test('fermer l\'app ou annuler : on retrouve la même étape', () => {
  const g = play(table('loup', 'voyante', 'villageois', 'villageois'), NIGHT, on('voyante', 'a'), on('loups', 'c'));
  assert.equal(nextStep(gameState(JSON.parse(JSON.stringify(g)))), null);
  const day = play(g, dawn(dead('c')));
  assert.deepEqual([gameState(day).phase, of(gameState(day), 'c').alive], ['day', false]);
  const undone = gameState({ ...day, deals: day.deals.slice(0, -1) });
  assert.deepEqual([undone.phase, nextStep(undone), of(undone, 'c').alive, proposeDawn(undone).deaths], ['night', null, true, [dead('c')]]);
});
```

- [ ] **Step 2 :** `npm test` → échec.
- [ ] **Step 3 :** Écrire `night.js`. `nightVictims` et `foxAnswer`, dont l'état a besoin, restent dans `state.js` et sont réexportés : pas d'import circulaire.
- [ ] **Step 4 :** verify → OK. **Step 5 :** Commit `feat: nuit du Loup-Garou, ordre d'appel et bilan proposé`.

### Task 4 : Le jour, la fin, les textes et les statistiques

**Files:** Create `js/games/loupgarou/{day,texts,stats}.js` (+ `sw.js`). Modify `state.js`. Test : `tests/loupgarou.test.js`.

**Interfaces — Consumes:** tâches 2 et 3. **Produces** (`day.js`) :
- `suggestVote(state, playerId): VoteAction` : Idiot pas encore gracié → `spared`, sans mort ; sinon `out`, avec `withLovers`
- `suggestTie(state): { captain: string | null, scapegoat: string | null }`
- `servantFor(state, playerId): string | null` : Servante qui peut prendre cette carte (vivante, pas amoureuse, pas l'éliminée)
- `canVoteTwice(state): boolean` : Juge Bègue vivant, pouvoir pas utilisé, un vote déjà fait
- `followUps(state): ({ kind: 'hunter' | 'scapegoat', playerId } | { kind: 'captain' })[]`, dans cet ordre : Chasseurs, Capitaine, Bouc Émissaire
- `reminders(state): string[]` : ours qui grogne (à partir du premier matin), joueurs sans droit de vote, votants choisis par le Bouc Émissaire pour ce jour, Capitaine (voix double), Ange avant la première nuit, village sans pouvoirs
- `TEAMS = { village: 'Le village', loups: 'Les loups', amoureux: 'Les amoureux', flute: 'Le Joueur de Flûte', blanc: 'Le Loup-Garou Blanc', ange: 'L\'Ange', sectaire: 'L\'Abominable Sectaire', personne: 'Personne' }`
- `teamOf(state, id): Team`, `winnersOf(state, team): string[]`, `suggestEnd(state): { team, winnerIds } | null`
- `finishWith(store, gameId, team, winnerIds)`, `reopen(store, gameId)` (rouvre, puis retire l'action `end`), `replay(store, game)` (nouvelle partie, mêmes joueurs et cartes)

**Produces** (`texts.js`) : `liveText(game)`, `homeText(game, name)`, `describeAction(deal, game, name): string`, `journal(game, name): { title: string, lines: string[] }[]` (un bloc par nuit et par jour). **Produces** (`state.js`) : `compute(game)` : gagnants au rang 1, les autres au rang 2, totaux à 0. **Produces** (`stats.js`) : `loupgarouStats(state): { id, name, gamesPlayed, gamesFinished, gamesWon, sides: Record<'village' | 'loups' | 'solitaire', { played, won }>, roles: { role, played, won }[], firstNight }[]`.

**Règles**
- Servante (`servant: true`) : elle prend le rôle de l'éliminé, `fresh`, avec un pouvoir neuf (potions, infection, flair, second vote, première vie). Elle perd charme et charge de Capitaine, garde l'infection. L'éliminé meurt sans tir de Chasseur ni effet d'Ancien. Avec la carte Cupidon, elle ne désigne personne. Avec la carte Comédien, il reste les cartes non utilisées ; avec la Flûte, les charmés le restent.
- `spared` : `voteless`, et si c'était le Capitaine, `captainLost` et plus de Capitaine.
- `second: true` : `judgeUsed`. L'action `voters` vaut pour le jour suivant seulement.
- Suite `hunter` close par une `death` avec `by` (même sans mort) ; `captain` par une action `captain` (sans joueur : plus de Capitaine) ; `scapegoat` par `voters`.
- `teamOf`, dans cet ordre : amoureux d'équipes différentes → `amoureux` ; infecté → `loups` ; `loupblanc` → `blanc` ; `flute` ; `sectaire` ; `ange` tant que `night` vaut 0 ou qu'il est mort avant la fin de la première nuit, sinon `village` ; `wolf` → `loups` ; sinon `village`.
- `suggestEnd` : null pendant la nuit, le tour de table, ou s'il reste une suite. Puis, dans l'ordre : Ange mort au premier vote (`night: 0`) ou la première nuit ; plus aucun vivant (`personne`) ; les deux amoureux d'équipes différentes seuls vivants ; Joueur de Flûte vivant, pas infecté, et tous les autres vivants charmés ; Abominable Sectaire vivant, pas infecté, et plus aucun vivant dans l'autre groupe ; Loup-Garou Blanc seul ; tous les vivants dans l'équipe `loups` ; plus aucun vivant `wolf` (`village`).
- `winnersOf` compte aussi les morts de l'équipe.
- Statistiques : rôle = `first`, camp = équipe finale (sans compter le couple, dont les deux joueurs gardent leur camp ; `blanc`, `flute`, `ange`, `sectaire` = solitaire). Victoire = être dans `end.winnerIds`. `firstNight` : morts la première nuit. Rôles triés par parties, puis par nom.

- [ ] **Step 1 : Écrire les tests**

```js
const vote = (over) => ({ kind: 'vote', ...over });
test('vote : Idiot gracié, la charge de Capitaine disparaît', () => {
  const g = play(table('loup', 'idiot', 'villageois'), { kind: 'captain', playerId: 'b' });
  const v = suggestVote(gameState(g), 'b');
  assert.deepEqual([v.result, v.deaths ?? []], ['spared', []]);
  const s = at(g, v);
  assert.deepEqual([of(s, 'b').alive, of(s, 'b').voteless, s.captain, s.captainLost, followUps(s)], [true, true, null, true, []]);
});
test('Chasseur et Capitaine : les suites, une par une', () => {
  const g = play(table('loup', 'chasseur', 'villageois', 'villageois'), { kind: 'captain', playerId: 'b' }, out('b'));
  assert.deepEqual(followUps(gameState(g)), [{ kind: 'hunter', playerId: 'b' }, { kind: 'captain' }]);
  const shot = play(g, { kind: 'death', by: 'b', deaths: [dead('c', 'chasseur')] });
  assert.deepEqual(followUps(gameState(shot)), [{ kind: 'captain' }]);
  assert.deepEqual(followUps(at(shot, { kind: 'captain', playerId: 'd' })), []);
  assert.deepEqual(followUps(at(g, { kind: 'death', by: 'b' }, { kind: 'captain' })), [], 'ne tire pas, plus de Capitaine');
});
test('Capitaine tué avec son amoureux, qui est Chasseur', () => {
  const g = play(table('loup', 'cupidon', 'villageois', 'chasseur', 'villageois'), { kind: 'captain', playerId: 'c' }, NIGHT, on('cupidon', 'c', 'd'), dawn());
  const v = suggestVote(gameState(g), 'c');
  assert.deepEqual(v.deaths, [dead('c', 'vote'), dead('d', 'chagrin')]);
  assert.deepEqual(followUps(at(g, v)), [{ kind: 'hunter', playerId: 'd' }, { kind: 'captain' }]);
});
test('égalité : Capitaine d\'abord, Bouc Émissaire ensuite', () => {
  const g = table('loup', 'bouc', 'villageois', 'villageois');
  assert.deepEqual(suggestTie(gameState(g)), { captain: null, scapegoat: 'b' });
  assert.equal(suggestTie(at(g, { kind: 'captain', playerId: 'c' })).captain, 'c');
  const tie = play(g, vote({ result: 'tie', deaths: [dead('b', 'egalite')] }));
  assert.deepEqual(followUps(gameState(tie)), [{ kind: 'scapegoat', playerId: 'b' }]);
  const s = at(tie, { kind: 'voters', playerIds: ['c'] }, NIGHT, dawn());
  assert.deepEqual([followUps(s), s.voters.ids], [[], ['c']]);
  assert.ok(!reminders(at(tie, { kind: 'voters', playerIds: ['c'] }, NIGHT, dawn(), NIGHT, dawn())).join().includes('votent'));
});
test('Servante : prend la carte, pouvoir neuf, anciens effets effacés', () => {
  const g = play(table('loup', 'servante', 'sorciere', 'villageois', 'villageois'), { kind: 'captain', playerId: 'b' }, NIGHT, on('loups', 'd'), step('sorciere', { heal: 'd' }), dawn());
  assert.equal(servantFor(gameState(g), 'c'), 'b');
  const s = at(g, out('c', { servant: true }));
  assert.deepEqual([of(s, 'b').role, of(s, 'b').first, s.potions, s.captain], ['sorciere', 'servante', { heal: true, poison: true }, null]);
  assert.deepEqual(callees(at(g, out('c', { servant: true }), NIGHT), 'sorciere'), ['b']);
});
test('Servante : ni amoureuse, ni Chasseur qui tire', () => {
  const g = play(table('loup', 'servante', 'chasseur', 'cupidon', 'villageois'), NIGHT, on('cupidon', 'b', 'e'), dawn());
  assert.equal(servantFor(gameState(g), 'c'), null);
  assert.deepEqual(followUps(at(table('loup', 'servante', 'chasseur'), out('c', { servant: true }))), []);
});
test('Servante et rôle de première nuit : appelée la nuit suivante, sauf Cupidon', () => {
  const g = table('loup', 'servante', 'enfant', 'cupidon', 'villageois', 'villageois');
  const after = (id) => nightSteps(at(g, NIGHT, dawn(), out(id, { servant: true }), NIGHT));
  assert.ok(after('c').includes('enfant'));
  assert.ok(!after('d').includes('cupidon'));
});
test('Juge Bègue : un second vote, une seule fois', () => {
  const g = play(table('loup', 'juge', 'villageois', 'villageois'), out('c'));
  assert.equal(canVoteTwice(gameState(g)), true);
  assert.equal(canVoteTwice(at(g, out('d', { second: true }))), false);
});
test('victoires proposées', () => {
  const end = (g, ...actions) => suggestEnd(at(g, ...actions));
  const three = table('loup', 'villageois', 'villageois');
  assert.equal(end(three), null);
  assert.deepEqual(end(three, out('b'), out('a')), { team: 'village', winnerIds: ['b', 'c'] }, 'un mort gagne avec son camp');
  assert.deepEqual(end(three, out('b'), out('c')), { team: 'loups', winnerIds: ['a'] });
  assert.equal(end(three, out('a'), out('b'), out('c')).team, 'personne');
  const couple = play(table('loup', 'cupidon', 'villageois', 'villageois'), NIGHT, on('cupidon', 'a', 'c'), dawn());
  assert.deepEqual(end(couple, out('b'), out('d')), { team: 'amoureux', winnerIds: ['a', 'c'] });
  const angel = table('loup', 'ange', 'villageois', 'villageois');
  assert.deepEqual(end(angel, out('b')), { team: 'ange', winnerIds: ['b'] });
  assert.equal(end(angel, NIGHT, dawn(dead('b'))).team, 'ange');
  assert.equal(end(angel, NIGHT, dawn(), out('b')), null);
  assert.deepEqual(end(table('loup', 'flute', 'villageois'), NIGHT, on('flute', 'a', 'c'), dawn()), { team: 'flute', winnerIds: ['b'] });
  assert.deepEqual(end(table('loupblanc', 'loup', 'villageois'), out('b'), out('c')), { team: 'blanc', winnerIds: ['a'] });
  assert.equal(end(table('loupblanc', 'loup', 'villageois'), out('c')), null);
  assert.deepEqual(end(table('loup', 'sectaire', 'villageois', 'villageois'), { kind: 'setup', group: ['a', 'b'] }, out('c'), out('d')), { team: 'sectaire', winnerIds: ['b'] });
  assert.equal(end(table('loup', 'chasseur', 'villageois'), out('b')), null, 'le tir d\'abord');
});
test('rien de secret hors de la partie', () => {
  const g = play(table('loup', 'voyante', 'villageois', 'villageois'), NIGHT, on('voyante', 'a'), on('loups', 'c'), dawn(dead('c')));
  const names = { a: 'Anne', b: 'Benoît', c: 'Chloé', d: 'David' };
  for (let n = 0; n <= g.deals.length; n++) {
    const text = JSON.stringify([liveText({ ...g, deals: g.deals.slice(0, n) }), homeText({ ...g, deals: g.deals.slice(0, n) }, (id) => names[id])]);
    for (const secret of [...Object.values(names), ...Object.values(ROLES).map((r) => r.name)]) assert.ok(!text.includes(secret), `${secret} : ${text}`);
  }
  assert.deepEqual([liveText(g), homeText(g, String)], ['Jour 1 · 3 vivants', { title: 'Partie à 4', detail: 'Jour 1 · 3 vivants', status: 'Non terminée' }]);
  assert.equal(liveText({ ...g, deals: [] }), 'Tour de table');
  const over = { ...play(g, { kind: 'end', team: 'village', winnerIds: ['b'] }), finishedAt: 1 };
  assert.equal(homeText(over, String).status, 'Le village');
});
test('statistiques : parties terminées, rôle de départ', () => {
  const g = play(table('loup', 'voyante', 'villageois'), NIGHT, dawn(dead('c')), out('a'), { kind: 'end', team: 'village', winnerIds: ['b', 'c'] });
  const players = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
  const stats = loupgarouStats({ players, games: [{ ...g, finishedAt: 1 }, { ...table('loup', 'loup', 'loup') }] });
  const s = (id) => stats.find((x) => x.id === id);
  assert.deepEqual([s('b').gamesPlayed, s('b').gamesFinished, s('b').gamesWon, s('b').sides.village, s('c').firstNight], [2, 1, 1, { played: 1, won: 1 }, 1]);
  assert.deepEqual([s('a').roles, s('a').sides.loups], [[{ role: 'loup', played: 1, won: 0 }], { played: 1, won: 0 }]);
});
```

- [ ] **Step 2 :** `npm test` → échec.
- [ ] **Step 3 :** Écrire `day.js`, `texts.js`, `stats.js`, et compléter `state.js`. `describeAction` : une phrase courte, par exemple « La Voyante regarde Anne (Loup-Garou) » ou « Chloé : victime des loups ».
- [ ] **Step 4 :** verify → OK. **Step 5 :** Commit `feat: jour, victoires et statistiques du Loup-Garou`.

### Task 5 : Type de jeu, création, tour de table et outils

**Files:** Create `js/games/loupgarou/{index,options,board,tour,tools,rules,statsview}.js` (+ `sw.js`). Modify `js/games.js`, `css/app.css`. Test : `tests/loupgarou.test.js`, `tests/design.test.js`.

**Interfaces — Consumes:** tâches 1 à 4 ; `counter`, `field`, `fold`, `keepFocus` de `dealform.js` ; `removeGame` de `home.js`. **Produces:**
- `loupgarou` : type de jeu ; `gameView` et `dealView` = `boardView(ctx, gameId)`
- `boardView` choisit l'écran selon `finishedAt`, `phase` et `nextStep` : `tourView`, `nightView`, `dawnView`, `dayView`, `resultView`. Les quatre derniers, remplis aux tâches 6 et 7, affichent d'ici là le titre et la barre d'outils.
- Chaque écran reçoit `screen = { ctx, game, state, name, act(action), undo(), root }` et rend des éléments. `act` : `store.addDeal` puis nouveau dessin ; erreur : `toast`, puis nouveau dessin.
- `playerGrid({ state, name, picked: string[], reasonOf: (id) => string | null, onPick }): HTMLElement` (`tools.js`) : un bouton par joueur vivant, dans l'ordre de la table ; un appui court sur un joueur grisé affiche la raison (`toast`), un appui long le choisit quand même.
- `longPress(el, onLong, ms = 700)` (`tools.js`) : doigt, souris, ou touche Entrée maintenue ; sert aussi à rouvrir l'écran masqué.
- `createGate(delay = 400, clock = Date.now): { arm(): void, open(): boolean }` (`tools.js`) : `boardView` l'arme à chaque changement d'étape et ignore « Suivant », « Passer » et « Valider » tant qu'elle est fermée.

- [ ] **Step 1 : Écrire les tests**

```js
test('double appui : le second est ignoré', () => {
  let t = 1000;
  const gate = createGate(400, () => t);
  assert.equal(gate.open(), true);
  gate.arm();
  t += 399;
  assert.equal(gate.open(), false);
  t += 1;
  assert.equal(gate.open(), true);
});
test('création, export et import avec un joueur de même nom', () => {
  const store = createStore(loupgarou, memoryStorage());
  const ids = ['Anne', 'Benoît', 'Chloé', 'David', 'Emma'].map((n) => store.addPlayer(n).id);
  assert.throws(() => store.createGame(ids, { deck: { loup: 1 } }), /Il faut 5 cartes pour 5 joueurs/);
  const g = store.createGame(ids, { deck: { loup: 1, villageois: 4 } });
  ids.forEach((playerId, i) => store.addDeal(g.id, { kind: 'role', playerId, role: i ? 'villageois' : 'loup' }));
  store.addDeal(g.id, { kind: 'night' });
  store.addDeal(g.id, on('loups', ids[1]));
  const to = createStore(loupgarou, memoryStorage());
  const local = to.addPlayer('benoît').id;
  to.importData(store.exportData());
  assert.deepEqual(proposeDawn(gameState(to.games()[0])).deaths, [dead(local)]);
});
test('terminer, rouvrir, rejouer', () => {
  const store = createStore(loupgarou, memoryStorage());
  const ids = ['A', 'B', 'C', 'D', 'E'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, { deck: { loup: 1, villageois: 4 } });
  finishWith(store, g.id, 'village', ids.slice(1));
  reopen(store, g.id);
  assert.deepEqual([store.game(g.id).finishedAt, store.game(g.id).deals], [null, []]);
  const again = replay(store, store.game(g.id));
  assert.deepEqual([again.playerIds, again.options, again.deals], [ids, g.options, []]);
});
// design.test.js : la nuit garde un contraste suffisant, quel que soit le thème
test('Loup-Garou : écran de nuit lisible', () => {
  const night = tokens(css, '.lg-night');
  for (const [a, b] of [['text', 'bg'], ['text', 'surface'], ['muted', 'bg'], ['muted', 'surface'], ['on-game', 'game'], ['game-ink', 'surface'], ['game-ink', 'game-soft']]) {
    assert.ok(contrast(night[a], night[b]) >= 4.5, `${a} sur ${b}`);
  }
});
```

- [ ] **Step 2 :** `npm test` → échec.
- [ ] **Step 3 :** `index.js` : `players` : `min: 5`, `max: 43`, erreur « Choisis 5 à 43 joueurs. », aide « Touche les joueurs dans l'ordre de la table, dans le sens des aiguilles d'une montre. ». Emblème dessiné pour l'app : une tête de loup de face, d'une seule couleur. Couleur `--game: #5e4636; --game-ink: #5e4636; --game-soft: #efe5dd` ; en sombre `#7a5c48`, `#e0c0a8`, `#332821` (à ajuster si le test de contraste échoue). `.lg-night` redéfinit toutes les variables avec des couleurs sombres écrites en hexadécimal, et le fond de la page suit (`body:has(.lg-night)`). Ajouter `loupgarou` à la fin de `GAMES`.
- [ ] **Step 4 :** `options.js` : quatre sections (Loups, Village, Ambigus, Solitaires) ; un `counter` par personnage de 0 à `max` ; Sœurs et Frères passent de 0 à 2 et de 0 à 3 d'un seul appui ; résumé toujours visible « 10 cartes sur 12 · 3 loups » ; bouton « Compléter avec des Simples Villageois » s'il en manque ; sous 8 joueurs : « Le jeu est prévu pour 8 joueurs ou plus. »
- [ ] **Step 5 :** `tour.js`, selon le croquis de la conception (§5) : un joueur à la fois, un bouton par carte de `remaining` avec le nombre restant ; toucher enregistre `role` ; « Retour » annule la dernière action. Puis, en phase `setup`, une page pour les 3 cartes du Comédien (rôles hors du paquet, sans loups) et le groupe de l'Abominable Sectaire (toucher les joueurs du premier groupe).
- [ ] **Step 6 :** `tools.js` et `board.js` :
  - page `no-nav`, écran allumé (`keepAwake`), en-tête « Nuit 2 · 9 vivants », « Masquer » et « Outils », et « Annuler » en bas à gauche ;
  - **Masquer** : écran noir, seul mot « Loup-Garou » ; appui long pour revenir. L'état « masqué » est gardé hors de la vue : un nouveau dessin ne démasque pas l'écran ;
  - **Outils** (`<dialog>`) : Joueurs, Journal, Autre mort, Capitaine, Modifier les réglages, Terminer, Quitter, Supprimer ;
  - **Joueurs** : la table dans l'ordre, rôle, camp, états ; toucher un joueur ouvre sa fiche : note libre et « Corriger » (rôle, camp, charmé, droit de vote, faire revenir), qui enregistre un `fix` avec les seules valeurs changées ; amoureux et potions se corrigent en haut de la liste ;
  - **Annuler** dit ce qui a été retiré (`describeAction`).
- [ ] **Step 7 :** `rules.js` : déroulement, ordre d'appel, une fiche par personnage (`short`), Capitaine, victoires, points flous tranchés (conception §6), lien vers le livret officiel. `statsview.js` : cartes dépliables comme à Magic.
- [ ] **Step 8 :** verify → OK. Navigateur, 360 × 640 et 412 × 915, clair et sombre : créer une partie à 12 et une à 20, tour de table complet, masquer puis revenir ; rien n'est coupé avec des noms de 30 caractères, aucune erreur en console. Magic : l'écran de partie marche comme avant.
- [ ] **Step 9 :** Commit `feat: parties de Loup-Garou, tour de table et outils du meneur`.

### Task 6 : Écrans de nuit et du matin

**Files:** Create `js/games/loupgarou/nightview.js` (+ `sw.js`). Modify `board.js`, `css/app.css`. Test : `tests/loupgarou.test.js`.

**Interfaces — Consumes:** tâches 3 et 5. **Produces:**
- `nightView(screen)`, `dawnView(screen)`
- `draftProblem(state, stepId, draft): string | null` et `toAction(stepId, draft): StepAction` (`night.js`) ; `draft = { targets, choice, heal, poison, caught, text }`

- [ ] **Step 1 : Écrire les tests**

```js
test('une étape ne se valide que complète', () => {
  const draft = (over) => ({ targets: [], choice: null, heal: null, poison: null, caught: false, text: '', ...over });
  const s = at(table('loup', 'cupidon', 'voyante', 'villageois'), NIGHT);
  assert.equal(draftProblem(s, 'cupidon', draft({ targets: ['a'] })), 'Choisis 2 joueurs.');
  assert.equal(draftProblem(s, 'cupidon', draft({ targets: ['a', 'b'] })), null);
  assert.equal(draftProblem(s, 'voyante', draft()), 'Choisis un joueur.');
  assert.equal(draftProblem(s, 'amoureux', draft()), null);
  assert.equal(draftProblem(s, 'sorciere', draft()), null, 'ne rien faire est permis');
  assert.deepEqual(cleanDeal(toAction('loups', draft({ targets: ['d'], caught: true }))), step('loups', { targets: ['d'], caught: true }));
});
test('Joueur de Flûte : un seul joueur s\'il n\'en reste qu\'un à charmer', () => {
  const g = play(table('loup', 'flute', 'villageois', 'villageois'), NIGHT, on('flute', 'a', 'c'), dawn(), NIGHT);
  assert.equal(draftProblem(gameState(g), 'flute', { targets: ['d'] }), null);
});
```

- [ ] **Step 2 :** `npm test` → échec.
- [ ] **Step 3 :** `nightView`, classe `lg-night`, selon le croquis de la conception : titre avec le nom des appelés, consigne, choix, « Ensuite : … », puis en bas « Annuler », « Passer » et « Suivant ».

| Étape | Ce que l'écran propose |
|---|---|
| `voleur` | les 2 cartes du centre et « Garder sa carte » ; si ce sont deux loups, « Garder » est grisé, même règle d'appui long |
| `comedien` | ses cartes restantes et « Aucune » |
| `cupidon`, `enfant`, `salvateur`, `loupblanc`, `grandloup`, `flute` | `playerGrid` ; `loupblanc` et `grandloup` : « Personne » en plus |
| `voyante`, `renard` | `playerGrid`, puis la réponse en grand sous la grille : nom de la carte ; « Oui, au moins un loup » ou « Non, aucun loup » |
| `amoureux`, `soeurs`, `freres`, `charmes` | les noms des joueurs à réveiller, rien à choisir |
| `juge` | champ « Son signe » (60 caractères) |
| `chienloup` | « Avec le village » ou « Avec les loups » |
| `loups` | `playerGrid` ; si une Petite Fille est vivante : case « Petite Fille surprise » |
| `infect` | « Tuer » ou « Infecter », avec le nom de la victime |
| `sorciere` | « Sauver <nom> » par victime non protégée, « Empoisonner » qui ouvre `playerGrid` ; potions utilisées grisées |

- [ ] **Step 4 :** `dawnView` : une ligne par mort proposée (nom, cause), retirable ; les sauvés avec leur raison ; « Ajouter une mort » (joueur, puis cause) ; retirer un amoureux ne retire pas l'autre ; « Valider le matin ». Aucune mort : « Personne n'est mort cette nuit. »
- [ ] **Step 5 :** verify → OK. Navigateur, 360 × 640 : deux nuits complètes à 12 joueurs avec Cupidon, Voyante, Salvateur, Sorcière, Infect Père des Loups et Joueur de Flûte ; chaque étape tient sans défilement, reste utilisable à 20 ; double appui rapide sur « Suivant » : aucune étape sautée ; recharger au milieu de la nuit.
- [ ] **Step 6 :** Commit `feat: nuit guidée et bilan du matin au Loup-Garou`.

### Task 7 : Écrans du jour et de fin

**Files:** Create `js/games/loupgarou/{dayview,result}.js` (+ `sw.js`). Modify `board.js`, `css/app.css`.

**Interfaces — Consumes:** tâches 4 à 6. **Produces:** `dayView(screen)`, `resultView(ctx, game)`.

- [ ] **Step 1 :** `dayView`, dans cet ordre :
  - une suite de `followUps` à la fois, en carte prioritaire : tir du Chasseur (`playerGrid`, « Il ne tire pas »), successeur du Capitaine (« Plus de Capitaine »), votants du lendemain ; les morts causées passent par `withLovers` ;
  - victoire proposée (`suggestEnd`) : « Le village a gagné ? », liste des gagnants modifiable, « Terminer », « Continuer » ;
  - `reminders` ;
  - « Éliminer par vote » : `playerGrid`, « Égalité », « Personne » ; puis l'effet proposé en une phrase, avec « Valider » ; si `servantFor` répond : « La Servante prend la carte » ; si `canVoteTwice` : « Second vote (Juge Bègue) » ;
  - « Élire le Capitaine » tant qu'il n'y en a pas et que la charge n'est pas perdue ;
  - bouton principal « Nuit n », secondaire tant que le vote n'est pas fait. Avec l'Ange, avant la première nuit : « Avec l'Ange, on commence par un vote. »
- [ ] **Step 2 :** « Égalité » : si `suggestTie` donne un Capitaine, « Le Capitaine tranche » (retour à la grille) puis « Le Bouc Émissaire meurt » ; sinon le Bouc Émissaire, sinon « Personne ne meurt ».
- [ ] **Step 3 :** `resultView` : camp gagnant, rôles de tous (rôle de départ et d'arrivée s'ils diffèrent, gagnants d'abord), `journal` déplié nuit par nuit, « Rejouer », « Rouvrir », « Supprimer ». « Terminer » depuis les outils : choix du camp dans `TEAMS`, gagnants préremplis par `winnersOf`.
- [ ] **Step 4 :** verify → OK. Navigateur, 360 × 640, clair et sombre : une partie complète à 12 joueurs, du tour de table à la victoire, avec un Chasseur tué, un Capitaine remplacé, un Idiot gracié, une égalité, une Servante ; annuler sur trois tours puis reprendre ; terminer, rouvrir, rejouer. Accueil et tuile pendant la partie : aucun rôle, aucun nom de mort.
- [ ] **Step 5 :** Commit `feat: jour, vote et fin de partie au Loup-Garou`.

### Task 8 : Documentation et préparation de la publication

**Files:** Modify `README.md`, `CLAUDE.md`, `memory/{INDEX,decisions,backlog}.md`, `sw.js`, `tests/sw.test.js`. Test : `tests/loupgarou.test.js`.

- [ ] **Step 1 :** Ajouter un test de taille : une partie à 20 joueurs et 8 nuits, toutes étapes remplies, avec les identifiants réels du magasin (`createStore` en mémoire), prend moins de 40 Ko dans la sauvegarde. S'il échoue, le dire au propriétaire avant de changer le format.
- [ ] **Step 2 :** `sw.js` : `CACHE = 'compteur-v14'`. `tests/sw.test.js` : ajouter `compteur-v14` aux caches présents et `compteur-v13` aux caches supprimés.
- [ ] **Step 3 :** README : ligne du tableau (« 5 à 43 », app companion du meneur), section « Au Loup-Garou », source des règles. CLAUDE.md : Loup-Garou parmi les apps companion.
- [ ] **Step 4 :** Mémoire : décisions du propriétaire (assistant, trois étapes, tour de table après la distribution, toutes les extensions officielles) et de Claude (points flous tranchés, variantes écartées, Loup-Garou Blanc non arrêté par les potions). Backlog : étapes 2 et 3, photos des 36 cartes Événement, essai pendant une vraie soirée.
- [ ] **Step 5 :** verify → OK. Commit `docs: Loup-Garou, assistant du meneur`. Demander l'accord du propriétaire avant de fusionner et de publier.
