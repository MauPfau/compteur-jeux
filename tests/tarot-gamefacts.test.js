// La partie en chiffres, sous la courbe du Tarot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comeback, gameFacts, leadChanges } from '../js/games/tarot/gamefacts.js';

/** Totaux successifs de A et B, départ à 0 compris. */
const curve = (...rows) => [[0, 0], ...rows].map(([a, b]) => ({ a, b }));

test('changements de meneur : une égalité en tête ne compte pas', () => {
  const of = (...rows) => leadChanges(curve(...rows), ['a', 'b']);
  assert.equal(of(), 0);
  assert.equal(of([5, -5]), 0, 'le premier meneur ne prend la place de personne');
  assert.equal(of([5, -5], [-2, 2], [3, -3]), 2);
  assert.equal(of([5, -5], [0, 0], [5, -5]), 0, 'rejoint, jamais dépassé');
  assert.equal(of([5, -5], [0, 0], [-5, 5]), 1);
});

test('remontée : d\'un creux, donc après une perte, au sommet qui suit', () => {
  const of = (...rows) => comeback(curve(...rows), ['a', 'b']);
  assert.equal(of(), null);
  assert.equal(of([5, -5], [9, -9]), null, 'monter depuis le départ n\'est pas remonter');
  assert.deepEqual(of([-10, 10], [5, -5], [2, -2], [20, -20]), { playerId: 'a', points: 30, from: 2, to: 4 });
  assert.deepEqual(of([-10, 10], [5, -5]), { playerId: 'a', points: 15, from: 2, to: 2 });
});

const deal = (takerId, more) => ({ takerId, contract: 'garde', bouts: 2, points: 52, pointsFor: 'attack', ...more });
const playerIds = ['a', 'b', 'c', 'd'];

test('chiffres d\'une partie', () => {
  const facts = gameFacts({ playerIds, deals: [
    deal('a'), // a 216, les autres −72
    deal('b', { contract: 'prise', bouts: 0, points: 30 }), // chute : b −153, les autres +51
    deal('b', { bouts: 3, points: 91 }), // b +480, les autres −160 : b passe devant
    deal('c'), // c +216
  ] });
  assert.equal(facts.deals, 4);
  assert.equal(facts.won, 3);
  assert.equal(facts.leadChanges, 1);
  assert.deepEqual(facts.bestGain, { playerId: 'b', points: 480, deal: 3 });
  assert.deepEqual(facts.comeback, { playerId: 'b', points: 480, from: 3, to: 3 });
  assert.deepEqual(facts.players, [
    { id: 'b', takes: 2, takesWon: 1, leads: 2, best: 480 },
    { id: 'a', takes: 1, takesWon: 1, leads: 2, best: 216 },
    { id: 'c', takes: 1, takesWon: 1, leads: 0, best: 216 },
    { id: 'd', takes: 0, takesWon: 0, leads: 0, best: 51 },
  ]);
});

test('une seule donne, et une donne illisible', () => {
  const one = gameFacts({ playerIds, deals: [deal('a')] });
  assert.equal(one.comeback, null);
  assert.deepEqual(one.players.find((p) => p.id === 'b'), { id: 'b', takes: 0, takesWon: 0, leads: 0, best: null });
  const broken = gameFacts({ playerIds, deals: [deal('a', { bouts: 9 }), deal('b')] });
  assert.equal(broken.deals, 1);
  assert.deepEqual(broken.bestGain, { playerId: 'b', points: 216, deal: 2 }, 'même numéro que dans le tableau');
  assert.equal(gameFacts({ playerIds, deals: [] }).deals, 0);
});
