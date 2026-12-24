import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame, gameEnding } from '../js/results.js';
import { skullking } from '../js/games/skullking/index.js';
import { skullStats } from '../js/games/skullking/stats.js';
import {
  NO_BONUS, cardsFor, dealFromForm, scoreDeal, tricksWarning, validateDeal,
} from '../js/games/skullking/scoring.js';

const IDS = ['a', 'b', 'c'];
const entry = (playerId, bid, tricks, bonus = {}) => ({ playerId, bid, tricks, bonus: { ...NO_BONUS, ...bonus } });
const deal = (cards, rows, alliances = []) => ({ cards, entries: rows.map((r, i) => entry(IDS[i], ...r)), alliances });
const scores = (...args) => scoreDeal(deal(...args), IDS).scores;

test('exemples du livret', () => {
  assert.equal(scores(5, [[3, 3], [0, 0], [2, 2]]).a, 60);
  assert.equal(scores(5, [[2, 4], [0, 0], [1, 1]]).a, -20);
  assert.equal(scores(7, [[0, 0], [4, 4], [3, 3]]).a, 70);
  assert.equal(scores(9, [[0, 2], [4, 4], [3, 3]]).a, -90);
});

test('bonus comptés seulement si le pari est réussi, mise Rascal gagnée ou perdue', () => {
  assert.deepEqual(scores(5, [
    [2, 2, { fourteens: 1, king: true }],
    [1, 2, { black14: true, rascal: 20 }],
    [1, 1, { mermaids: 1 }],
  ]), { a: 90, b: -30, c: 40 });
  assert.equal(scores(1, [[1, 1, { rascal: 10 }], [0, 0], [0, 0]]).a, 30);
  assert.equal(scores(4, [[4, 4, { black14: true, pirates: 2 }], [0, 0], [0, 0]]).a, 160);
});

test('alliance de Butin : les deux doivent réussir', () => {
  assert.deepEqual(scores(2, [[0, 0], [2, 2], [0, 0]], [['a', 'b']]), { a: 40, b: 60, c: 20 });
  assert.deepEqual(scores(2, [[0, 0], [1, 2], [0, 0]], [['a', 'b']]), { a: 20, b: -10, c: 20 });
});

test('cartes distribuées', () => {
  assert.deepEqual([[3, 4], [10, 7], [11, 4], [8, 8], [9, 8], [10, 8]].map(([r, n]) => cardsFor(r, n)), [3, 10, 10, 8, 8, 8]);
});

test('manche refusée', () => {
  const bad = (d, re) => assert.match(validateDeal(d, IDS).join(' '), re);
  bad(deal(2, [[null, null], [0, null], [1, null]]), /Indique le pari de chaque joueur\./);
  bad(deal(2, [[3, null], [0, null], [1, null]]), /Un pari va de 0 à 2\./);
  bad(deal(2, [[1, 1], [0, null], [1, 1]]), /Indique les plis de chaque joueur\./);
  bad(deal(2, [[1, 1], [0, 1], [1, 1]]), /3 plis pour 2 cartes/);
  bad(deal(2, [[0, 0, { black14: true }], [1, 1], [1, 1]]), /sans pli/);
  bad(deal(4, [[2, 2, { fourteens: 2 }], [2, 2, { fourteens: 2 }], [0, 0]]), /14 de couleur/);
  bad(deal(4, [[2, 2, { king: true }], [2, 2, { king: true }], [0, 0]]), /Skull King/);
  bad(deal(2, [[1, 1], [1, 1], [0, 0]], [['a', 'a']]), /deux joueurs différents/);
  bad(deal(2, [[1, 1], [1, 1], [0, 0]], [['a', 'b'], ['a', 'c'], ['b', 'c']]), /2 cartes Butin/);
  assert.deepEqual(validateDeal(deal(2, [[2, null], [0, null], [1, null]]), IDS), [], 'paris seuls');
});

test('plis manquants : avertissement, sauf à 2 joueurs', () => {
  assert.match(tricksWarning(deal(3, [[1, 1], [1, 1], [0, 0]])), /2 plis pour 3 cartes/);
  assert.equal(tricksWarning(deal(2, [[1, 1], [1, 1], [0, 0]])), null);
  assert.equal(tricksWarning({ cards: 3, entries: [entry('a', 1, 1), entry('b', 0, 0)], alliances: [] }), null);
});

