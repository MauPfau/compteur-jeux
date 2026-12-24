import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { duel } from '../js/games/7wondersduel/index.js';
import { saveResult } from '../js/games/7wondersduel/deal.js';
import { resultText } from '../js/games/7wondersduel/result.js';
import { duelStats } from '../js/games/7wondersduel/stats.js';
import {
  DEFAULTS, cleanDeal, compute, emptyDeal, endsFor, rows, validateDeal,
} from '../js/games/7wondersduel/scoring.js';

const IDS = ['a', 'b'];
const ALL = { pantheon: true, agora: true };
const ANNE = { blue: 20, green: 8, yellow: 6, guilds: 7, temples: 2, wonders: 9, progress: 4, coins: 11, divinities: 9, senate: 3 };
const byPoints = (a, b = {}, military = { playerId: null, points: 0 }) => ({ ...emptyDeal(IDS), military, sheets: [{ ...emptyDeal(IDS).sheets[0], ...a }, { ...emptyDeal(IDS).sheets[1], ...b }] });
const supremacy = (end, winnerId) => ({ end, winnerId, sheets: null, military: null });
const result = (deal, options = DEFAULTS) => compute({ playerIds: IDS, options, deals: [cleanDeal(deal)], finishedAt: 1 });
const ranks = (deal, options) => result(deal, options).ranking.map((r) => [r.id, r.rank]);


test('points, avec puis sans extension', () => {
  const five = { playerId: 'a', points: 5 };
  assert.deepEqual(result(byPoints(ANNE, {}, five), ALL).totals, { a: 79, b: 0 });
  assert.deepEqual(result(byPoints(ANNE, {}, five)).totals, { a: 62, b: 0 });
  assert.deepEqual([0, 1, 2, 3].map((temples) => result(byPoints({ temples }), ALL).totals.a), [0, 5, 12, 21]);
  assert.deepEqual([2, 3, 11].map((coins) => result(byPoints({ coins })).totals.a), [0, 1, 3]);
});

test('égalité : le plus de points bleus, sinon victoire partagée', () => {
  assert.deepEqual(ranks(byPoints({ blue: 10, green: 5 }, { blue: 12, green: 3 })), [['b', 1], ['a', 2]]);
  assert.deepEqual(ranks(byPoints({ blue: 10 }, { blue: 10 })), [['a', 1], ['b', 1]]);
});

test('suprématie : un vainqueur, aucun point gardé', () => {
  assert.deepEqual(ranks(supremacy('science', 'b')), [['b', 1], ['a', 2]]);
  assert.deepEqual(cleanDeal({ ...byPoints(ANNE), end: 'military', winnerId: 'a' }), supremacy('military', 'a'));
  assert.equal(cleanDeal({ ...byPoints(ANNE), winnerId: 'a' }).winnerId, null);
});

test('lignes et fins selon les extensions', () => {
  assert.deepEqual(rows(DEFAULTS).map((r) => r.key), ['blue', 'green', 'yellow', 'guilds', 'wonders', 'progress', 'coins', 'military']);
  assert.deepEqual(rows(ALL).map((r) => r.key), ['blue', 'green', 'yellow', 'temples', 'wonders', 'progress', 'coins', 'military', 'divinities', 'senate']);
  assert.deepEqual(endsFor(DEFAULTS), ['points', 'military', 'science']);
  assert.deepEqual(endsFor(ALL), ['points', 'military', 'science', 'politics']);
});

test('feuille refusée', () => {
  const bad = (deal, re, options = ALL) => assert.match(validateDeal(cleanDeal(deal), IDS, options).join(' '), re);
  bad(byPoints({}), /Saisis les points/);
  bad(byPoints({ blue: NaN }), /Bleu : de 0 à 199/);
  bad(byPoints({ temples: 2 }, { temples: 2 }), /3 Grands Temples au plus à vous deux/);
  bad(byPoints({}, {}, { playerId: 'a', points: 3 }), /Militaire : 2, 5 ou 10/);
  bad(byPoints({}, {}, { playerId: null, points: 5 }), /Militaire/);
  bad(supremacy('science', null), /Indique qui a gagné/);
  bad(supremacy('politics', 'a'), /Fin de partie inconnue/, DEFAULTS);
  bad({ ...byPoints({}), sheets: [byPoints({}).sheets[0]] }, /Joueur inconnu/);
});

