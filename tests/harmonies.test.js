import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame } from '../js/results.js';
import { harmoniesStats } from '../js/games/harmonies/stats.js';
import { harmonies } from '../js/games/harmonies/index.js';
import { mergeCategory, readCategory, resume } from '../js/games/harmonies/entry.js';
import { SYMBOLS } from '../js/games/harmonies/symbols.js';
import {
  DEFAULTS, describeOptions, emptySheet, isComplete, isCounted, nextCategory, progress, rows, scoreDeal, toPoints, validateDeal,
  sheetColumns, validateOptions, valueOf, withValue,
} from '../js/games/harmonies/scoring.js';

const opt = (side = 'A', more = {}) => ({ ...DEFAULTS, side, ...more });
const ALL = { spirits: true, sanctuaries: true, whispers: true };
/** Feuille vierge de l'ancienne forme : des éléments comptés, pas des points. */
const oldSheet = (playerId, options) => ({
  playerId, trees: [0, 0, 0], mountains: [0, 0, 0], fields: 0, buildings: 0, water: options.side === 'B' ? 1 : 0,
  animals: [], spirit: 0, sanctuaries: [], whispers: { alone: 0, shared: 0 }, cubes: null,
});
const parts = (sheet, options = opt()) => scoreDeal({ ...oldSheet('a', options), ...sheet }, ['a', 'b'], options).parts;

test('anciennes feuilles : paysages, selon la face', () => {
  assert.equal(parts({ trees: [1, 1, 0] }).trees, 4);
  assert.equal(parts({ trees: [1, 1, 1] }, opt('C')).trees, 11);
  assert.equal(parts({ trees: [1, 1, 1] }, opt('D')).trees, 15);
  assert.equal(parts({ mountains: [3, 0, 1] }).mountains, 10);
  assert.equal(parts({ mountains: [0, 1, 0] }, opt('D')).mountains, 3);
  assert.deepEqual(['A', 'B', 'C', 'D'].map((s) => parts({ fields: 2 }, opt(s)).fields), [10, 10, 10, 12]);
  assert.deepEqual(['A', 'B', 'C', 'D'].map((s) => parts({ buildings: 2 }, opt(s)).buildings), [10, 10, 16, 10]);
});

test('anciennes feuilles : eau, rivière, ou îles sur la face B', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 9].map((water) => parts({ water }).water), [0, 0, 2, 5, 8, 11, 15, 19, 27]);
  assert.equal(parts({ water: 7 }, opt('D')).water, 19);
  assert.equal(parts({ water: 4 }, opt('B')).water, 20);
});

const BOOKLET = { trees: [1, 1, 0], mountains: [3, 0, 1], fields: 2, buildings: 2, water: 7, animals: [5, 10, 4, 12, 16, 16] };
const total = (sheet, options) => scoreDeal({ ...oldSheet('a', options), ...sheet }, ['a', 'b'], options);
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
  assert.deepEqual(rows(opt('B', ALL)).map((r) => r.key).slice(6), ['sanctuaries', 'spirit', 'whispers']);
});

test('ancienne feuille refusée', () => {
  const bad = (sheet, re, options = opt('A', ALL)) => assert.match(validateDeal({ ...oldSheet('a', options), ...sheet }, ['a', 'b'], options).join(' '), re);
  bad({ playerId: 'z' }, /Joueur inconnu/);
  bad({ trees: [1, -1, 0] }, /Arbres/);
  bad({ fields: 1.5 }, /Champs/);
  bad({ water: 0 }, /au moins une île/, opt('B'));
  bad({ animals: [5, null] }, /Cartes Animal/);
  bad({ sanctuaries: [7] }, /de 0 à 6/);
  bad({ cubes: -1 }, /cubes/);
  assert.equal(validateOptions(opt('E')), 'Choisis la face du plateau : A, B, C ou D.');
  assert.equal(describeOptions(opt('B', { spirits: true })), 'Face B (Les îles) · Esprits');
  assert.equal(validateOptions(DEFAULTS), null);
  assert.equal(DEFAULTS.side, null);
  assert.equal(describeOptions({ ...DEFAULTS, spirits: true }), 'Esprits');
  assert.equal(describeOptions(DEFAULTS), null);
});

