import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame } from '../js/results.js';
import { harmoniesStats } from '../js/games/harmonies/stats.js';
import { harmonies } from '../js/games/harmonies/index.js';
import {
  DEFAULTS, describeOptions, emptySheet, rows, scoreDeal, validateDeal, validateOptions,
} from '../js/games/harmonies/scoring.js';

const opt = (side = 'A', more = {}) => ({ ...DEFAULTS, side, ...more });
const ALL = { spirits: true, sanctuaries: true, whispers: true };
const parts = (sheet, options = opt()) => scoreDeal({ ...emptySheet('a', options), ...sheet }, ['a', 'b'], options).parts;

test('paysages, selon la face', () => {
  assert.equal(parts({ trees: [1, 1, 0] }).trees, 4);
  assert.equal(parts({ trees: [1, 1, 1] }, opt('C')).trees, 11);
  assert.equal(parts({ trees: [1, 1, 1] }, opt('D')).trees, 15);
  assert.equal(parts({ mountains: [3, 0, 1] }).mountains, 10);
  assert.equal(parts({ mountains: [0, 1, 0] }, opt('D')).mountains, 3);
  assert.deepEqual(['A', 'B', 'C', 'D'].map((s) => parts({ fields: 2 }, opt(s)).fields), [10, 10, 10, 12]);
  assert.deepEqual(['A', 'B', 'C', 'D'].map((s) => parts({ buildings: 2 }, opt(s)).buildings), [10, 10, 16, 10]);
});

test('eau : rivière, ou îles sur la face B', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 9].map((water) => parts({ water }).water), [0, 0, 2, 5, 8, 11, 15, 19, 27]);
  assert.equal(parts({ water: 7 }, opt('D')).water, 19);
  assert.equal(parts({ water: 4 }, opt('B')).water, 20);
  assert.equal(emptySheet('a', opt('B')).water, 1);
});

const BOOKLET = { trees: [1, 1, 0], mountains: [3, 0, 1], fields: 2, buildings: 2, water: 7, animals: [5, 10, 4, 12, 16, 16] };
const total = (sheet, options) => scoreDeal({ ...emptySheet('a', options), ...sheet }, ['a', 'b'], options);
test('feuille complète du livret, puis avec un Esprit', () => {
  assert.deepEqual(total(BOOKLET, opt()).scores, { a: 116, b: 0 });
  assert.equal(total({ ...BOOKLET, spirit: 14 }, opt('A', { spirits: true })).total, 130);
});

test('Crescendo : sanctuaires et murmures, ignorés sans leur module', () => {
  const extra = { spirit: 14, sanctuaries: [4], whispers: { alone: 1, shared: 1 } };
  assert.equal(parts(extra, opt('C', ALL)).sanctuaries, 12);
  assert.equal(parts({ sanctuaries: [4, 0, 6] }, opt('C', ALL)).sanctuaries, 30);
  assert.equal(parts(extra, opt('C', ALL)).whispers, 7);
  assert.equal(total(extra, opt()).total, 0);
  assert.deepEqual(rows(opt()).map((r) => r.key), ['trees', 'mountains', 'fields', 'buildings', 'water', 'animals']);
  assert.deepEqual(rows(opt('B', ALL)).map((r) => r.key).slice(6), ['spirit', 'sanctuaries', 'whispers']);
});

test('feuille refusée', () => {
  const bad = (sheet, re, options = opt('A', ALL)) => assert.match(validateDeal({ ...emptySheet('a', options), ...sheet }, ['a', 'b'], options).join(' '), re);
  bad({ playerId: 'z' }, /Joueur inconnu/);
  bad({ trees: [1, -1, 0] }, /Arbres/);
  bad({ fields: 1.5 }, /Champs/);
  bad({ water: 0 }, /au moins une île/, opt('B'));
  bad({ animals: [5, null] }, /Cartes Animal/);
  bad({ sanctuaries: [7] }, /de 0 à 6/);
  bad({ cubes: -1 }, /cubes/);
  assert.equal(validateOptions(opt('E')), 'Choisis la face du plateau : A, B, C ou D.');
  assert.equal(describeOptions(opt('B', { spirits: true })), 'Face B · Esprits');
});

test('partie complète : départage, sauvegarde et réimport', () => {
  const store = createStore(harmonies, memoryStorage());
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, { side: 'B' });
  for (const [i, cubes] of [[0, 8], [1, 11]]) store.addDeal(g.id, { ...emptySheet(ids[i], g.options), fields: 2, cubes });
  store.finishGame(g.id);
  const to = createStore(harmonies, memoryStorage());
  to.addPlayer('Benoît');
  to.importData(store.exportData());
  const { ranking } = computeGame(harmonies, to.games()[0]);
  assert.deepEqual(ranking.map((r) => [to.playerName(r.id), r.total, r.rank]), [['Benoît', 15, 1], ['Anne', 15, 2]]);
});

test('statistiques : moyennes par ligne sur les parties où elle existait', () => {
  const store = createStore(harmonies, memoryStorage());
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const add = (g, i, more) => store.addDeal(g.id, { ...emptySheet(ids[i], g.options), ...more });
  const g1 = store.createGame(ids);
  add(g1, 0, { trees: [1, 0, 0], water: 6 });
  add(g1, 1, { fields: 2 });
  store.finishGame(g1.id);
  const g2 = store.createGame(ids, { side: 'B', spirits: true });
  add(g2, 0, { spirit: 14 });
  const [anne, benoit] = harmoniesStats(store.getState());
  assert.deepEqual([anne.name, anne.gamesPlayed, anne.gamesFinished, anne.gamesWon, anne.best, anne.average], ['Anne', 2, 1, 1, 19, 17.5]);
  assert.deepEqual([anne.parts.trees, anne.parts.water, anne.parts.spirit, anne.parts.sanctuaries], [0.5, 10, 14, null]);
  assert.deepEqual([benoit.gamesPlayed, benoit.best, benoit.average, benoit.parts.spirit], [2, 10, 10, null]);
});

test('réglages absents du stockage : complétés à l\'ouverture', () => {
  const storage = memoryStorage();
  const store = createStore(harmonies, storage);
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, { side: 'B' });
  const data = JSON.parse(storage.getItem(harmonies.storageKey));
  delete data.games[0].options;
  storage.setItem(harmonies.storageKey, JSON.stringify(data));
  assert.deepEqual(createStore(harmonies, storage).game(g.id).options, DEFAULTS);
});
