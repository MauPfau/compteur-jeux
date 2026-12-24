import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore, memoryStorage } from '../js/store.js';
import { tarot } from '../js/games/tarot/index.js';
import { computeGame, playerStats } from '../js/games/tarot/stats.js';

const KEY = 'compteur-tarot';
const { raw, backup, totals, stats } = JSON.parse(readFileSync(new URL('./fixtures/tarot-v1.json', import.meta.url), 'utf8'));
const totalsOf = (store) => Object.fromEntries(store.games().map((g) => [g.id, computeGame(g).totals]));

test('données Tarot de la version 1 : mêmes parties, totaux et stats', () => {
  const store = createStore(tarot, memoryStorage({ [KEY]: raw }));
  assert.equal(store.players().length, 5);
  assert.equal(store.games().length, 3);
  assert.deepEqual(totalsOf(store), totals);
  assert.deepEqual(playerStats(store.getState()), stats);
  assert.equal(store.currentGame().playerIds.length, 3);
});

test('ouvrir des données Tarot existantes n\'écrit rien', () => {
  const storage = memoryStorage({ [KEY]: raw });
  const store = createStore(tarot, storage);
  store.games();
  store.sync();
  assert.equal(storage.getItem(KEY), raw);
  assert.deepEqual(storage.keys(), [KEY]);
});

test('une sauvegarde Tarot exportée avant le multi-jeux s\'importe', () => {
  const store = createStore(tarot, memoryStorage());
  assert.deepEqual(store.importData(backup), { playersAdded: 5, gamesAdded: 3, gamesSkipped: 0 });
  assert.deepEqual(totalsOf(store), totals);
});
