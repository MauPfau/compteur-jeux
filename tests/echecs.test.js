// Échecs : temps, coups et résultat, pendule, statistiques.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS, PRESETS, cadence, cleanDeal, cleanOptions, clockText, compute, describeOptions, gameState, homeText, liveText, mapDeal,
  outcome, timeOf, validateChange, validateDeal, validateNew, validateOptions,
} from '../js/games/echecs/state.js';
import { createStore, memoryStorage } from '../js/store.js';
import { createClock } from '../js/games/echecs/clock.js';
import { watchLeaving } from '../js/games/echecs/leave.js';
import { touchable } from '../js/games/echecs/touch.js';
import { echecs } from '../js/games/echecs/index.js';
import { chessStats } from '../js/games/echecs/stats.js';

const name = (id) => id.toUpperCase();
/** Texte attendu : espace insécable entre un nombre et son unité. */
const nb = (text) => text.replace(/(\d) (min|s)/g, '$1\u00a0$2');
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
    ['1 min', '1 min + 1 s', '2 min + 1 s', '3 min + 2 s', '5 min', '5 min + 3 s', '10 min', '10 min + 5 s', '15 min + 10 s', '30 min', '30 min + 20 s'].map(nb));
  assert.equal(cadence(DEFAULTS), nb('10 min'));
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
  assert.deepEqual(homeText(g, name), { title: 'B – A', detail: nb('3 min + 2 s · 1 coup'), status: 'Non terminée' });
  assert.equal(homeText(game([result('a', 'resign')], { finishedAt: 1 }), name).status, 'Victoire d\'A');
  assert.equal(homeText(game([result(null, 'other')], { finishedAt: 1 }), name).status, 'Nulle');
  assert.equal(homeText(game([], { finishedAt: 1 }), name).status, 'Terminée');
  const apart = { ...DEFAULTS, whiteId: 'b', separate: true, times: { a: { minutes: 10, increment: 0 }, b: { minutes: 3, increment: 2 } } };
  assert.equal(describeOptions(apart, game()), nb('3 min + 2 s contre 10 min'));
});
test('import : les joueurs d\'une action suivent leur identifiant', () => {
  const map = (id) => (id == null ? id : `${id}2`);
  assert.deepEqual(mapDeal(move('a', 1), map), move('a2', 1));
  assert.deepEqual(mapDeal(result('a', 'mate'), map), result('a2', 'mate'));
  assert.deepEqual(mapDeal(result(null, 'other'), map), result(null, 'other'));
});

/** Une partie dans un magasin en mémoire, avec une horloge à la main. */
function table(options = { minutes: 3, increment: 2 }) {
  const lab = { t: 1000 };
  lab.store = createStore(echecs, memoryStorage());
  [lab.a, lab.b] = ['Anne', 'Bob'].map((n) => lab.store.addPlayer(n).id);
  lab.g = lab.store.createGame([lab.a, lab.b], { whiteId: lab.b, ...options });
  lab.clock = createClock(lab.store, lab.g.id, { now: () => lab.t });
  lab.kinds = () => lab.store.game(lab.g.id).deals.map((d) => d.kind);
  return lab;
}

