// Magic : actions, état d'une partie, appuis, places, statistiques et fin de partie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS, cleanDeal, cleanOptions, compute, describeAction, describeOptions, gameState, liveText, mapDeal, outReason,
  sameTarget, validateDeal, validateNew, validateOptions,
} from '../js/games/magic/state.js';
import { createStore, memoryStorage } from '../js/store.js';
import { magic } from '../js/games/magic/index.js';
import { pressable } from '../js/games/magic/press.js';
import { seats } from '../js/games/magic/seats.js';
import { createTapper } from '../js/games/magic/tap.js';
import { finishWith, isOutside, roll } from '../js/games/magic/tools.js';
import { magicStats } from '../js/games/magic/stats.js';

const name = (id) => id.toUpperCase();
/** Partie à trois ; B joue avec deux commandants. */
const game = (deals, extra) => ({
  playerIds: ['a', 'b', 'c'], options: { ...DEFAULTS, partners: { b: true } }, finishedAt: null, deals, ...extra,
});
const of = (g, id) => gameState(g).players.find((p) => p.id === id);
test('vie, poison et blessures', () => {
  const g = game([
    { kind: 'life', playerId: 'a', n: -5 }, { kind: 'poison', playerId: 'a', n: 3 },
    { kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 7 }, { kind: 'damage', playerId: 'a', fromId: 'b', slot: 1, n: 2 },
    { kind: 'cast', playerId: 'b', slot: 1, n: 1 },
  ]);
  assert.deepEqual(of(g, 'a'), { id: 'a', life: 26, poison: 3, casts: [0, 0], damage: { b: [7, 2] }, out: false });
  assert.deepEqual(of(g, 'b').casts, [0, 1]);
});
test('raison d\'élimination, sans jamais éliminer seule', () => {
  const reason = (...a) => outReason(of(game(a), 'a'), name);
  assert.equal(reason({ kind: 'life', playerId: 'a', n: -39 }), null);
  assert.equal(reason({ kind: 'life', playerId: 'a', n: -40 }), '0 point de vie');
  assert.equal(reason({ kind: 'life', playerId: 'a', n: -43 }), '−3 points de vie');
  assert.equal(reason({ kind: 'poison', playerId: 'a', n: 10 }), '10 poisons');
  assert.equal(reason({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 21 }), '21 blessures du commandant de B');
  assert.equal(reason({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 11 }, { kind: 'damage', playerId: 'a', fromId: 'b', slot: 1, n: 10 }), null, 'deux commandants comptés à part');
  assert.equal(of(game([{ kind: 'life', playerId: 'a', n: -40 }]), 'a').out, false);
});
test('actions refusées', () => {
  const ids = ['a', 'b'];
  const ok = (d, o = DEFAULTS) => validateDeal(cleanDeal(d), ids, o).length === 0;
  assert.ok(ok({ kind: 'life', playerId: 'a', n: -1 }));
  for (const d of [{ kind: 'life', playerId: 'z', n: 1 }, { kind: 'life', playerId: 'a', n: 0 }, { kind: 'life', playerId: 'a', n: 1.5 },
    { kind: 'poison', playerId: 'a', n: 1000 }, { kind: 'autre' }, { kind: 'cast', playerId: 'a', slot: 1, n: 1 },
    { kind: 'winner', winnerIds: [] }, { kind: 'winner', winnerIds: ['a', 'a'] }]) assert.ok(!ok(d), JSON.stringify(d));
  assert.ok(!ok({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 1 }, { ...DEFAULTS, mode: 'classic', life: 20 }));
});
test('éliminer deux fois, ou faire revenir un joueur présent : refusé', () => {
  const out = { kind: 'out', playerId: 'a' };
  assert.equal(validateNew(out, game([])), null);
  assert.ok(validateNew(out, game([out])));
  assert.ok(validateNew({ kind: 'back', playerId: 'a' }, game([])));
});
test('classement : gagnant, présents, puis du dernier au premier éliminé', () => {
  const actions = [{ kind: 'out', playerId: 'b' }, { kind: 'out', playerId: 'a' }, { kind: 'winner', winnerIds: ['c'] }];
  assert.deepEqual(compute(game(actions, { finishedAt: 1 })).ranking.map((r) => [r.id, r.rank]), [['c', 1], ['a', 2], ['b', 3]]);
  const draw = game([{ kind: 'winner', winnerIds: ['a', 'b', 'c'] }], { finishedAt: 1 });
  assert.deepEqual(compute(draw).ranking.map((r) => r.rank), [1, 1, 1]);
});
test('partie rouverte : l\'ancien gagnant ne compte plus', () => {
  const g = game([{ kind: 'winner', winnerIds: ['a'] }, { kind: 'life', playerId: 'a', n: -1 }]);
  assert.deepEqual(gameState(g).winnerIds, []);
  assert.deepEqual(compute(g).ranking.map((r) => r.id), ['b', 'c', 'a']);
});
test('textes', () => {
  assert.equal(liveText(game([{ kind: 'life', playerId: 'a', n: -6 }, { kind: 'out', playerId: 'b' }]), name), 'A 34 · B hors jeu · C 40');
  assert.equal(describeAction({ kind: 'life', playerId: 'a', n: -5 }, name), 'A : −5 points de vie');
  assert.equal(describeAction({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 7 }, name), 'A : +7 blessures du commandant de B');
  assert.equal(describeOptions(DEFAULTS), 'Commander · 40 points de vie');
});
test('import : tous les joueurs cités sont remplacés', () => {
  const up = (id) => id.toUpperCase();
  assert.deepEqual(mapDeal({ kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 1 }, up), { kind: 'damage', playerId: 'A', fromId: 'B', slot: 0, n: 1 });
  assert.deepEqual(mapDeal({ kind: 'winner', winnerIds: ['a', 'b'] }, up), { kind: 'winner', winnerIds: ['A', 'B'] });
  assert.deepEqual(cleanOptions({ ...DEFAULTS, decks: { a: ' Elfes ', b: ' ' }, partners: { a: true, z: true } }, ['A', 'B'], up),
    { mode: 'commander', life: 40, decks: { A: 'Elfes' }, partners: { A: true } });
});
test('réglages refusés', () => {
  assert.equal(validateOptions(DEFAULTS), null);
  for (const bad of [{ mode: 'autre' }, { life: 0 }, { life: 1000 }, { life: NaN }, { life: 20.5 }, { decks: { a: 'x'.repeat(31) } },
    { decks: { a: 3 } }, { decks: null }, { partners: 'oui' }]) assert.ok(validateOptions({ ...DEFAULTS, ...bad }), JSON.stringify(bad));
});
test('en Classique, pas de second commandant', () => {
  assert.deepEqual(cleanOptions({ mode: 'classic', life: 20, decks: {}, partners: { a: true } }, ['a']).partners, {});
});
test('même cible : même action, même joueur, même commandant', () => {
  const hit = { kind: 'damage', playerId: 'a', fromId: 'b', slot: 0, n: 1 };
  assert.ok(sameTarget(hit, { ...hit, n: 5 }));
  assert.ok(!sameTarget(hit, { ...hit, slot: 1 }));
  assert.ok(!sameTarget(hit, { ...hit, fromId: 'c' }));
  assert.ok(!sameTarget({ kind: 'out', playerId: 'a' }, { kind: 'out', playerId: 'a' }));
});

