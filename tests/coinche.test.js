import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame, gameEnding } from '../js/results.js';
import { coinche } from '../js/games/coinche/index.js';
import { changeTaker } from '../js/games/coinche/deal.js';
import { coincheStats } from '../js/games/coinche/stats.js';
import { cleanDeal, scoreDeal, validateDeal } from '../js/games/coinche/scoring.js';

const IDS = ['a', 'b', 'c', 'd'];
const deal = (contract, points, more = {}) => ({ takerId: 'a', contract, level: 1, points, capot: false, belote: null, announces: null, ...more });
const CAPOT = { capot: true };
const ann = (side, points) => ({ announces: { side, points } });
const score = (...args) => { const { scores } = scoreDeal(deal(...args), IDS); return [scores.t1, scores.t2]; };

test('exemples de la spécification (règlement FFB) : preneurs, défense', () => {
  assert.deepEqual(score(100, 110), [210, 50]);
  assert.deepEqual(score(80, 85), [170, 80]);
  assert.deepEqual(score(80, 120, { belote: 't2' }), [200, 60]);
  assert.deepEqual(score(90, 89), [0, 250]);
  assert.deepEqual(score(80, 81), [0, 240], 'égalité = chute');
  assert.deepEqual(score(80, 82, { belote: 't2' }), [0, 260]);
  assert.deepEqual(score(100, 110, { level: 2, belote: 't1' }), [560, 0]);
  assert.deepEqual(score(100, 70, { level: 2, belote: 't1' }), [20, 520]);
  assert.deepEqual(score('capot', null, { ...CAPOT, belote: 't1' }), [520, 0]);
  assert.deepEqual(score(120, null, CAPOT), [370, 0]);
  assert.deepEqual(score('capot', null), [0, 410]);
});

test('surcoinche, capot coinché, belote qui fait passer le contrat', () => {
  assert.deepEqual(score(100, 110, { level: 4 }), [1040, 0]);
  assert.deepEqual(score(100, 110, { level: 2, belote: 't2' }), [520, 20]);
  assert.deepEqual(score(100, null, { ...CAPOT, level: 2 }), [700, 0]);
  assert.deepEqual(score('capot', null, { ...CAPOT, level: 2 }), [1000, 0]);
  assert.deepEqual(score('capot', null, { level: 4, belote: 't2' }), [0, 1720]);
  assert.deepEqual(score(100, 80, { belote: 't1' }), [200, 80]);
});

test('annonces : elles comptent pour le contrat et vont à l\'équipe qui marque', () => {
  assert.deepEqual(score(100, 80, ann('t1', 20)), [200, 80]);
  assert.deepEqual(score(100, 110, ann('t2', 20)), [210, 70]);
  assert.deepEqual(score(100, 110, ann('t2', 100)), [0, 360], '152 contre 110');
  assert.deepEqual(score(120, 60, ann('t1', 50)), [0, 330]);
  assert.deepEqual(score(100, 110, { level: 2, ...ann('t2', 20) }), [560, 0]);
  assert.deepEqual(score(100, 70, { level: 2, ...ann('t1', 20) }), [0, 560]);
  assert.deepEqual(score(120, null, { ...CAPOT, ...ann('t2', 50) }), [420, 0]);
  assert.deepEqual(score('capot', null, ann('t1', 100)), [0, 510]);
  assert.deepEqual(score(200, 110, ann('t1', 100)), [410, 50]);
});

test('le preneur désigne l\'équipe ; la belote ne suit pas une correction du preneur', () => {
  const d = deal(100, 110, { belote: 't2' });
  assert.deepEqual(scoreDeal({ ...d, takerId: 'c' }, IDS).scores, { t1: 210, t2: 70 });
  assert.deepEqual(scoreDeal({ ...d, takerId: 'b' }, IDS).scores, { t1: 50, t2: 230 });
});

