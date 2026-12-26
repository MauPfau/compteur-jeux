// Loup-Garou : personnages, actions, état, nuit, jour, fin de partie et statistiques.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROLES } from '../js/games/loupgarou/roles.js';
import { DEFAULTS, cleanDeal, cleanOptions, deckProblem, mapDeal, validateChange, validateDeal } from '../js/games/loupgarou/actions.js';
import { gameState, hasPower, neighbours, nextSeat, player, remaining } from '../js/games/loupgarou/state.js';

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

