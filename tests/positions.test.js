import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { tarot } from '../js/games/tarot/index.js';
import { completePositions, movePlayer, sheetOrder } from '../js/games/tarot/positions.js';

const P4 = ['a', 'b', 'c', 'd'];
function setup(names = ['Anne', 'Benoît', 'Chloé', 'David']) {
  const store = createStore(tarot, memoryStorage());
  return { store, ids: names.map((n) => store.addPlayer(n).id) };
}

test('positions proposées : Nord, puis le sens du jeu (Ouest, Sud, Est)', () => {
  assert.deepEqual(completePositions({}, P4), { a: 'N', b: 'O', c: 'S', d: 'E' });
});

test('un choix est gardé, les autres joueurs prennent les places libres', () => {
  assert.deepEqual(completePositions({ c: 'N', parti: 'O' }, P4), { a: 'O', b: 'S', c: 'N', d: 'E' });
  assert.deepEqual(completePositions({ a: 'S', b: 'S' }, P4), { a: 'S', b: 'N', c: 'O', d: 'E' }, 'jamais deux joueurs à la même place');
});

test('choisir une place occupée échange les deux joueurs', () => {
  const before = completePositions({}, P4);
  assert.deepEqual(movePlayer(before, 'b', 'E'), { a: 'N', b: 'E', c: 'S', d: 'O' });
  assert.deepEqual(movePlayer(before, 'a', 'N'), before);
});

test('ordre des colonnes : Nord, Sud, Est, Ouest ; sans positions, rien', () => {
  assert.deepEqual(sheetOrder({ a: 'N', b: 'O', c: 'S', d: 'E' }, P4), ['a', 'c', 'd', 'b']);
  assert.equal(sheetOrder(null, P4), null);
  assert.equal(sheetOrder(undefined, P4), null);
  assert.equal(sheetOrder({ a: 'N' }, P4), null);
});

test('création : positions rangées à 4 joueurs seulement, avec le nombre de donnes', () => {
  const { store, ids } = setup(['Anne', 'Benoît', 'Chloé', 'David', 'Eve']);
  const four = ids.slice(0, 4);
  assert.deepEqual(store.createGame(four, { dealCount: '12', positions: {} }).options,
    { dealCount: 12, positions: { [ids[0]]: 'N', [ids[1]]: 'O', [ids[2]]: 'S', [ids[3]]: 'E' } });
  assert.equal(store.createGame(four).options.positions, null);
  assert.equal(store.createGame(ids.slice(0, 3), { positions: {} }).options.positions, null);
  assert.equal(store.createGame(ids, { positions: {} }).options.positions, null);
});

test('sauvegarde : les positions suivent les joueurs fusionnés', () => {
  const { store, ids } = setup();
  store.createGame(ids, { positions: { [ids[1]]: 'N' } });
  const to = createStore(tarot, memoryStorage());
  const benoit = to.addPlayer('benoît');
  to.importData(store.exportData());
  const { playerIds, options } = to.games()[0];
  assert.equal(options.positions[benoit.id], 'N');
  assert.deepEqual(Object.keys(options.positions).sort(), [...playerIds].sort());
});

test('sauvegarde modifiée à la main : positions impossibles refusées', () => {
  const { store, ids } = setup();
  store.createGame(ids, { positions: {} });
  const data = JSON.parse(store.exportData());
  const importWith = (positions) => {
    data.games[0].options.positions = positions;
    return () => createStore(tarot, memoryStorage()).importData(JSON.stringify(data));
  };
  for (const bad of ['N', ['N'], { [ids[0]]: 'X' }, { [ids[0]]: 'N', [ids[1]]: 'N' }]) assert.throws(importWith(bad), /positions/i);
});