test('pendule : les Noirs lancent, chacun arrête son temps', () => {
  const lab = table();
  const { clock, a, b, kinds } = lab;
  assert.equal(clock.press(b), null);
  assert.equal(clock.press(a), 'start');
  assert.deepEqual(kinds(), [], 'lancer n\'écrit rien');
  lab.t += 5000;
  assert.equal(clock.press(a), null, 'ce n\'est pas son temps');
  assert.equal(clock.press(b), 'move');
  assert.equal(clock.press(b), null, 'second appui : ignoré');
  lab.t += 1500;
  assert.equal(clock.remaining(a), 178500);
  assert.equal(clock.remaining(b), 177000);
  clock.pause();
  clock.pause();
  assert.deepEqual(kinds(), ['move', 'think'], 'une seule réflexion');
  lab.t += 60000;
  assert.equal(clock.remaining(a), 178500, 'en pause, le temps ne descend plus');
  assert.equal(clock.press(a), null, 'en pause, une moitié ne fait rien');
  clock.start();
  lab.t += 500;
  assert.equal(clock.press(a), 'move');
  assert.equal(clock.remaining(a), 180000);
});
test('annuler un appui : l\'adversaire retrouve son temps, même après une pause', () => {
  const lab = table();
  const { clock, a, b, kinds } = lab;
  assert.equal(clock.undo(), null);
  clock.press(a);
  lab.t += 5000; clock.press(b);
  lab.t += 1500; clock.pause(); clock.start();
  lab.t += 1500;
  assert.equal(clock.undo(), b);
  assert.equal(clock.running(), false);
  assert.deepEqual(kinds(), ['think']);
  assert.equal(clock.remaining(b), 175000);
  assert.equal(clock.remaining(a), 180000);
  clock.start();
  lab.t += 1000;
  assert.equal(clock.press(b), 'move');
  assert.equal(clock.remaining(b), 176000);
});
test('annuler garde les corrections de temps', () => {
  const lab = table();
  const { clock, a, b, store, g, kinds } = lab;
  clock.press(a); lab.t += 1000; clock.press(b); clock.pause();
  store.addDeal(g.id, { kind: 'adjust', playerId: a, n: 60000 });
  clock.undo();
  assert.deepEqual(kinds(), ['think', 'adjust']);
  assert.equal(clock.remaining(a), 240000);
});
test('temps écoulé : vu par l\'affichage, ou par un appui arrivé trop tard', () => {
  const lab = table();
  const { clock, a, b, kinds } = lab;
  clock.press(a);
  lab.t += 179999; assert.equal(clock.tick(), false);
  lab.t += 5000; assert.equal(clock.tick(), true);
  assert.equal(clock.tick(), false, 'annoncé une seule fois');
  assert.deepEqual([clock.remaining(b), clock.running()], [0, false]);
  assert.equal(clock.start(), false, 'il faut d\'abord ajouter du temps');
  const late = table();
  late.clock.press(late.a);
  late.t += 180001;
  assert.equal(late.clock.press(late.b), 'flag');
  assert.deepEqual([late.clock.remaining(late.b), late.clock.running(), late.kinds()], [0, false, ['think']]);
  assert.deepEqual(kinds(), ['think']);
});
test('pas de dérive : les fractions de milliseconde ne se perdent pas', () => {
  const lab = table({ minutes: 60, increment: 0 });
  const { clock, a, b } = lab;
  const from = lab.t;
  clock.press(a);
  for (let i = 0; i < 200; i++) { lab.t += 333.3; clock.press(i % 2 ? a : b); }
  const spent = 2 * 3600000 - clock.remaining(a) - clock.remaining(b);
  assert.ok(Math.abs(spent - (lab.t - from)) < 1, `${spent}`);
});
test('partie terminée ou supprimée par une autre page : la pendule s\'arrête et le dit', () => {
  const lab = table();
  lab.clock.press(lab.a);
  lab.t += 1000;
  lab.store.deleteGame(lab.g.id);
  assert.throws(() => lab.clock.pause(), /introuvable/);
  assert.equal(lab.clock.running(), false);
});
test('une autre page a joué pendant la réflexion : ce temps ne compte pour personne', () => {
  const lab = table();
  const { clock, store, g, a, b, kinds } = lab;
  clock.press(a);
  lab.t += 5000;
  store.addDeal(g.id, move(b, 1000));
  clock.pause();
  assert.deepEqual(kinds(), ['move']);
});

test('deux pages lancées sur la même partie : le temps commun n\'est compté qu\'une fois', () => {
  const lab = table();
  const { clock, store, g, a, b, kinds } = lab;
  clock.press(a); lab.t += 1000; clock.press(b); clock.pause(); clock.start();
  const other = createClock(store, g.id, { now: () => lab.t });
  other.start();
  lab.t += 5000;
  clock.pause(); other.pause();
  assert.deepEqual(kinds(), ['move', 'think', 'think']);
  assert.equal(clock.remaining(a), 175000);
});
test('appui annulé par une autre page : la réflexion en cours n\'est comptée à personne', () => {
  const lab = table();
  const { clock, store, g, a, b, kinds } = lab;
  clock.press(a); lab.t += 1000; clock.press(b);
  lab.t += 5000;
  createClock(store, g.id, { now: () => lab.t }).undo();
  const before = [a, b].map((id) => createClock(store, g.id, { now: () => lab.t }).remaining(id));
  clock.pause();
  assert.deepEqual(kinds(), ['think']);
  assert.deepEqual([a, b].map((id) => clock.remaining(id)), before);
});

test('écran caché, fermé ou remplacé : la pendule en est prévenue, une seule fois', () => {
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  const win = new EventTarget();
  const root = { isConnected: true, parentNode: {} };
  const calls = [];
  let running = true;
  let changed;
  class Observer { constructor(fn) { changed = fn; } observe(node) { assert.equal(node, root.parentNode); } disconnect() { calls.push('fin'); } }
  watchLeaving(root, { running: () => running, onHide: () => calls.push('pause'), onLeave: (was) => calls.push(was) }, { doc, win, Observer });
  const visibility = (state) => { doc.visibilityState = state; doc.dispatchEvent(new Event('visibilitychange')); };
  visibility('visible'); assert.deepEqual(calls, []);
  visibility('hidden'); win.dispatchEvent(new Event('pagehide')); assert.deepEqual(calls, ['pause', 'pause']);
  running = false; visibility('hidden'); assert.equal(calls.length, 2, 'déjà en pause');
  changed(); assert.equal(calls.length, 2, 'toujours affiché');
  running = true; root.isConnected = false; changed();
  assert.deepEqual(calls.slice(2), ['fin', true]);
  visibility('hidden'); assert.equal(calls.length, 4, 'plus rien après le départ');
});

