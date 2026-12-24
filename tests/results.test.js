import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame } from '../js/results.js';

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
