import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame, gameEnding } from '../js/results.js';
import { tarot } from '../js/games/tarot/index.js';
import { describeOptions } from '../js/games/tarot/options.js';

function setup() {
  const store = createStore(tarot, memoryStorage());
  const ids = ['Anne', 'Benoît', 'Chloé', 'David'].map((n) => store.addPlayer(n).id);
  return { store, ids };
}
const deal = (takerId) => ({ takerId, contract: 'garde', bouts: 2, points: 52 });
const endingOf = (store, id) => gameEnding(tarot, store.game(id), computeGame(tarot, store.game(id)).totals, store.playerName);

test('nombre de donnes : texte tapé rangé en nombre, vide = sans limite', () => {
  const { store, ids } = setup();
  assert.equal(store.createGame(ids, { dealCount: '12' }).options.dealCount, 12);
  assert.equal(store.createGame(ids, { dealCount: ' ' }).options.dealCount, null);
  assert.equal(store.createGame(ids).options.dealCount, null);
});

test('nombre de donnes illisible ou nul : partie refusée', () => {
  const { store, ids } = setup();
  for (const dealCount of ['1o', '0', '-3', '2,5']) {
    assert.throws(() => store.createGame(ids, { dealCount }), /nombre de donnes doit être un nombre entier supérieur à zéro/i, dealCount);
  }
  assert.equal(store.games().length, 0);
});

test('fin annoncée quand les donnes prévues sont jouées, sans bloquer la suite', () => {
  const { store, ids } = setup();
  const g = store.createGame(ids, { dealCount: '2' });
  store.addDeal(g.id, deal(ids[0]));
  assert.equal(endingOf(store, g.id), null);
  const done = { message: 'Les 2 donnes prévues sont jouées.', canAdd: true };
  store.addDeal(g.id, deal(ids[1]));
  assert.deepEqual(endingOf(store, g.id), done);
  const extra = store.addDeal(g.id, deal(ids[2]));
  assert.deepEqual(endingOf(store, g.id), done);
  store.deleteDeal(g.id, extra.id);
  store.deleteDeal(g.id, store.game(g.id).deals[0].id);
  assert.equal(endingOf(store, g.id), null);
});

test('fin annoncée : une seule donne prévue, ou aucune limite', () => {
  const { store, ids } = setup();
  const one = store.createGame(ids, { dealCount: '1' });
  store.addDeal(one.id, deal(ids[0]));
  assert.equal(endingOf(store, one.id).message, 'La donne prévue est jouée.');
  const free = store.createGame(ids);
  store.addDeal(free.id, deal(ids[0]));
  assert.equal(endingOf(store, free.id), null);
});

test('avancement de la partie', () => {
  const at = (n, dealCount) => describeOptions({ dealCount }, { deals: Array(n).fill({}) });
  assert.equal(at(0, 12), '0 donne sur 12');
  assert.equal(at(5, 12), '5 donnes sur 12');
  assert.equal(at(13, 12), '13 donnes (12 prévues)');
  assert.equal(at(5, null), null);
});

test('sauvegarde : le nombre de donnes est gardé, les anciennes parties n\'en ont pas', () => {
  const { store, ids } = setup();
  store.createGame(ids, { dealCount: '12' });
  const to = createStore(tarot, memoryStorage());
  to.importData(store.exportData());
  assert.equal(to.games()[0].options.dealCount, 12);

  const { backup } = JSON.parse(readFileSync(new URL('./fixtures/tarot-v1.json', import.meta.url), 'utf8'));
  const old = createStore(tarot, memoryStorage());
  old.importData(backup);
  for (const g of old.games()) assert.equal(g.options.dealCount, null);
});

test('sauvegarde modifiée à la main : nombre de donnes impossible refusé', () => {
  const { store, ids } = setup();
  store.createGame(ids, { dealCount: '12' });
  const bad = store.exportData().replace('"dealCount":12', '"dealCount":-1').replace('"dealCount": 12', '"dealCount": -1');
  assert.throws(() => createStore(tarot, memoryStorage()).importData(bad), /nombre de donnes/i);
});