test('donne refusée', () => {
  const bad = (d, re) => assert.match(validateDeal(d, IDS).join(' '), re);
  bad(deal(100, 110, { takerId: 'z' }), /Choisis le preneur\./);
  bad(deal(null, 110), /Choisis le contrat\./);
  bad(deal(85, 110), /Choisis le contrat\./);
  bad(deal(250, 110), /Choisis le contrat\./);
  bad(deal(100, 110, { level: 3 }), /coinché/);
  bad(deal(100, null), /Indique les points/);
  bad(deal(100, 163), /de 0 à 162/);
  bad(deal(100, 80.5), /de 0 à 162/);
  bad(deal(100, 110, { belote: 'a' }), /Belote/);
  for (const points of [0, 10, 30, 25, 560]) bad(deal(100, 110, ann('t1', points)), /annonces/);
  bad(deal(100, 110, ann('a', 20)), /annonces/);
  assert.deepEqual(cleanDeal(deal(100, 110, CAPOT)).points, null);
});

function play(rows, target = 1000) {
  const store = createStore(coinche, memoryStorage());
  const ids = ['Anne', 'Benoît', 'Chloé', 'David'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, { target });
  for (const [seat, ...args] of rows) store.addDeal(g.id, { ...deal(...args), takerId: ids[seat] });
  const { totals } = computeGame(coinche, store.game(g.id));
  return { store, g, ids, totals, end: gameEnding(coinche, store.game(g.id), totals, store.playerName) };
}

test('fin de partie : une équipe, les deux, égalité', () => {
  assert.equal(play([[0, 100, 110]], 500).end, null);
  assert.deepEqual(play([[0, 100, 110]], 200).end, { message: 'Anne et Chloé gagnent avec 210 points, contre 50.', canAdd: true });
  const both = play([[0, 100, 110], [1, 100, 110]], 250);
  assert.deepEqual(both.totals, { t1: 260, t2: 260 });
  assert.deepEqual(both.end, { message: 'Égalité à 260 points. Jouez une donne de plus pour vous départager.', canAdd: true });
  assert.match(play([[0, 100, 110], [1, 110, 110]], 250).end.message, /^Benoît et David gagnent avec 270 points, contre 260\.$/);
});

test('exactement 4 joueurs', () => {
  const store = createStore(coinche, memoryStorage());
  const ids = ['A', 'B', 'C'].map((n) => store.addPlayer(n).id);
  assert.throws(() => store.createGame(ids), /Choisis 4 joueurs\./);
});

test('sauvegarde et réimport avec des joueurs déjà connus', () => {
  const { store, totals } = play([[0, 100, 110, { belote: 't2' }], [3, 'capot', null, CAPOT]]);
  const to = createStore(coinche, memoryStorage());
  to.addPlayer('David');
  to.addPlayer('Anne');
  to.importData(store.exportData());
  assert.equal(to.players().length, 4);
  assert.deepEqual(computeGame(coinche, to.games()[0]).totals, totals);
  assert.equal(to.playerName(to.games()[0].deals[1].takerId), 'David');
});

test('statistiques : prises au preneur, victoire et capots à l\'équipe', () => {
  const { store, g } = play([[0, 100, 110], [0, 100, 70, { level: 2 }], [1, 120, null, CAPOT]]);
  store.finishGame(g.id);
  const st = Object.fromEntries(coincheStats(store.getState()).map((s) => [s.name, s]));
  const { id, ...anne } = st.Anne;
  assert.deepEqual(anne, {
    name: 'Anne', gamesPlayed: 1, gamesFinished: 1, gamesWon: 0,
    taken: 2, takenMade: 1, takenPct: 50, doubledMade: 0, doubledLost: 1, capots: 0, bestDeal: 210,
  });
  assert.deepEqual([st.David.gamesWon, st.David.taken, st.David.takenPct, st.David.capots, st.David.bestDeal], [1, 0, null, 1, 520]);
});

test('changer de preneur : le capot est redemandé si l\'équipe change', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const form = { takerId: 'a', pointsText: '', pointsSide: 't1', capot: true, capotMade: true };
  assert.deepEqual(changeTaker(form, 'c', ids), { ...form, takerId: 'c' });
  assert.deepEqual(changeTaker(form, 'b', ids), { ...form, takerId: 'b', pointsSide: 't2', capot: false, capotMade: null });
  assert.equal(changeTaker({ ...form, pointsText: '110' }, 'b', ids).pointsSide, 't1', 'points déjà saisis : ils restent à leur équipe');
  assert.equal(changeTaker({ ...form, takerId: null, pointsSide: null }, 'b', ids).capot, true, 'premier choix du preneur');
});
