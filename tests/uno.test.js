import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame, targetReached } from '../js/results.js';
import { GAMES } from '../js/games.js';
import { fmt } from '../js/ui.js';
import { tarot } from '../js/games/tarot/index.js';
import { uno } from '../js/games/uno/index.js';
import { validateDeal, scoreDeal, parseWhole, dealFromForm } from '../js/games/uno/scoring.js';
import { unoStats } from '../js/games/uno/stats.js';

const hand = (playerId, points) => ({ playerId, points });
const IDS = ['a', 'b', 'c'];

test('le gagnant marque les points des autres', () => {
  const r = scoreDeal({ winnerId: 'a', hands: [hand('b', 27), hand('c', 50)] }, IDS);
  assert.deepEqual(r.scores, { a: 77, b: 0, c: 0 });
  assert.equal(r.total, 77);
  assert.deepEqual(scoreDeal({ winnerId: 'a', hands: [hand('b', 0)] }, ['a', 'b']).scores, { a: 0, b: 0 });
});

test('manche refusée si elle est incomplète ou incohérente', () => {
  const bad = (d, re) => assert.match(validateDeal(d, IDS).join(' '), re);
  bad({ winnerId: null, hands: [] }, /Choisis qui a fini\./);
  bad({ winnerId: 'a', hands: [hand('b', 5)] }, /Indique les points de chaque joueur\./);
  bad({ winnerId: 'a', hands: [hand('b', 5), hand('b', 5)] }, /Indique les points de chaque joueur\./);
  for (const p of [-1, 2.5, NaN, 1501]) bad({ winnerId: 'a', hands: [hand('b', p), hand('c', 0)] }, /nombre entier de 0 à 1500/);
  assert.deepEqual(validateDeal({ winnerId: 'a', hands: [hand('b', 0), hand('c', 1500)] }, IDS), []);
});

test('saisie : nombre entier seulement', () => {
  assert.equal(parseWhole(' 27 '), 27);
  for (const t of ['', '2,5', '-3', 'abc']) assert.ok(Number.isNaN(parseWhole(t)));
});

test('changer de gagnant ignore ses points et redemande ceux de l\'ancien', () => {
  const texts = { b: '27', c: '50' };
  assert.deepEqual(validateDeal(dealFromForm({ winnerId: 'a', texts }, IDS), IDS), []);
  const changed = dealFromForm({ winnerId: 'b', texts }, IDS);
  assert.deepEqual(changed.hands.map((h) => h.playerId), ['a', 'c']);
  assert.equal(validateDeal(changed, IDS).length, 1);
});

function unoStore(names = ['A', 'B', 'C']) {
  const storage = memoryStorage();
  const store = createStore(uno, storage);
  return { storage, store, ids: names.map((n) => store.addPlayer(n).id) };
}

test('score visé : 500 par défaut, modifiable, vérifié', () => {
  const { store, ids } = unoStore();
  assert.deepEqual(store.createGame(ids).options, { target: 500 });
  assert.deepEqual(store.createGame(ids, { target: 200 }).options, { target: 200 });
  for (const target of [0, -5, 1.5, NaN, 'abc']) assert.throws(() => store.createGame(ids, { target }), /score visé/);
  assert.throws(() => store.createGame([ids[0]]), /Choisis 2 à 10 joueurs\./);
});

test('score visé atteint, puis plus atteint après une correction', () => {
  const { store, ids: [a, b] } = unoStore(['A', 'B']);
  const g = store.createGame([a, b], { target: 100 });
  const d = store.addDeal(g.id, { winnerId: a, hands: [hand(b, 100)] });
  const reached = () => targetReached(store.game(g.id), computeGame(uno, store.game(g.id)).totals);
  assert.deepEqual(reached(), [a]);
  store.updateDeal(g.id, d.id, { winnerId: a, hands: [hand(b, 99)] });
  assert.deepEqual(reached(), []);
  assert.deepEqual(targetReached({ playerIds: ['x'] }, { x: 900 }), [], 'jeu sans score visé');
});

test('import : score visé absent = 500, absurde = refusé', () => {
  const { store, ids } = unoStore();
  store.createGame(ids, { target: 300 });
  const file = JSON.parse(store.exportData());
  const importWith = (options) => {
    const to = createStore(uno, memoryStorage());
    to.importData(JSON.stringify({ ...file, games: [{ ...file.games[0], options }] }));
    return to.games()[0].options;
  };
  assert.deepEqual(importWith({ target: 300 }), { target: 300 });
  assert.deepEqual(importWith(undefined), { target: 500 });
  assert.throws(() => importWith({ target: -1 }), /Sauvegarde refusée/);
});

test('import : une sauvegarde de Tarot est refusée dans l\'Uno, sans rien modifier', () => {
  const { store, storage } = unoStore();
  const before = storage.getItem('compteur-uno');
  const tarotFile = createStore(tarot, memoryStorage()).exportData();
  assert.throws(() => store.importData(tarotFile), /c'est une sauvegarde de Tarot/);
  assert.equal(storage.getItem('compteur-uno'), before);
});

test('deux jeux sur le même téléphone ne se touchent pas', () => {
  const storage = memoryStorage();
  const t = createStore(tarot, storage);
  t.addPlayer('Alice');
  const before = storage.getItem('compteur-tarot');
  const u = createStore(uno, storage);
  u.createGame(['Alice', 'Bob'].map((n) => u.addPlayer(n).id));
  assert.equal(storage.getItem('compteur-tarot'), before);
  assert.equal(t.sync(), false);
  assert.equal(t.players().length, 1);
});

test('statistiques d\'Uno', () => {
  const { store, ids: [a, b, c] } = unoStore();
  const g = store.createGame([a, b, c]);
  store.addDeal(g.id, { winnerId: a, hands: [hand(b, 27), hand(c, 50)] });
  store.addDeal(g.id, { winnerId: b, hands: [hand(a, 10), hand(c, 5)] });
  store.finishGame(g.id);
  const st = Object.fromEntries(unoStats(store.getState()).map((s) => [s.name, s]));
  assert.deepEqual(st.A, { id: a, name: 'A', gamesPlayed: 1, gamesFinished: 1, gamesWon: 1, rounds: 2, roundsWon: 1, roundPct: 50, bestRound: 77, avgHand: 10 });
  assert.equal(st.B.gamesWon, 0);
  assert.equal(st.C.bestRound, null);
  assert.equal(st.C.avgHand, 27.5);
});

test('import : une sauvegarde d\'Uno est refusée dans le Tarot', () => {
  const { store } = unoStore();
  assert.throws(() => createStore(tarot, memoryStorage()).importData(store.exportData()), /c'est une sauvegarde de Uno/);
});
test('chaque jeu de la liste est complet', () => {
  assert.equal(new Set(GAMES.map((g) => g.storageKey)).size, GAMES.length);
  for (const g of GAMES) {
    for (const k of ['cleanDeal', 'validateDeal', 'scoreDeal', 'mapDeal', 'describeDeal', 'dealView', 'statsView', 'rulesView']) {
      assert.equal(typeof g[k], 'function', `${g.id}.${k}`);
    }
  }
});

test('saisie : espace des milliers acceptée, comme l\'app l\'affiche', () => {
  for (const t of ['1 000', '1\u00a0000', '1\u202f000', fmt(1000)]) assert.equal(parseWhole(t), 1000);
  for (const t of ['27 50', '1 00', '1 0000']) assert.ok(Number.isNaN(parseWhole(t)), t);
});