test('statistiques : match nul sans gagnant, decks regroupés', () => {
  const g = (createdAt, winnerIds, deck, extra = {}) => game([{ kind: 'winner', winnerIds }],
    { createdAt, finishedAt: 1, options: { ...DEFAULTS, decks: { a: deck } }, ...extra });
  const state = { players: ['a', 'b', 'c'].map((id) => ({ id, name: id })), games: [
    g(1, ['a'], 'elfes'), g(2, ['a', 'b'], 'Elfes'), g(3, ['b'], 'Gobelins'), g(4, ['a'], 'Elfes', { finishedAt: null }),
  ] };
  const a = magicStats(state).find((s) => s.id === 'a');
  assert.equal(a.gamesPlayed, 4);
  assert.equal(a.gamesFinished, 3);
  assert.deepEqual(a.wins, { commander: 1, classic: 0 });
  assert.deepEqual(a.decks, [{ name: 'Elfes', played: 2, won: 1 }, { name: 'Gobelins', played: 1, won: 0 }]);
});

/** Partie à deux dans un vrai magasin, avec une horloge réglable. */
function play() {
  const store = createStore(magic, memoryStorage());
  const [a, b] = ['A', 'B'].map((n) => store.addPlayer(n).id);
  return { store, a, b, g: store.createGame([a, b]), clock: { t: 0 } };
}
const life = (playerId, n) => ({ kind: 'life', playerId, n });
test('appuis rapprochés : un seul changement', () => {
  const { store, g, a, b, clock } = play();
  const t = createTapper(store, g.id, { now: () => clock.t });
  t.tap(life(a, -1)); clock.t = 1500; t.tap(life(a, -1)); clock.t = 3000;
  assert.equal(t.tap(life(a, -10)), -12);
  assert.deepEqual(store.game(g.id).deals.map((d) => d.n), [-12]);
  t.tap(life(b, -1)); t.tap(life(a, -1)); clock.t = 6000; t.tap(life(a, -1));
  assert.deepEqual(store.game(g.id).deals.map((d) => [d.playerId, d.n]), [[b, -1], [a, -13], [a, -1]]);
});
test('erreur corrigée aussitôt : rien dans le journal', () => {
  const { store, g, a, clock } = play();
  const t = createTapper(store, g.id, { now: () => clock.t });
  t.tap(life(a, -1));
  assert.equal(t.tap(life(a, 1)), 0);
  assert.equal(store.game(g.id).deals.length, 0);
  assert.equal(t.tap(life(a, 1)), 1);
});
test('après une annulation, un nouvel appui repart de zéro', () => {
  const { store, g, a, clock } = play();
  const t = createTapper(store, g.id, { now: () => clock.t });
  t.tap(life(a, -5));
  store.deleteDeal(g.id, store.game(g.id).deals[0].id);
  assert.equal(t.tap(life(a, -1)), -1);
  assert.equal(store.game(g.id).deals[0].n, -1);
});
test('places autour de la table', () => {
  const turns = (n) => seats(n).map((s) => s.turn);
  assert.deepEqual(turns(2), [180, 0]);
  assert.deepEqual(turns(3), [180, 180, 0]);
  assert.deepEqual(turns(4), [180, 180, 0, 0]);
  assert.deepEqual(turns(5), [90, 270, 270, 0, 90]);
  assert.deepEqual(turns(6), [90, 270, 270, 270, 90, 90]);
  assert.deepEqual(seats(4).map((s) => [s.col, s.row]), [[1, 1], [2, 1], [2, 2], [1, 2]]);
  assert.deepEqual(seats(5).filter((s) => s.wide).map((s) => s.row), [3]);
  assert.ok(seats(2).every((s) => s.wide));
});

