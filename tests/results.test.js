import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame, gameEnding, pendingDeal, sideNamer, sidesOf } from '../js/results.js';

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

test('un jeu peut fournir son propre calcul', () => {
  const out = { deals: [], totals: { a: 3 }, cumulative: [], ranking: [{ id: 'a', total: 3, rank: 1 }] };
  assert.equal(computeGame({ compute: () => out }, { playerIds: ['a'], deals: [] }), out);
});
