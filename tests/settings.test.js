// Réglages d'une partie en cours : les changer sans perdre ce qui est déjà noté.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame, missingSheets } from '../js/results.js';
import { changedSettings, hasSettings } from '../js/views/settings.js';
import { GAMES } from '../js/games.js';
import { emptySheet, nextCategory, toPoints, valueOf, withValue } from '../js/games/harmonies/scoring.js';

const type = (id) => GAMES.find((g) => g.id === id);
function open(id, names, options) {
  const storage = memoryStorage();
  const store = createStore(type(id), storage);
  const ids = names.map((name) => store.addPlayer(name).id);
  return { store, storage, ids, game: store.createGame(ids, options) };
}

test('jeux dont la partie a des réglages', () => {
  assert.deepEqual(GAMES.filter((g) => !hasSettings(g)).map((g) => g.id), ['skullking']);
});

test('seuls les réglages changés sur l\'écran sont enregistrés', () => {
  assert.deepEqual(changedSettings({ a: 1, b: { x: 1 } }, { a: 1, b: { x: 1 } }), {});
  assert.deepEqual(changedSettings({ a: 1, b: { x: 1 } }, { a: 2, b: { x: 1 } }), { a: 2 });
  assert.deepEqual(changedSettings({ a: 1, b: { x: 1 } }, { a: 1, b: { x: 2 } }), { b: { x: 2 } });
});

test('Harmonies : une extension oubliée s\'ajoute, reste à compter, et ses points reviennent si on la remet', () => {
  const { store, ids, game } = open('harmonies', ['Anne', 'Bob']);
  store.updateSheets(game.id, (sheet, id) => ['trees', 'mountains', 'fields', 'buildings', 'water', 'animals']
    .reduce((s, key) => withValue(s, key, key === 'animals' ? [4] : 2), emptySheet(id)));
  assert.deepEqual(missingSheets(type('harmonies'), store.game(game.id)), []);
  store.updateOptions(game.id, { spirits: true });
  assert.equal(store.game(game.id).options.spirits, true);
  assert.equal(nextCategory(store.game(game.id)), 'spirit');
  assert.throws(() => store.finishGame(game.id), /Il manque des feuilles/);
  store.updateSheets(game.id, (sheet) => withValue(sheet, 'spirit', 7));
  const total = () => computeGame(type('harmonies'), store.game(game.id)).totals[ids[0]];
  assert.equal(total(), 21);
  store.updateOptions(game.id, { spirits: false });
  assert.equal(total(), 14);
  store.updateOptions(game.id, { spirits: true });
  assert.equal(total(), 21);
});

test('Harmonies : une ancienne feuille garde ses points, et l\'extension ajoutée n\'y vaut pas zéro', () => {
  const { store, ids, storage } = open('harmonies', ['Anne', 'Bob']);
  const data = JSON.parse(storage.getItem('compteur-harmonies'));
  Object.assign(data.games[0].options, { side: 'B' });
  data.games[0].deals = ids.map((playerId, i) => ({
    id: `f${i}`, createdAt: 1, playerId, trees: [1, 0, 1], mountains: [0, 0, 0], fields: 1, buildings: 0, water: 2,
    animals: [5], spirit: 0, sanctuaries: [], whispers: { alone: 0, shared: 0 }, cubes: 3,
  }));
  storage.setItem('compteur-harmonies', JSON.stringify(data));
  const again = createStore(type('harmonies'), storage);
  const id = data.games[0].id;
  const total = () => computeGame(type('harmonies'), again.game(id)).totals[ids[0]];
  assert.equal(total(), 28);
  again.updateOptions(id, { spirits: true, sanctuaries: true, whispers: true });
  const game = again.game(id);
  const sheet = toPoints(game.deals[0], game.options);
  assert.deepEqual(['spirit', 'sanctuaries', 'whispers'].map((key) => valueOf(sheet, key)), [null, null, null]);
  assert.equal(total(), 28);
  assert.equal(game.deals[0].cubes, 3);
  assert.equal(game.deals[0].id, 'f0');
});

test('Harmonies : corriger une ancienne feuille puis ajouter une extension n\'invente pas de zéro', () => {
  const file = JSON.parse(readFileSync(new URL('./fixtures/harmonies-v1.json', import.meta.url)));
  const store = createStore(type('harmonies'), memoryStorage());
  store.importData(JSON.stringify(file));
  const game = store.games().find((g) => !g.finishedAt && g.deals.length && ['spirits', 'sanctuaries', 'whispers'].some((key) => !g.options[key]));
  const [option, key] = [['spirits', 'spirit'], ['sanctuaries', 'sanctuaries'], ['whispers', 'whispers']].find(([o]) => !game.options[o]);
  store.updateSheets(game.id, (sheet, id) => withValue(sheet ? toPoints(sheet, game.options) : emptySheet(id), 'trees', 1));
  store.updateOptions(game.id, { [option]: true });
  for (const deal of store.game(game.id).deals) assert.equal(valueOf(deal, key), null);
});

