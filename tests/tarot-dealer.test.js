import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame } from '../js/results.js';
import { tarot } from '../js/games/tarot/index.js';
import { nextDealer } from '../js/games/tarot/dealer.js';
import { turnOrder } from '../js/games/tarot/positions.js';

const P4 = ['a', 'b', 'c', 'd'];
const deal = (takerId, more) => ({ takerId, contract: 'garde', bouts: 2, points: 52, ...more });
const gameOf = (playerIds, dealers, positions = null) => ({
  playerIds, options: { positions }, deals: dealers.map((dealerId) => (dealerId ? { dealerId } : {})),
});
function setup(names = ['Anne', 'Benoît', 'Chloé', 'David']) {
  const store = createStore(tarot, memoryStorage());
  const ids = names.map((n) => store.addPlayer(n).id);
  return { store, ids };
}

test('ordre du tour : Nord, Ouest, Sud, Est ; sans positions, l\'ordre des joueurs', () => {
  assert.deepEqual(turnOrder({ a: 'E', b: 'N', c: 'O', d: 'S' }, P4), ['b', 'c', 'd', 'a']);
  assert.deepEqual(turnOrder(null, P4), P4);
  assert.deepEqual(turnOrder(undefined, P4), P4);
  assert.deepEqual(turnOrder({ a: 'N' }, P4), P4, 'positions incomplètes');
});

test('donneur suivant : rien de proposé sans donneur à la donne précédente', () => {
  assert.equal(nextDealer(gameOf(P4, [])), null);
  assert.equal(nextDealer(gameOf(P4, [null])), null);
  assert.equal(nextDealer(gameOf(P4, ['a', null])), null, 'seule la dernière donne compte');
});

test('donneur suivant : joueur d\'après, puis retour au premier, à 3, 4 et 5 joueurs', () => {
  assert.equal(nextDealer(gameOf(P4, ['a'])), 'b');
  assert.equal(nextDealer(gameOf(P4, ['a', 'c'])), 'd', 'suit un donneur corrigé');
  for (const ids of [['a', 'b', 'c'], P4, [...P4, 'e']]) assert.equal(nextDealer(gameOf(ids, [ids.at(-1)])), 'a');
});

test('donneur suivant : les positions priment sur l\'ordre des joueurs', () => {
  const positions = { a: 'N', b: 'S', c: 'O', d: 'E' };
  assert.equal(nextDealer(gameOf(P4, ['a'], positions)), 'c');
  assert.equal(nextDealer(gameOf(P4, ['d'], positions)), 'a');
});

test('donneur suivant : donneur inconnu ou partie ancienne sans réglages', () => {
  assert.equal(nextDealer(gameOf(P4, ['parti'])), null);
  assert.equal(nextDealer({ playerIds: P4, deals: [{ dealerId: 'a' }] }), 'b');
});

test('donneur enregistré, corrigé puis retiré ; une donne sans donneur ne change pas de forme', () => {
  const { store, ids } = setup();
  const g = store.createGame(ids);
  const d = store.addDeal(g.id, deal(ids[0], { dealerId: ids[1] }));
  const saved = () => store.game(g.id).deals[0];
  assert.equal(saved().dealerId, ids[1]);
  store.updateDeal(g.id, d.id, deal(ids[0], { dealerId: ids[2] }));
  assert.equal(saved().dealerId, ids[2]);
  store.updateDeal(g.id, d.id, deal(ids[0], { dealerId: null }));
  assert.ok(!('dealerId' in saved()));
});

test('donneur étranger à la partie : donne refusée', () => {
  const { store, ids } = setup();
  const g = store.createGame(ids.slice(0, 3));
  assert.throws(() => store.addDeal(g.id, deal(ids[0], { dealerId: ids[3] })), /donneur/i);
  assert.equal(store.game(g.id).deals.length, 0);
});

test('le donneur ne change pas les points', () => {
  const { ids } = setup();
  const scores = (d) => tarot.scoreDeal(tarot.cleanDeal(d), ids).scores;
  assert.deepEqual(scores(deal(ids[0], { dealerId: ids[1] })), scores(deal(ids[0])));
});

test('import : le donneur suit son joueur dans un téléphone qui le connaît déjà', () => {
  const { store, ids } = setup();
  const g = store.createGame(ids);
  store.addDeal(g.id, deal(ids[0], { dealerId: ids[1] }));
  store.addDeal(g.id, deal(ids[0]));
  const other = createStore(tarot, memoryStorage());
  const benoit = other.addPlayer('Benoît');
  other.importData(store.exportData());
  const [first, second] = other.game(g.id).deals;
  assert.equal(first.dealerId, benoit.id);
  assert.ok(!('dealerId' in second));
});

test('tableau des scores : « Donneur : Benoît », seulement s\'il est noté', () => {
  const { store, ids } = setup();
  const g = store.createGame(ids);
  store.addDeal(g.id, deal(ids[0], { dealerId: ids[1] }));
  store.addDeal(g.id, deal(ids[0]));
  const [a, b] = computeGame(tarot, store.game(g.id)).deals
    .map(({ deal: d, result }) => tarot.describeDeal(d, result, store.playerName));
  assert.equal(a.note, 'Donneur : Benoît');
  assert.equal(a.detail, 'gagnée de 11');
  assert.equal(b.note, null);
});
