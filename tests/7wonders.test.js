import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS, describeOptions, emptySheet, fieldValue, rows, sciencePoints, scoreDeal, validateDeal, validateOptions,
} from '../js/games/7wonders/scoring.js';

const ALL = { leaders: true, cities: true, armada: true };
const score = (sheet, options = DEFAULTS) => scoreDeal({ ...emptySheet('a'), ...sheet }, ['a', 'b', 'c'], options);

test('science : carrés, séries et symboles au choix', () => {
  const cases = [[[0, 0, 0], 0, 0], [[3, 0, 0], 0, 9], [[1, 1, 1], 0, 10], [[2, 2, 2], 0, 26], [[2, 1, 1], 1, 18], [[1, 1, 0], 1, 10], [[0, 0, 0], 3, 10], [[4, 1, 0], 1, 26]];
  for (const [science, wild, points] of cases) assert.equal(sciencePoints(science, wild), points, `${science} + ${wild}`);
});

test('Aristote : 10 par série, et peut changer le meilleur choix', () => {
  assert.equal(sciencePoints([2, 2, 2], 0, 10), 32);
  assert.equal(sciencePoints([4, 1, 0], 1, 10), 28);
  assert.equal(score({ science: [1, 1, 1], aristotle: true }, ALL).parts.science, 13);
  assert.equal(score({ science: [1, 1, 1], aristotle: true }).parts.science, 10);
});

test('trésor, dettes et combats', () => {
  assert.equal(score({ coins: 11 }).parts.treasury, 3);
  assert.equal(score({ coins: 11, debts: 2 }, ALL).parts.treasury, 1);
  assert.equal(score({ coins: 11, debts: 2 }).parts.treasury, 3);
  assert.equal(score({ warWon: 14, warLost: 2 }).parts.military, 12);
  assert.equal(score({ navalWon: 3, navalLost: 5 }, ALL).parts.naval, -2);
  assert.deepEqual(score({ warLost: 6 }).scores, { a: -6, b: 0, c: 0 });
});

test('feuille complète, avec puis sans extension', () => {
  const sheet = { wonder: 10, coins: 11, debts: 2, warWon: 14, warLost: 2, blue: 20, yellow: 6, science: [2, 1, 1], wild: 1, purple: 8, leaders: 9, black: 7, navalWon: 8, navalLost: 1, docks: 10, islands: 5 };
  assert.equal(score(sheet, ALL).total, 113);
  assert.equal(score(sheet).total, 77);
});

test('lignes selon les extensions', () => {
  const base = ['wonder', 'treasury', 'military', 'blue', 'yellow', 'science', 'purple'];
  assert.deepEqual(rows(DEFAULTS).map((r) => r.key), base);
  assert.deepEqual(rows(ALL).map((r) => r.key), [...base, 'leaders', 'black', 'naval', 'docks', 'islands']);
  assert.equal(describeOptions(DEFAULTS), 'Jeu de base');
  assert.equal(describeOptions(ALL), 'Leaders · Cities · Armada');
  assert.equal(validateOptions({ ...ALL, cities: 1 }), 'Réglage inconnu.');
});

test('champ vide = 0, champ illisible refusé', () => {
  assert.deepEqual(['', '  ', '12'].map(fieldValue), [0, 0, 12]);
  assert.ok(Number.isNaN(fieldValue('1o')));
  const bad = (sheet, re) => assert.match(validateDeal({ ...emptySheet('a'), ...sheet }, ['a', 'b', 'c']).join(' '), re);
  bad({ playerId: 'z' }, /Joueur inconnu/);
  bad({ wonder: NaN }, /Merveille : de 0 à 199/);
  bad({ coins: 200 }, /Pièces : de 0 à 199/);
  bad({ science: [1, 13, 0] }, /Science : de 0 à 12/);
  bad({ aristotle: 'oui' }, /Aristote/);
});