test('toucher : compté dès que le doigt se pose, une seule fois avec le clic qui suit', () => {
  let n = 0;
  let time = 0;
  const button = new EventTarget();
  touchable(button, () => { n++; }, { now: () => time });
  const fire = (type, props) => button.dispatchEvent(Object.assign(new Event(type), { button: 0, detail: 1, ...props }));
  fire('pointerdown'); assert.equal(n, 1);
  time += 200; fire('click'); assert.equal(n, 1);
  fire('pointerdown', { button: 2 }); assert.equal(n, 1);
  fire('click', { detail: 0 }); assert.equal(n, 2, 'clavier');
  time += 2000; fire('click'); assert.equal(n, 3, 'lecteur d\'écran');
});

test('statistiques : par couleur et par type de fin, parties terminées seulement', () => {
  const players = [{ id: 'a', name: 'Anne' }, { id: 'b', name: 'Bob' }, { id: 'c', name: 'Chloé' }];
  const games = [
    game([result('b', 'mate')], { finishedAt: 1 }),
    game([result('a', 'time')], { finishedAt: 1 }),
    game([result('b', 'resign')], { finishedAt: 1 }),
    game([result(null, 'stalemate')], { finishedAt: 1 }),
    game([], { finishedAt: 1 }), // terminée sans résultat (fichier importé) : ne compte que comme jouée
    game([result('b', 'mate')]), // rouverte
  ];
  const [bob, anne, chloe] = chessStats({ players, games });
  assert.deepEqual(bob, {
    id: 'b', name: 'Bob', gamesPlayed: 5,
    all: { won: 2, drawn: 1, lost: 1 }, white: { won: 2, drawn: 1, lost: 1 }, black: { won: 0, drawn: 0, lost: 0 },
    by: { mate: 1, resign: 1, time: 0 },
  });
  assert.deepEqual([anne.all, anne.black, anne.white], [{ won: 1, drawn: 1, lost: 2 }, { won: 1, drawn: 1, lost: 2 }, { won: 0, drawn: 0, lost: 0 }]);
  assert.equal(chloe.gamesPlayed, 0);
});

test('de la création à la revanche, puis sauvegarde réimportée à l\'identique', () => {
  const lab = table();
  const { store, g, a, b, clock } = lab;
  clock.press(a); lab.t += 3000; clock.press(b); lab.t += 2000; clock.pause();
  store.addDeal(g.id, { kind: 'result', winnerId: b, how: 'mate' });
  store.finishGame(g.id);
  const next = store.createGame(g.playerIds, { ...store.game(g.id).options, whiteId: a });
  assert.deepEqual([next.options.whiteId, next.options.minutes, next.options.increment], [a, 3, 2]);
  const copy = createStore(echecs, memoryStorage());
  copy.importData(store.exportData());
  assert.deepEqual(copy.games(), store.games());
});
test('import : joueurs déjà connus sous un autre identifiant', () => {
  const lab = table({ separate: true, minutes: 3, increment: 2, times: {} });
  const { store, g, a, b, clock } = lab;
  clock.press(a); lab.t += 3000; clock.press(b); clock.pause();
  store.addDeal(g.id, { kind: 'result', winnerId: a, how: 'time' });
  store.finishGame(g.id);
  const copy = createStore(echecs, memoryStorage());
  const [bob, anne] = ['bob', 'anne'].map((n) => copy.addPlayer(n).id);
  copy.importData(store.exportData());
  const s = gameState(copy.game(g.id));
  assert.deepEqual([s.whiteId, s.blackId, s.moves, s.result.winnerId], [bob, anne, { [anne]: 0, [bob]: 1 }, anne]);
  assert.deepEqual(Object.keys(copy.game(g.id).options.times).sort(), [bob, anne].sort());
});
test('sauvegarde abîmée : refusée, sans rien changer', () => {
  const { store } = table();
  const data = JSON.parse(store.exportData());
  const refused = (change) => {
    const copy = createStore(echecs, memoryStorage());
    assert.throws(() => copy.importData(JSON.stringify({ ...data, games: [{ ...data.games[0], ...change }] })), /^Error: Sauvegarde refusée/);
    assert.equal(copy.games().length, 0);
  };
  refused({ deals: [{ kind: 'move', playerId: 'z', spent: 1 }] });
  refused({ deals: [{ kind: 'result', winnerId: null, how: 'mate' }] });
  refused({ options: { ...data.games[0].options, minutes: 0 } });
  refused({ options: { ...data.games[0].options, separate: true, times: { x: 5 } } });
});