test('Harmonies : la face est une information, notée, changée ou effacée sans toucher aux points', () => {
  const { store, storage, ids, game } = open('harmonies', ['Anne', 'Bob']);
  assert.equal(game.options.side, null);
  store.updateSheets(game.id, (sheet, id) => ['trees', 'mountains', 'fields', 'buildings', 'water', 'animals']
    .reduce((s, key) => withValue(s, key, key === 'animals' ? [4] : 2), emptySheet(id)));
  const total = () => computeGame(type('harmonies'), store.game(game.id)).totals[ids[0]];
  for (const side of ['A', 'B', 'C', 'D', null, 'C']) {
    store.updateOptions(game.id, { side });
    assert.equal(store.game(game.id).options.side, side);
    assert.equal(total(), 14);
  }
  store.updateOptions(game.id, { spirits: true });
  assert.equal(store.game(game.id).options.side, 'C');
  assert.throws(() => store.updateOptions(game.id, { side: 'E' }), /face du plateau/);
  assert.equal(createStore(type('harmonies'), storage).game(game.id).options.side, 'C');
  const phone = createStore(type('harmonies'), memoryStorage());
  phone.importData(store.exportData());
  assert.equal(phone.game(game.id).options.side, 'C');
});

test('Harmonies : changer la face d\'une ancienne partie ne change pas ses points', () => {
  const file = readFileSync(new URL('./fixtures/harmonies-v1.json', import.meta.url), 'utf8');
  const store = createStore(type('harmonies'), memoryStorage());
  store.importData(file);
  const totals = (id) => computeGame(type('harmonies'), store.game(id)).totals;
  const games = store.games().filter((g) => g.deals.length);
  assert.ok(games.length > 0);
  for (const { id, finishedAt } of games) {
    if (finishedAt) store.reopenGame(id);
    const before = totals(id);
    for (const side of ['A', 'B', 'C', 'D', null]) {
      store.updateOptions(id, { side });
      assert.deepEqual(totals(id), before);
    }
  }
});

test('7 Wonders : extension ajoutée à une feuille déjà remplie', () => {
  const { store, ids, game } = open('7wonders', ['Anne', 'Bob', 'Chloé']);
  store.addDeal(game.id, { playerId: ids[0], blue: 5 });
  store.updateOptions(game.id, { leaders: true });
  store.updateDeal(game.id, store.game(game.id).deals[0].id, { ...store.game(game.id).deals[0], leaders: 4 });
  assert.equal(computeGame(type('7wonders'), store.game(game.id)).totals[ids[0]], 9);
});

test('score visé : modifiable, contrôlé comme à la création', () => {
  const { store, game } = open('coinche', ['A', 'B', 'C', 'D']);
  store.updateOptions(game.id, { target: 2000 });
  assert.equal(store.game(game.id).options.target, 2000);
  for (const target of [0, NaN, 1.5]) assert.throws(() => store.updateOptions(game.id, { target }), /score visé/);
  assert.equal(store.game(game.id).options.target, 2000);
});

test('Tarot : nombre de donnes tapé, et positions à la table', () => {
  const { store, ids, game } = open('tarot', ['A', 'B', 'C', 'D']);
  store.updateOptions(game.id, { dealCount: ' 12 ' });
  store.updateOptions(game.id, { positions: {} });
  assert.equal(store.game(game.id).options.dealCount, 12);
  assert.deepEqual(Object.keys(store.game(game.id).options.positions).sort(), [...ids].sort());
  assert.throws(() => store.updateOptions(game.id, { dealCount: '0' }), /nombre de donnes/);
});

test('Magic : un réglage qui contredit une action déjà notée est refusé, sans rien changer', () => {
  const { store, ids, game } = open('magic', ['Anne', 'Bob'], { partners: {} });
  store.addDeal(game.id, { kind: 'damage', playerId: ids[0], fromId: ids[1], slot: 0, n: 3 });
  const before = JSON.stringify(store.game(game.id));
  assert.throws(() => store.updateOptions(game.id, { mode: 'classic', life: 20 }), /Réglages refusés.*action déjà notée/);
  assert.equal(JSON.stringify(store.game(game.id)), before);
  store.updateOptions(game.id, { life: 30, decks: { [ids[0]]: ' Elfes ' } });
  assert.equal(store.game(game.id).options.life, 30);
  assert.deepEqual(store.game(game.id).options.decks, { [ids[0]]: 'Elfes' });
});

test('7 Wonders Duel : Agora reste nécessaire après une suprématie politique', () => {
  const { store, ids, game } = open('7wondersduel', ['Anne', 'Bob'], { agora: true });
  store.addDeal(game.id, { end: 'politics', winnerId: ids[0] });
  assert.throws(() => store.updateOptions(game.id, { agora: false }), /Réglages refusés/);
  assert.equal(store.game(game.id).options.agora, true);
});

test('partie terminée, supprimée, ou jeu sans réglage : refus', () => {
  const { store, game } = open('uno', ['Anne', 'Bob']);
  store.finishGame(game.id);
  assert.throws(() => store.updateOptions(game.id, { target: 300 }), /terminée/);
  store.deleteGame(game.id);
  assert.throws(() => store.updateOptions(game.id, { target: 300 }), /introuvable/);
  const other = open('skullking', ['Anne', 'Bob']);
  assert.throws(() => other.store.updateOptions(other.game.id, {}), /pas de réglages/);
});

test('deux pages ouvertes : un réglage changé garde ceux que l\'autre page vient de changer, et ses points', () => {
  const { store, storage, game } = open('harmonies', ['Anne', 'Bob']);
  const other = createStore(type('harmonies'), storage);
  other.updateOptions(game.id, { spirits: true });
  other.updateSheets(game.id, (sheet, id) => withValue(emptySheet(id), 'trees', 3));
  store.updateOptions(game.id, { whispers: true });
  const now = createStore(type('harmonies'), storage).game(game.id);
  assert.deepEqual([now.options.spirits, now.options.whispers], [true, true]);
  assert.equal(valueOf(now.deals[0], 'trees'), 3);
});
