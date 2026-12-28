// Tarot par positions : Nord, Ouest, Sud et Est jouent à la place de joueurs nommés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame } from '../js/results.js';
import { leaderText } from '../js/views/choice.js';
import { tarot } from '../js/games/tarot/index.js';
import { uno } from '../js/games/uno/index.js';
import { nextDealer } from '../js/games/tarot/dealer.js';
import { positionsOf, sheetOrder } from '../js/games/tarot/positions.js';
import { playerStats } from '../js/games/tarot/stats.js';
import { generalStats } from '../js/games/tarot/generalstats.js';

const SEATS = tarot.seats.players.map((p) => p.id);
const [N, O, S, E] = SEATS;
const deal = (takerId, more = {}) => ({ takerId, contract: 'garde', bouts: 2, points: 52, ...more });
const open = (type = tarot, storage = memoryStorage()) => createStore(type, storage);

test('partie par positions : sans aucun joueur enregistré, dans le sens du jeu', () => {
  const storage = memoryStorage();
  const store = open(tarot, storage);
  const game = store.createGame(SEATS);
  assert.deepEqual(game.playerIds.map(store.playerName), ['Nord', 'Ouest', 'Sud', 'Est']);
  assert.deepEqual(store.players(), []);
  store.addDeal(game.id, deal(S, { dealerId: E }));
  assert.equal(leaderText(tarot, store).split(' ')[0], 'Sud');
  assert.equal(nextDealer(store.game(game.id)), N);
  store.updateOptions(game.id, { dealCount: '12' });
  store.finishGame(game.id);
  const again = open(tarot, storage).game(game.id);
  assert.deepEqual([again.playerIds, again.options.dealCount], [SEATS, 12]);
});

test('Feuille FFT : colonnes Nord, Sud, Est, Ouest, aussi pour une partie d\'avant avec des noms placés', () => {
  assert.deepEqual(sheetOrder(positionsOf({ playerIds: SEATS, options: { positions: null } }), SEATS), [N, S, E, O]);
  const positions = { a: 'O', b: 'N', c: 'E', d: 'S' };
  const ids = ['a', 'b', 'c', 'd'];
  assert.deepEqual(sheetOrder(positionsOf({ playerIds: ids, options: { positions } }), ids), ['b', 'd', 'c', 'a']);
  assert.equal(positionsOf({ playerIds: ids, options: { positions: null } }), null);
});

test('positions incomplètes, mêlées à des noms, ou dans un jeu qui n\'en a pas : refus', () => {
  const store = open();
  const ids = ['Anne', 'Bob', 'Chloé'].map((n) => store.addPlayer(n).id);
  assert.throws(() => store.createGame(SEATS.slice(0, 3)), /Joueur inconnu/);
  assert.throws(() => store.createGame([...ids, N]), /Joueur inconnu/);
  assert.throws(() => open(uno).createGame(SEATS), /Joueur inconnu/);
});

test('statistiques : comptées en général, jamais par joueur', () => {
  const store = open();
  const ids = ['Nord', 'Bob', 'Chloé', 'David'].map((n) => store.addPlayer(n).id);
  const named = store.createGame(ids);
  store.addDeal(named.id, deal(ids[0]));
  const before = playerStats(store.getState());
  const seated = store.createGame(SEATS);
  store.addDeal(seated.id, deal(N, { contract: 'garde_contre' }));
  assert.deepEqual(playerStats(store.getState()), before);
  assert.equal(generalStats(store.getState()).deals, 2);
});

test('sauvegarde : une partie par positions se retrouve telle quelle ailleurs', () => {
  const store = open();
  const game = store.createGame(SEATS);
  store.addDeal(game.id, deal(O));
  const other = open();
  other.addPlayer('Nord');
  assert.deepEqual(other.importData(store.exportData()), { playersAdded: 0, gamesAdded: 1, gamesSkipped: 0 });
  assert.deepEqual(computeGame(tarot, other.game(game.id)).totals, computeGame(tarot, store.game(game.id)).totals);
  const bad = store.exportData().replaceAll(`"${E}"`, '"inconnu"');
  assert.throws(() => open().importData(bad), /joueur inconnu/);
});
