// Magic : actions, état d'une partie, appuis, places, statistiques et fin de partie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS, cleanDeal, cleanOptions, compute, describeAction, describeOptions, gameState, liveText, mapDeal, outReason,
  sameTarget, validateDeal, validateNew, validateOptions,
} from '../js/games/magic/state.js';
import { magicStats } from '../js/games/magic/stats.js';

const name = (id) => id.toUpperCase();
/** Partie à trois ; B joue avec deux commandants. */
const game = (deals, extra) => ({
  playerIds: ['a', 'b', 'c'], options: { ...DEFAULTS, partners: { b: true } }, finishedAt: null, deals, ...extra,
});
const of = (g, id) => gameState(g).players.find((p) => p.id === id);
test('vie, poison et blessures', () => {
  const g = game([
    { kind: 'life', playerId: 'a', n: -5 }, { kind: 'poison', playerId: 'a', n: 3 },
    { kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 7 }, { kind: 'damage', playerId: 'a', fromId: 'b', slot: 1, n: 2 },
    { kind: 'cast', playerId: 'b', slot: 1, n: 1 },
  ]);
  assert.deepEqual(of(g, 'a'), { id: 'a', life: 26, poison: 3, casts: [0, 0], damage: { b: [7, 2] }, out: false });
  assert.deepEqual(of(g, 'b').casts, [0, 1]);
});
test('raison d\'élimination, sans jamais éliminer seule', () => {
  const reason = (...a) => outReason(of(game(a), 'a'), name);
  assert.equal(reason({ kind: 'life', playerId: 'a', n: -39 }), null);
  assert.equal(reason({ kind: 'life', playerId: 'a', n: -40 }), '0 point de vie');
  assert.equal(reason({ kind: 'life', playerId: 'a', n: -43 }), '−3 points de vie');
  assert.equal(reason({ kind: 'poison', playerId: 'a', n: 10 }), '10 poisons');
  assert.equal(reason({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 21 }), '21 blessures du commandant de B');
  assert.equal(reason({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 11 }, { kind: 'damage', playerId: 'a', fromId: 'b', slot: 1, n: 10 }), null, 'deux commandants comptés à part');
  assert.equal(of(game([{ kind: 'life', playerId: 'a', n: -40 }]), 'a').out, false);
});
test('actions refusées', () => {
  const ids = ['a', 'b'];
  const ok = (d, o = DEFAULTS) => validateDeal(cleanDeal(d), ids, o).length === 0;
  assert.ok(ok({ kind: 'life', playerId: 'a', n: -1 }));
  for (const d of [{ kind: 'life', playerId: 'z', n: 1 }, { kind: 'life', playerId: 'a', n: 0 }, { kind: 'life', playerId: 'a', n: 1.5 },
    { kind: 'poison', playerId: 'a', n: 1000 }, { kind: 'autre' }, { kind: 'cast', playerId: 'a', slot: 1, n: 1 },
    { kind: 'winner', winnerIds: [] }, { kind: 'winner', winnerIds: ['a', 'a'] }]) assert.ok(!ok(d), JSON.stringify(d));
  assert.ok(!ok({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 1 }, { ...DEFAULTS, mode: 'classic', life: 20 }));
});
test('éliminer deux fois, ou faire revenir un joueur présent : refusé', () => {
  const out = { kind: 'out', playerId: 'a' };
  assert.equal(validateNew(out, game([])), null);
  assert.ok(validateNew(out, game([out])));
  assert.ok(validateNew({ kind: 'back', playerId: 'a' }, game([])));
});
test('classement : gagnant, présents, puis du dernier au premier éliminé', () => {
  const actions = [{ kind: 'out', playerId: 'b' }, { kind: 'out', playerId: 'a' }, { kind: 'winner', winnerIds: ['c'] }];
  assert.deepEqual(compute(game(actions, { finishedAt: 1 })).ranking.map((r) => [r.id, r.rank]), [['c', 1], ['a', 2], ['b', 3]]);
  const draw = game([{ kind: 'winner', winnerIds: ['a', 'b', 'c'] }], { finishedAt: 1 });
  assert.deepEqual(compute(draw).ranking.map((r) => r.rank), [1, 1, 1]);
});
test('partie rouverte : l\'ancien gagnant ne compte plus', () => {
  const g = game([{ kind: 'winner', winnerIds: ['a'] }, { kind: 'life', playerId: 'a', n: -1 }]);
  assert.deepEqual(gameState(g).winnerIds, []);
  assert.deepEqual(compute(g).ranking.map((r) => r.id), ['b', 'c', 'a']);
});
test('textes', () => {
  assert.equal(liveText(game([{ kind: 'life', playerId: 'a', n: -6 }, { kind: 'out', playerId: 'b' }]), name), 'A 34 · B hors jeu · C 40');
  assert.equal(describeAction({ kind: 'life', playerId: 'a', n: -5 }, name), 'A : −5 points de vie');
  assert.equal(describeAction({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 7 }, name), 'A : +7 blessures du commandant de B');
  assert.equal(describeOptions(DEFAULTS), 'Commander · 40 points de vie');
});
test('import : tous les joueurs cités sont remplacés', () => {
  const up = (id) => id.toUpperCase();
  assert.deepEqual(mapDeal({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 1 }, up), { kind: 'damage', playerId: 'A', fromId: 'B', slot: 0, n: 1 });
  assert.deepEqual(mapDeal({ kind: 'winner', winnerIds: ['a', 'b'] }, up), { kind: 'winner', winnerIds: ['A', 'B'] });
  assert.deepEqual(cleanOptions({ ...DEFAULTS, decks: { a: ' Elfes ', b: ' ' }, partners: { a: true, z: true } }, ['A', 'B'], up),
    { mode: 'commander', life: 40, decks: { A: 'Elfes' }, partners: { A: true } });
});
test('réglages refusés', () => {
  assert.equal(validateOptions(DEFAULTS), null);
  for (const bad of [{ mode: 'autre' }, { life: 0 }, { life: 1000 }, { life: NaN }, { life: 20.5 }, { decks: { a: 'x'.repeat(31) } },
    { decks: { a: 3 } }, { decks: null }, { partners: 'oui' }]) assert.ok(validateOptions({ ...DEFAULTS, ...bad }), JSON.stringify(bad));
});
test('en Classique, pas de second commandant', () => {
  assert.deepEqual(cleanOptions({ mode: 'classic', life: 20, decks: {}, partners: { a: true } }, ['a']).partners, {});
});
test('même cible : même action, même joueur, même commandant', () => {
  const hit = { kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 1 };
  assert.ok(sameTarget(hit, { ...hit, n: 5 }));
  assert.ok(!sameTarget(hit, { ...hit, slot: 1 }));
  assert.ok(!sameTarget(hit, { ...hit, fromId: 'c' }));
  assert.ok(!sameTarget({ kind: 'out', playerId: 'a' }, { kind: 'out', playerId: 'a' }));
});

test('statistiques : match nul sans gagnant, decks regroupés', () => {
  const g = (createdAt, winnerIds, deck, extra = {}) => game([{ kind: 'winner', winnerIds }],
    { createdAt, finishedAt: 1, options: { ...DEFAULTS, decks: { a: deck } }, ...extra });
  const state = { players: ['a', 'b', 'c'].map((id) => ({ id, name: id })), games: [
    g(1, ['a'], 'elfes'), g(2, ['a', 'b'], 'Elfes'), g(3, ['b'], 'Gobelins'), g(4, ['a'], 'Elfes', { finishedAt: null }),
  ] };
  const a = magicStats(state).find((s) => s.id === 'a');
  assert.equal(a.gamesPlayed, 4);
  assert.equal(a.gamesFinished, 3);
  assert.deepEqual(a.wins, { commander: 1, classic: 0 });
  assert.deepEqual(a.decks, [{ name: 'Elfes', played: 2, won: 1 }, { name: 'Gobelins', played: 1, won: 0 }]);
});