test('une seule feuille par partie, sauvegarde et réimport', () => {
  const store = createStore(duel, memoryStorage());
  const [anne, bob] = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const g = store.createGame([anne, bob], ALL);
  const base = emptyDeal([anne, bob]);
  store.addDeal(g.id, { ...base, military: { playerId: bob, points: 10 }, sheets: [{ ...base.sheets[0], blue: 9 }, base.sheets[1]] });
  assert.throws(() => store.addDeal(g.id, supremacy('science', anne)), /Le résultat est déjà enregistré\./);
  store.finishGame(g.id);
  store.reopenGame(g.id);
  assert.deepEqual(compute(store.game(g.id)).totals, { [anne]: 9, [bob]: 10 }, 'correction abandonnée : rien ne change');
  const [saved] = store.game(g.id).deals;
  store.updateDeal(g.id, saved.id, saved);
  store.finishGame(g.id);
  const g2 = store.createGame([anne, bob]);
  store.addDeal(g2.id, supremacy('military', bob));
  store.finishGame(g2.id);
  const to = createStore(duel, memoryStorage());
  const known = to.addPlayer('Benoît').id;
  to.importData(store.exportData());
  for (const game of to.games()) assert.equal(compute(game).ranking[0].id, known);
  assert.deepEqual(compute(to.game(g.id)).totals, { [anne]: 9, [known]: 10 });
});

test('statistiques : victoires par type, moyennes aux points seulement', () => {
  const store = createStore(duel, memoryStorage());
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const play = (deal) => { const g = store.createGame(ids); store.addDeal(g.id, deal); store.finishGame(g.id); };
  const base = emptyDeal(ids);
  play({ ...base, sheets: [{ ...base.sheets[0], blue: 30 }, { ...base.sheets[1], blue: 20 }] });
  play(supremacy('science', ids[0]));
  play(supremacy('military', ids[1]));
  const [anne, benoit] = duelStats(store.getState());
  assert.deepEqual([anne.name, anne.gamesPlayed, anne.gamesWon, anne.wins], ['Anne', 3, 2, { points: 1, military: 0, science: 1, politics: 0 }]);
  assert.deepEqual([anne.best, anne.average, anne.parts.blue, anne.parts.senate], [30, 30, 30, null]);
  assert.deepEqual([benoit.gamesWon, benoit.wins.military, benoit.best], [1, 1, 20]);
});

test('résultat en une phrase', () => {
  const game = (deal, options = ALL) => ({ playerIds: IDS, options, deals: deal ? [cleanDeal(deal)] : [], finishedAt: null });
  const name = (id) => ({ a: 'Anne', b: 'Benoît' })[id];
  assert.equal(resultText(game(null), name), null);
  assert.equal(resultText(game(byPoints({ blue: 30 }, { blue: 20 })), name), 'Anne gagne, 30 à 20.');
  assert.equal(resultText(game(byPoints({ blue: 10, green: 5 }, { blue: 12, green: 3 })), name), 'Benoît gagne, 15 à 15 : 12 points bleus contre 10.');
  assert.equal(resultText(game(byPoints({ blue: 10 }, { blue: 10 })), name), 'Victoire partagée, 10 à 10.');
  assert.equal(resultText(game(supremacy('politics', 'b')), name), 'Benoît gagne par suprématie politique.');
  assert.equal(duel.liveText(game(null), name), 'Anne contre Benoît');
});

test('corriger une partie terminée : elle le reste, et la partie en cours aussi', () => {
  const store = createStore(duel, memoryStorage());
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const done = store.createGame(ids).id;
  saveResult(store, done, null, supremacy('science', ids[0]));
  assert.ok(store.game(done).finishedAt);
  const live = store.createGame(ids).id;
  const [{ id }] = store.game(done).deals;

  saveResult(store, done, id, supremacy('military', ids[1]));
  assert.equal(compute(store.game(done)).ranking[0].id, ids[1]);
  assert.ok(store.game(done).finishedAt);
  assert.equal(store.currentGame().id, live);

  assert.throws(() => saveResult(store, done, id, supremacy('military', null)), /Indique qui a gagné/);
  assert.throws(() => saveResult(store, done, null, supremacy('science', ids[0])), /déjà enregistré/);
  assert.ok(store.game(done).finishedAt, 'un refus ne rouvre pas la partie');
  assert.equal(compute(store.game(done)).ranking[0].id, ids[1]);
  assert.equal(store.currentGame().id, live);
});
