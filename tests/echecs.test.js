// Échecs : temps, coups et résultat, pendule, statistiques.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS, PRESETS, cadence, cleanDeal, cleanOptions, clockText, compute, describeOptions, gameState, homeText, liveText, mapDeal,
  outcome, timeOf, validateChange, validateDeal, validateNew, validateOptions,
} from '../js/games/echecs/state.js';

const name = (id) => id.toUpperCase();
/** Partie en 3 min + 2 s ; b a les Blancs. */
const game = (deals = [], extra) => ({
  playerIds: ['a', 'b'], options: { ...DEFAULTS, whiteId: 'b', minutes: 3, increment: 2 }, finishedAt: null, deals, ...extra,
});
const move = (playerId, spent) => ({ kind: 'move', playerId, spent });
const think = (playerId, spent) => ({ kind: 'think', playerId, spent });
const adjust = (playerId, n) => ({ kind: 'adjust', playerId, n });
const result = (winnerId, how) => ({ kind: 'result', winnerId, how });

test('temps restant : départ, secondes ajoutées, réflexion et corrections', () => {
  const s = gameState(game([move('b', 5000), think('a', 4000), adjust('a', 60000)]));
  assert.deepEqual(s.remaining, { a: 236000, b: 177000 });
  assert.deepEqual(s.moves, { a: 0, b: 1 });
  assert.deepEqual([s.whiteId, s.blackId, s.turnId, s.started, s.flagId], ['b', 'a', 'a', true, null]);
});
test('avant le premier coup : trait aux Blancs, rien de commencé', () => {
  const s = gameState(game());
  assert.deepEqual([s.turnId, s.started], ['b', false]);
});
test('temps écoulé', () => {
  assert.equal(gameState(game([think('b', 180000)])).flagId, 'b');
  assert.equal(gameState(game([think('b', 180000), adjust('b', 60000)])).flagId, null);
});
test('affichage du temps : à la seconde, puis au dixième sous 20 secondes', () => {
  assert.deepEqual([600000, 599001, 598999, 20000, 19949, 50, 0, 3723000].map(clockText),
    ['10:00', '10:00', '9:59', '0:20', '0:20,0', '0:00,1', '0:00,0', '1:02:03']);
});
test('cadences proposées et texte', () => {
  assert.deepEqual(PRESETS.flatMap(([, list]) => list).map(([minutes, increment]) => cadence({ minutes, increment })),
    ['3 min + 2 s', '5 min', '5 min + 3 s', '10 min', '10 min + 5 s', '15 min + 10 s', '30 min', '30 min + 20 s']);
  assert.equal(cadence(DEFAULTS), '10 min');
});
test('réglages : bornes', () => {
  const problem = (o) => validateOptions({ ...DEFAULTS, ...o });
  for (const o of [{}, { minutes: 1 }, { minutes: 180, increment: 60 }]) assert.equal(problem(o), null);
  for (const minutes of [0, 181, 2.5, NaN]) assert.equal(problem({ minutes }), 'Le temps va de 1 à 180 minutes par joueur.');
  for (const increment of [-1, 61, NaN]) assert.equal(problem({ increment }), 'Les secondes par coup vont de 0 à 60.');
  assert.equal(problem({ separate: true, times: { a: { minutes: 0, increment: 0 } } }), 'Le temps va de 1 à 180 minutes par joueur.');
  assert.ok(problem({ separate: true, times: { a: null } }));
  assert.ok(problem({ times: null }));
  assert.ok(problem({ whiteId: 5 }));
});
test('réglages nettoyés : Blancs dans la partie, temps par joueur seulement s\'ils diffèrent', () => {
  const ids = ['a', 'b'];
  assert.equal(cleanOptions(DEFAULTS, ids).whiteId, 'a');
  assert.equal(cleanOptions({ ...DEFAULTS, whiteId: 'z' }, ids).whiteId, 'a');
  const times = { b: { minutes: 5, increment: 3 }, z: { minutes: 1, increment: 0 } };
  assert.deepEqual(cleanOptions({ ...DEFAULTS, times }, ids).times, {});
  assert.deepEqual(cleanOptions({ ...DEFAULTS, separate: true, times }, ids).times, { a: { minutes: 10, increment: 0 }, b: { minutes: 5, increment: 3 } });
  const mapped = cleanOptions({ ...DEFAULTS, whiteId: 'b', separate: true, times }, ['a', 'c'], (id) => (id === 'b' ? 'c' : id));
  assert.equal(mapped.whiteId, 'c');
  assert.deepEqual(timeOf(mapped, 'c'), { minutes: 5, increment: 3 });
});
test('actions refusées', () => {
  assert.equal(validateNew(move('a', 1), game()), 'Ce n\'est pas à ce joueur de jouer.');
  assert.equal(validateNew(think('a', 1), game()), 'Ce n\'est pas à ce joueur de jouer.');
  assert.equal(validateNew(move('b', 180000), game()), 'Le temps de ce joueur est écoulé.');
  assert.equal(validateNew(move('b', 179999), game()), null);
  assert.equal(validateNew(think('b', 180000), game()), null);
  assert.equal(validateNew(adjust('b', -180000), game()), 'Il doit rester du temps à ce joueur.');
  assert.equal(validateNew(adjust('a', -179000), game()), null);
  const bad = [move('z', 1), move('a', -1), move('a', 1.5), adjust('a', 0), result('z', 'mate'), result('a', 'agreement'), result(null, 'mate'), result('a', 'toString'), { kind: 'toString' }];
  for (const deal of bad) assert.equal(validateDeal(cleanDeal(deal), ['a', 'b']).length > 0, true, JSON.stringify(deal));
  for (const deal of [move('a', 0), result('a', 'time'), result(null, 'time'), result(null, 'stalemate')]) assert.deepEqual(validateDeal(deal, ['a', 'b']), []);
});
test('changer les réglages en cours de partie', () => {
  const g = game([move('b', 90000)]);
  assert.match(validateChange({ ...g.options, minutes: 1 }, g), /n'aurait plus de temps/);
  assert.equal(validateChange({ ...g.options, minutes: 5 }, g), null);
  assert.match(validateChange({ ...g.options, whiteId: 'a' }, g), /couleurs/);
  assert.equal(validateChange({ ...g.options, whiteId: 'a' }, game()), null);
  const flagged = game([think('b', 180000)]);
  assert.equal(validateChange({ ...flagged.options, minutes: 5 }, flagged), null, 'temps écoulé : une cadence plus longue le relance');
});
test('résultat : seulement une fois la partie terminée', () => {
  const won = game([move('b', 1000), result('b', 'mate')]);
  assert.equal(gameState(won).result, null);
  const end = { ...won, finishedAt: 1 };
  assert.deepEqual(gameState(end).result, { winnerId: 'b', how: 'mate' });
  assert.equal(outcome(end, name), 'B gagne par mat');
  assert.deepEqual(compute(end).ranking.map((r) => [r.id, r.rank]), [['b', 1], ['a', 2]]);
  const drawn = game([result(null, 'time')], { finishedAt: 1 });
  assert.equal(outcome(drawn, name), 'Partie nulle : temps écoulé, mat impossible');
  assert.deepEqual(compute(drawn).ranking.map((r) => r.rank), [1, 1]);
  assert.equal(outcome(game([], { finishedAt: 1 }), name), null);
});
test('textes de l\'accueil', () => {
  const g = game([move('b', 5000), move('a', 1000)]);
  assert.equal(liveText(g, name), 'B 2:57 · A 3:01');
  assert.deepEqual(homeText(g, name), { title: 'B – A', detail: '3 min + 2 s · 1 coup', status: 'Non terminée' });
  assert.equal(homeText(game([result('a', 'resign')], { finishedAt: 1 }), name).status, 'Victoire d\'A');
  assert.equal(homeText(game([result(null, 'other')], { finishedAt: 1 }), name).status, 'Nulle');
  assert.equal(homeText(game([], { finishedAt: 1 }), name).status, 'Terminée');
  const apart = { ...DEFAULTS, whiteId: 'b', separate: true, times: { a: { minutes: 10, increment: 0 }, b: { minutes: 3, increment: 2 } } };
  assert.equal(describeOptions(apart, game()), '3 min + 2 s contre 10 min');
});
test('import : les joueurs d\'une action suivent leur identifiant', () => {
  const map = (id) => (id == null ? id : `${id}2`);
  assert.deepEqual(mapDeal(move('a', 1), map), move('a2', 1));
  assert.deepEqual(mapDeal(result('a', 'mate'), map), result('a2', 'mate'));
  assert.deepEqual(mapDeal(result(null, 'other'), map), result(null, 'other'));
});