test('partie complète : départage, sauvegarde et réimport', () => {
  const store = createStore(harmonies, memoryStorage());
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, { side: 'B' });
  for (const [i, cubes] of [[0, 8], [1, 11]]) store.addDeal(g.id, { ...oldSheet(ids[i], g.options), fields: 2, cubes });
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
  const add = (g, i, more) => store.addDeal(g.id, { ...oldSheet(ids[i], g.options), ...more });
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

const KEYS = ['trees', 'mountains', 'fields', 'buildings', 'water', 'animals', 'sanctuaries', 'spirit', 'whispers'];
const FIXTURE = readFileSync(new URL('./fixtures/harmonies-v1.json', import.meta.url), 'utf8');
function openFixture() {
  const storage = memoryStorage();
  const store = createStore(harmonies, storage);
  store.importData(FIXTURE);
  const anne = store.players().find((p) => p.name === 'Anne').id;
  return { storage, store, anne, games: [...store.games()].reverse() };
}

test('parties de la version précédente : mêmes scores, sans rien écrire', () => {
  const { storage, anne } = openFixture();
  const writes = [];
  const watched = { ...storage, setItem: (...args) => { writes.push(args); storage.setItem(...args); } };
  const store = createStore(harmonies, watched);
  const games = [...store.games()].reverse();
  assert.deepEqual(games.map((g) => computeGame(harmonies, g).totals[anne]), [118, 130, 124, 125, 72]);
  const { parts: d } = computeGame(harmonies, games[3]).deals[0].result;
  assert.deepEqual(KEYS.map((key) => d[key]), [17, 7, 12, 10, 8, 25, 27, 10, 9]);
  assert.equal(describeOptions(games[1].options), 'Face B (Les îles) · Esprits · Sanctuaires · Murmures');
  harmoniesStats(store.getState());
  assert.deepEqual(writes, []);
});

test('partie commencée avec la version précédente : le décompte reprend, les points restent', () => {
  const { store, anne, games } = openFixture();
  const g = games[4];
  assert.equal(nextCategory(g), 'trees');
  store.updateSheets(g.id, (sheet, id) => {
    const now = sheet ? toPoints(sheet, g.options) : emptySheet(id);
    return withValue(now, 'trees', id === anne ? valueOf(now, 'trees') : 4);
  });
  const after = store.game(g.id);
  assert.equal(computeGame(harmonies, after).totals[anne], 72);
  assert.equal(isCounted(after, 'trees'), true);
  assert.equal(nextCategory(after), 'mountains');
  assert.equal(nextCategory(after, 'water'), 'animals');
  assert.equal(nextCategory(after, 'animals'), null);
});

// La feuille photographiée par le propriétaire (2026-12-26).
const PHOTO = { ...DEFAULTS, sanctuaries: true, whispers: true };
const photoSheet = ([trees, mountains, fields, buildings, water], animals, sanctuary, whispers) => ({
  ...emptySheet('a'), points: { trees, mountains, fields, buildings, water, spirit: null, whispers }, animals, sanctuaries: [sanctuary],
});
const SHEETS = [
  photoSheet([18, 7, 0, 0, 5], [16, 13, 16, 15, 2], 15, 4),
  photoSheet([2, 10, 5, 10, 11], [15, 12, 4], 12, 16),
  photoSheet([9, 6, 15, 10, 8], [13, 12, 13, 12], 15, 4),
];

test('feuille du jeu remplie en points : 111, 97 et 117', () => {
  assert.deepEqual(SHEETS.map((s) => scoreDeal(s, ['a', 'b'], PHOTO).total), [111, 97, 117]);
  assert.ok(SHEETS.every((s) => isComplete(s, PHOTO)), 'l\'Esprit ne manque pas sans son module');
  assert.equal(isComplete(SHEETS[0], { ...PHOTO, spirits: true }), false);
});

test('pas encore compté n\'est pas zéro', () => {
  const blank = scoreDeal(emptySheet('a'), ['a', 'b'], DEFAULTS);
  assert.deepEqual([blank.total, blank.parts.trees, blank.parts.animals], [0, null, null]);
  assert.equal(isComplete(emptySheet('a'), DEFAULTS), false);
  const zero = KEYS.reduce((s, key) => withValue(s, key, ['animals', 'sanctuaries'].includes(key) ? [] : 0), emptySheet('a'));
  assert.equal(isComplete(zero, opt('A', ALL)), true);
  assert.equal(scoreDeal(zero, ['a', 'b'], opt('A', ALL)).parts.animals, 0);
  assert.equal(withValue({ ...zero, cubes: 6 }, 'trees', 3).cubes, 6);
});

test('feuille en points refusée', () => {
  const bad = (key, value, re) => assert.match(validateDeal(withValue(emptySheet('a'), key, value), ['a', 'b'], PHOTO).join(' '), re);
  for (const n of [201, 1.5, -1, '4']) bad('trees', n, /Arbres/);
  bad('animals', [100], /Animaux/);
  bad('sanctuaries', [null], /Sanctuaires/);
  assert.match(validateDeal(emptySheet('z'), ['a', 'b'], PHOTO).join(' '), /Joueur inconnu/);
  assert.deepEqual(validateDeal(emptySheet('a'), ['a', 'b'], PHOTO), []);
});

test('décompte en cours : avancement, sauvegarde et réimport', () => {
  const store = createStore(harmonies, memoryStorage());
  const ids = ['Anne', 'Benoît'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, PHOTO);
  assert.deepEqual(progress(store.game(g.id)), { label: 'Catégories comptées', done: 0, total: 8 });
  store.updateSheets(g.id, (sheet, id) => withValue(emptySheet(id), 'trees', id === ids[0] ? 5 : null));
  assert.equal(progress(store.game(g.id)).done, 0, 'il manque Benoît');
  store.updateSheets(g.id, (sheet) => withValue(sheet, 'trees', 5));
  assert.equal(progress(store.game(g.id)).done, 1);
  const to = createStore(harmonies, memoryStorage());
  to.importData(store.exportData());
  assert.deepEqual(to.games()[0].deals, store.game(g.id).deals);
  assert.throws(() => store.finishGame(g.id), /Il manque des feuilles/);
});

test('saisie des points : une case vide n\'est pas un zéro', () => {
  assert.equal(readCategory('trees', '18', true), 18);
  assert.equal(readCategory('trees', ' 0 ', true), 0);
  assert.equal(readCategory('trees', '', true), null);
  for (const text of ['1o', '201', '-1']) assert.throws(() => readCategory('trees', text, true), /Arbres : un nombre entier de 0 à 200/);
});

test('saisie des cartes : les cases vides sont ignorées, « aucune » demande une validation', () => {
  assert.deepEqual(readCategory('animals', ['16', '', '13'], true), [16, 13]);
  for (const text of ['100', '1o']) assert.throws(() => readCategory('animals', [text], true), /Animaux : de 0 à 99 points par carte/);
  assert.deepEqual(readCategory('animals', [''], true), []);
  assert.equal(readCategory('animals', [''], false), null);
});

test('écran quitté : ce qui n\'a pas été touché garde la valeur enregistrée entre-temps par une autre page', () => {
  for (const validated of [true, false]) {
    assert.equal(mergeCategory('trees', { shown: '', typed: '', current: 10, validated }), 10);
    assert.equal(mergeCategory('trees', { shown: '5', typed: '5', current: 8, validated }), 8);
    assert.equal(mergeCategory('trees', { shown: '5', typed: '5', current: null, validated }), null, 'vidée par l\'autre page');
    assert.deepEqual(mergeCategory('animals', { shown: [''], typed: ['', ''], current: [10], validated }), [10]);
    assert.deepEqual(mergeCategory('animals', { shown: ['4'], typed: ['4', ''], current: [4, 9], validated }), [4, 9]);
  }
});

test('écran quitté : ce qui a été changé est gardé, et des cartes effacées ne deviennent zéro que validées', () => {
  assert.equal(mergeCategory('trees', { shown: '', typed: '7', current: 10, validated: false }), 7);
  assert.equal(mergeCategory('trees', { shown: '5', typed: '', current: 5, validated: true }), null);
  assert.deepEqual(mergeCategory('animals', { shown: ['5'], typed: [''], current: [5], validated: true }), []);
  assert.equal(mergeCategory('animals', { shown: ['5'], typed: [''], current: [5], validated: false }), null);
  assert.deepEqual(mergeCategory('animals', { shown: [''], typed: [''], current: [], validated: false }), [], 'aucune carte, déjà validé');
  assert.deepEqual(mergeCategory('animals', { shown: [''], typed: [''], current: null, validated: true }), []);
  assert.equal(mergeCategory('animals', { shown: [''], typed: [''], current: null, validated: false }), null);
  assert.throws(() => mergeCategory('trees', { shown: '', typed: '1o', current: 3, validated: false }), /Arbres/);
});

test('bouton pour commencer ou continuer le décompte', () => {
  const store = createStore(harmonies, memoryStorage());
  const g = store.createGame(['Anne', 'Benoît'].map((n) => store.addPlayer(n).id));
  assert.equal(resume(store.game(g.id)), 'Commencer le décompte');
  store.updateSheets(g.id, (sheet, id) => emptySheet(id));
  assert.equal(resume(store.game(g.id)), 'Commencer le décompte', 'des feuilles vides ne sont pas un début');
  store.updateSheets(g.id, (sheet, id) => withValue(sheet, 'trees', id === g.playerIds[0] ? 0 : null));
  assert.equal(resume(store.game(g.id)), 'Continuer : Arbres', 'un seul joueur compté');
  store.updateSheets(g.id, (sheet, id) => withValue(emptySheet(id), 'trees', 0));
  assert.equal(resume(store.game(g.id)), 'Continuer : Montagnes');
});

const values = (column) => column.boxes.map((b) => `${b.key} ${b.value}`);

test('feuille du jeu : trois colonnes et leurs sous-totaux', () => {
  const columns = sheetColumns(SHEETS[0], PHOTO);
  assert.deepEqual(columns.map((c) => c.subtotal), [30, 62, 19]);
  assert.deepEqual(values(columns[0]), ['trees 18', 'mountains 7', 'fields 0', 'buildings 0', 'water 5']);
  assert.deepEqual(columns[1].boxes.map((b) => b.value), [16, 13, 16, 15, 2]);
  assert.deepEqual(values(columns[2]), ['sanctuaries 15', 'whispers 4']);
});

test('feuille du jeu : sans extension, pas commencée, sans carte', () => {
  const blank = sheetColumns(null, DEFAULTS);
  assert.equal(blank.length, 2);
  assert.deepEqual(values(blank[0]), ['trees null', 'mountains null', 'fields null', 'buildings null', 'water null']);
  assert.deepEqual(values(blank[1]), ['animals null']);
  assert.deepEqual(values(sheetColumns(withValue(emptySheet('a'), 'animals', []), DEFAULTS)[1]), ['animals 0']);
});

test('feuille du jeu : une ancienne partie s\'y lit en points', () => {
  const { games } = openFixture();
  const columns = sheetColumns(games[3].deals[0], games[3].options);
  assert.deepEqual(values(columns[2]), ['sanctuaries 15', 'sanctuaries 12', 'spirit 10', 'whispers 9']);
  assert.deepEqual(columns.map((c) => c.subtotal), [54, 25, 46]);
});

test('un symbole par catégorie', () => {
  assert.deepEqual(Object.keys(SYMBOLS).sort(), [...KEYS].sort());
});
