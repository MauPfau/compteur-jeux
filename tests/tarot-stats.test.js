import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { tarot } from '../js/games/tarot/index.js';
import { contractOutcome } from '../js/games/tarot/scoring.js';
import { outcomeText } from '../js/games/tarot/deal.js';
import { generalStats, percent } from '../js/games/tarot/generalstats.js';

const setup = (n) => {
  const store = createStore(tarot, memoryStorage());
  return { store, ids: ['A', 'B', 'C', 'D', 'E'].slice(0, n).map((x) => store.addPlayer(x).id) };
};
const deal = (takerId, more) => ({ takerId, contract: 'garde', bouts: 2, points: 52, pointsFor: 'attack', ...more });

test('contrat rempli ou chuté : connu dès les bouts et les points', () => {
  const of = (bouts, points, pointsFor = 'attack') => contractOutcome({ bouts, points, pointsFor });
  assert.deepEqual(of(2, 52), { won: true, diff: 11 });
  assert.deepEqual(of(2, 41), { won: true, diff: 0 });
  assert.deepEqual(of(2, 40.5), { won: false, diff: -1 });
  assert.deepEqual(of(2, 41.5), { won: true, diff: 1 });
  assert.deepEqual(of(0, 40, 'defense'), { won: false, diff: -5 }, 'points de la défense : 51 pour l\'attaque');
  for (const [bouts, points] of [[null, 52], [2, NaN], [2, 92], [2, -1], [2, 40.2]]) assert.equal(of(bouts, points), null);
});

test('résultat du contrat, en toutes lettres', () => {
  assert.equal(outcomeText({ won: true, diff: 11 }), 'Contrat rempli de 11');
  assert.equal(outcomeText({ won: true, diff: 0 }), 'Contrat rempli, tout juste');
  assert.equal(outcomeText({ won: false, diff: -4 }), 'Contrat chuté de 4');
});

test('statistiques générales : toutes les donnes, tous joueurs confondus', () => {
  const { store, ids: [a, b, c, d] } = setup(4);
  const g1 = store.createGame([a, b, c, d]);
  store.addDeal(g1.id, deal(a, { petitAuBoutBy: a, poignees: [{ playerId: b, size: 'simple' }] })); // +11
  store.addDeal(g1.id, deal(b, { contract: 'prise', bouts: 0, points: 30, petitAuBoutBy: c })); // −26
  store.addDeal(g1.id, deal(b, { bouts: 3, points: 91, chelem: { announced: false, result: 'attack' } })); // +55
  store.finishGame(g1.id);
  const g2 = store.createGame([a, b, c]);
  store.addDeal(g2.id, deal(c, { points: 40 })); // −1
  const s = generalStats(store.getState());

  assert.deepEqual([s.games, s.finished, s.deals, s.won], [2, 1, 4, 2]);
  assert.equal(s.averagePoints, (52 + 30 + 91 + 40) / 4);
  assert.deepEqual(s.byContract, {
    prise: { count: 1, won: 0 }, garde: { count: 3, won: 2 }, garde_sans: { count: 0, won: 0 }, garde_contre: { count: 0, won: 0 },
  });
  assert.deepEqual(s.byBouts, [{ count: 1, won: 0 }, { count: 0, won: 0 }, { count: 2, won: 1 }, { count: 1, won: 1 }]);
  assert.deepEqual([s.bestWin.playerId, s.bestWin.diff, s.bestWin.contract], [b, 55, 'garde']);
  assert.deepEqual([s.worstLoss.playerId, s.worstLoss.diff, s.worstLoss.contract], [b, 26, 'prise']);
  assert.deepEqual([s.topDeal.playerId, s.topDeal.points], [b, 3 * ((25 + 55) * 2 + 200)]);
  assert.equal(s.topGame.playerId, b);
  assert.deepEqual(s.petits, { attack: 1, defense: 1 });
  assert.deepEqual([s.poignees, s.chelems], [1, 1]);
});

test('statistiques générales sans donne : rien à diviser', () => {
  const { store, ids } = setup(3);
  assert.equal(generalStats(store.getState()).games, 0);
  store.finishGame(store.createGame(ids).id);
  const s = generalStats(store.getState());
  assert.deepEqual([s.deals, s.averagePoints, s.bestWin, s.worstLoss, s.topDeal, s.topGame], [0, null, null, null, null, null]);
  assert.equal(percent(0, 0), null);
  assert.equal(percent(2, 3), 67);
});