test('formulaire : les bonus d\'un pari raté sont retirés, pas la mise Rascal', () => {
  const form = {
    cards: 2, bids: { a: 1, b: 1, c: 0 }, tricks: { a: 2, b: 0, c: 0 }, alliances: [],
    bonus: { a: { ...NO_BONUS, king: true, rascal: 10 }, b: NO_BONUS, c: NO_BONUS },
  };
  const d = dealFromForm(form, IDS);
  assert.deepEqual(d.entries[0].bonus, { ...NO_BONUS, rascal: 10 });
  assert.deepEqual(validateDeal(d, IDS), []);
});

function play(rounds) {
  const store = createStore(skullking, memoryStorage());
  const ids = ['A', 'B', 'C'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids);
  const row = (id, [bid, tricks]) => entry(id, bid, tricks);
  for (const [i, rows] of rounds.entries()) store.addDeal(g.id, { cards: cardsFor(i + 1, 3), entries: rows.map((r, k) => row(ids[k], r)), alliances: [] });
  const end = () => gameEnding(skullking, store.game(g.id), computeGame(skullking, store.game(g.id)).totals, store.playerName);
  return { store, g, ids, row, end };
}
const NINE = Array.from({ length: 9 }, () => [[0, 0], [0, 0], [0, 0]]);

test('fin après la manche 10, sauf égalité en tête', () => {
  assert.equal(play(NINE).end(), null);
  assert.deepEqual(play([...NINE, [[1, 1], [0, 0], [1, 2]]]).end(),
    { message: 'Les 10 manches sont jouées. B gagne avec 550 points.', canAdd: false });
  const tied = play([...NINE, [[0, 0], [0, 0], [1, 2]]]);
  assert.deepEqual(tied.end(), { message: 'Égalité entre A et B après 10 manches. Jouez une manche de plus avec 10 cartes pour les départager.', canAdd: true });
  const { store, g, ids, row } = tied;
  store.updateDeal(g.id, store.game(g.id).deals[9].id, { cards: 10, entries: [row(ids[0], [0, 1]), row(ids[1], [0, 0]), row(ids[2], [1, 2])], alliances: [] });
  assert.equal(tied.end().canAdd, false);
});

test('sauvegarde et réimport, paris en attente compris', () => {
  const { store, g, ids } = play([[[0, 0], [1, 1], [0, 0]]]);
  store.addDeal(g.id, { cards: 2, entries: ids.map((id) => entry(id, 1, null)), alliances: [] });
  const to = createStore(skullking, memoryStorage());
  to.addPlayer('A');
  to.importData(store.exportData());
  const game = to.games()[0];
  assert.equal(to.players().length, 3);
  assert.equal(game.deals[1].entries[0].tricks, null);
  assert.deepEqual(game.deals[1].entries.map((e) => e.playerId), game.playerIds);
});

test('statistiques, sans compter une manche en attente', () => {
  const { store, g, ids } = play([[[0, 0], [1, 1], [0, 0]], [[0, 1], [1, 1], [1, 0]]]);
  store.finishGame(g.id);
  const next = store.createGame(ids);
  store.addDeal(next.id, { cards: 1, entries: ids.map((id) => entry(id, 0, null)), alliances: [] });
  const st = Object.fromEntries(skullStats(store.getState()).map((s) => [s.name, s]));
  assert.deepEqual(st.A, {
    id: ids[0], name: 'A', gamesPlayed: 2, gamesFinished: 1, gamesWon: 0, rounds: 2, bidsMade: 1, bidPct: 50,
    zeroTried: 2, zeroMade: 1, bestRound: 10, worstRound: -20, bestGame: -10,
  });
  assert.equal(st.B.gamesWon, 1);
  assert.equal(st.B.bestGame, 40);
  assert.equal(st.C.zeroTried, 1);
});

test('import modifié à la main : nombre de bonus entre guillemets refusé', () => {
  assert.match(validateDeal(deal(2, [[1, 1, { fourteens: '1' }], [1, 1], [0, 0]]), IDS).join(' '), /14 de couleur/);
});

test('deux pages ouvertes : pas de manche au mauvais nombre de cartes, ni supprimée deux fois', () => {
  const storage = memoryStorage();
  const a = createStore(skullking, storage);
  const ids = ['Anne', 'Benoît', 'Chloé'].map((n) => a.addPlayer(n).id);
  const g = a.createGame(ids);
  const b = createStore(skullking, storage);
  const round = (cards) => ({ cards, entries: ids.map((id, i) => entry(id, i ? 0 : cards, i ? 0 : cards)), alliances: [] });
  const first = a.addDeal(g.id, round(1));
  assert.throws(() => b.addDeal(g.id, round(1)), /La manche 2 se joue avec 2 cartes/);
  a.deleteDeal(g.id, first.id);
  assert.throws(() => b.deleteDeal(g.id, first.id), /Cette manche a déjà été supprimée\./);
});