test('dé : de 1 au nombre de faces', () => {
  assert.equal(roll(6, () => 0), 1);
  assert.equal(roll(20, () => 0.9999), 20);
});
test('terminer, rouvrir, terminer autrement', () => {
  const { store, g, a, b } = play();
  finishWith(store, g.id, [a]);
  assert.equal(compute(store.game(g.id)).ranking[0].id, a);
  store.reopenGame(g.id);
  finishWith(store, g.id, [b]);
  assert.deepEqual(gameState(store.game(g.id)).winnerIds, [b]);
});
test('sauvegarde : une partie terminée se réimporte à l\'identique', () => {
  const { store, g, a } = play();
  finishWith(store, g.id, [a]);
  const copy = createStore(magic, memoryStorage());
  copy.importData(store.exportData());
  assert.deepEqual(copy.games(), store.games());
});

/** Bouton d'essai : vrais événements, minuteries déclenchées à la main. */
function pressLab() {
  const steps = [];
  const timers = new Map();
  let next = 0;
  let time = 0;
  const lab = { steps, over: true };
  const button = Object.assign(new EventTarget(), { isConnected: true, disabled: false });
  pressable(button, (n) => steps.push(n), {
    setTimer: (fn) => { timers.set(++next, fn); return next; },
    clearTimer: (id) => timers.delete(id),
    isOver: () => lab.over,
    now: () => time,
  });
  lab.fire = (type, props = {}) => button.dispatchEvent(Object.assign(new Event(type), { button: 0, pointerId: 1, ...props }));
  lab.elapse = () => { const due = [...timers.values()]; timers.clear(); due.forEach((fn) => fn()); };
  lab.wait = (ms) => { time += ms; };
  return lab;
}
test('appui court : compté au lever du doigt, une seule fois avec le clic qui suit', () => {
  const { steps, fire } = pressLab();
  fire('pointerdown'); fire('pointerup'); fire('click', { detail: 1 });
  assert.deepEqual(steps, [1]);
});
test('deux doigts à la fois : aucun clic du navigateur, et rien n\'est perdu', () => {
  const { steps, fire } = pressLab();
  fire('pointerdown', { pointerId: 1 }); fire('pointerdown', { pointerId: 2 });
  fire('pointerup', { pointerId: 1 }); fire('pointerup', { pointerId: 2 });
  assert.deepEqual(steps, [1, 1]);
});
test('appui long : par 10, répété, sans compter le lever du doigt', () => {
  const { steps, fire, elapse } = pressLab();
  fire('pointerdown'); elapse(); elapse(); fire('pointerup'); fire('click', { detail: 1 }); elapse();
  assert.deepEqual(steps, [10, 10]);
});
test('doigt sorti du bouton ou geste interrompu : rien', () => {
  const lab = pressLab();
  lab.fire('pointerdown'); lab.over = false; lab.fire('pointerup');
  lab.over = true; lab.fire('pointerdown'); lab.fire('pointercancel'); lab.elapse();
  assert.deepEqual(lab.steps, []);
});
test('clavier et lecteur d\'écran : le clic seul compte', () => {
  const { steps, fire, wait } = pressLab();
  fire('pointerdown'); fire('pointerup'); fire('click', { detail: 0 });
  wait(2000); fire('click', { detail: 1 });
  assert.deepEqual(steps, [1, 1, 1]);
});
test('deux joueurs qui appuient en alternance : un changement chacun, le dernier touché en dernier', () => {
  const { store, g, a, b, clock } = play();
  const t = createTapper(store, g.id, { now: () => clock.t });
  const list = () => store.game(g.id).deals.map((d) => [d.playerId, d.n]);
  t.tap(life(a, -1)); t.tap(life(b, -1)); t.tap(life(a, -1)); t.tap(life(b, -1));
  assert.equal(t.tap(life(a, -1)), -3);
  assert.deepEqual(list(), [[b, -2], [a, -3]]);
  assert.equal(t.tap(life(b, 2)), 0, 'corrigé aussitôt : rien ne reste');
  assert.deepEqual(list(), [[a, -3]]);
});
test('changement trop grand en alternance : refusé sans rien perdre', () => {
  const { store, g, a, b, clock } = play();
  const t = createTapper(store, g.id, { now: () => clock.t });
  t.tap(life(a, 999)); t.tap(life(b, -1));
  assert.throws(() => t.tap(life(a, 1)));
  assert.deepEqual(store.game(g.id).deals.map((d) => d.n), [999, -1]);
});
test('match nul entre les derniers éliminés : les autres restent derrière', () => {
  const out = (playerId) => ({ kind: 'out', playerId });
  const g = game([out('b'), out('a'), out('c'), { kind: 'winner', winnerIds: ['a', 'c'] }], { finishedAt: 1 });
  assert.deepEqual(compute(g).ranking.map((r) => [r.id, r.rank]), [['a', 1], ['c', 1], ['b', 3]]);
});
test('fenêtre : seul un appui en dehors la ferme, pas sur sa marge', () => {
  const rect = { left: 10, top: 20, right: 110, bottom: 220 };
  assert.equal(isOutside(rect, { clientX: 14, clientY: 100 }), false);
  assert.equal(isOutside(rect, { clientX: 5, clientY: 100 }), true);
  assert.equal(isOutside(rect, { clientX: 50, clientY: 230 }), true);
});
test('sauvegarde abîmée : refusée avec un message en français, sans rien changer', () => {
  const { store } = play();
  const data = JSON.parse(store.exportData());
  for (const deal of ['texte', 5, [], { kind: 'winner', winnerIds: 5 }, { kind: 'winner', winnerIds: 'ab' }]) {
    const copy = createStore(magic, memoryStorage());
    const bad = { ...data, games: [{ ...data.games[0], deals: [deal] }] };
    assert.throws(() => copy.importData(JSON.stringify(bad)), /^Error: Sauvegarde refusée : (Action mal formée|action invalide)/, JSON.stringify(deal));
    assert.equal(copy.games().length, 0);
  }
});
