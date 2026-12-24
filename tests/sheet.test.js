// Jeux à feuilles : réglages de la partie, une feuille par joueur, départage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { computeGame, missingSheets, openTie } from '../js/results.js';
import { ofName } from '../js/ui.js';
import { tieText } from '../js/views/sheet.js';

const sheetGame = {
  id: 'feuilles', name: 'Feuilles', storageKey: 'compteur-feuilles', dealWord: 'feuille', targetScore: null, signedScores: false,
  players: { min: 2, max: 3, error: 'Choisis 2 ou 3 joueurs.', hint: '' },
  options: { defaults: { double: false }, validate: (o) => (typeof o.double === 'boolean' ? null : 'Réglage inconnu.') },
  sheet: { rows: () => [{ key: 'pts', label: 'Points' }] },
  tieBreak: { label: 'Cubes', value: (d) => d.cubes, apply: (d, n) => ({ ...d, cubes: n }) },
  cleanDeal: ({ playerId, pts, cubes = null }) => ({ playerId, pts, cubes }),
  validateDeal: (d, ids) => (ids.includes(d.playerId) ? [] : ['Joueur inconnu.']),
  mapDeal: (d, mapId) => ({ ...d, playerId: mapId(d.playerId) }),
  scoreDeal: (d, ids, options) => ({ scores: Object.fromEntries(ids.map((id) => [id, id === d.playerId ? d.pts * (options.double ? 2 : 1) : 0])) }),
};
function setup(points, options) {
  const store = createStore(sheetGame, memoryStorage());
  const ids = ['A', 'B', 'C'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, options);
  const sheets = points.map((pts, i) => store.addDeal(g.id, { playerId: ids[i], pts }));
  return { store, ids, g, sheets, game: () => store.game(g.id), result: () => computeGame(sheetGame, store.game(g.id)) };
}
const reimport = (store, patch = {}) => {
  const file = JSON.parse(store.exportData());
  const to = createStore(sheetGame, memoryStorage());
  to.importData(JSON.stringify({ ...file, games: [{ ...file.games[0], ...patch }] }));
  return to.games()[0];
};

test('réglages : complétés, contrôlés, transmis au calcul', () => {
  assert.deepEqual(setup([], { inconnu: 1 }).game().options, { double: false });
  assert.throws(() => setup([], { double: 'oui' }), /Réglage inconnu\./);
  const { ids, result, store } = setup([5], { double: true });
  assert.equal(result().totals[ids[0]], 10);
  assert.deepEqual(reimport(store).options, { double: true });
  assert.throws(() => reimport(store, { options: { double: 3 } }), /Sauvegarde refusée/);
});

test('une feuille par joueur, et toutes pour terminer', () => {
  const { store, ids, g, sheets, game } = setup([5, 7]);
  assert.deepEqual(missingSheets(sheetGame, game()), [ids[2]]);
  assert.throws(() => store.addDeal(g.id, { playerId: ids[0], pts: 1 }), /La feuille d'A est déjà remplie\./);
  assert.throws(() => store.updateDeal(g.id, sheets[1].id, { playerId: ids[0], pts: 1 }), /La feuille d'A est déjà remplie\./);
  assert.throws(() => store.finishGame(g.id), /Il manque la feuille de C\./);
  store.addDeal(g.id, { playerId: ids[2], pts: 1 });
  store.finishGame(g.id);
  assert.throws(() => store.deleteDeal(g.id, sheets[0].id), /Cette partie est terminée\./);
});

test('import : feuilles en double ou manquantes', () => {
  const { store, sheets } = setup([5, 7]);
  assert.equal(reimport(store).deals.length, 2);
  assert.throws(() => reimport(store, { deals: [sheets[0], { ...sheets[0], id: 'autre' }] }), /Sauvegarde refusée/);
  assert.throws(() => reimport(store, { finishedAt: 1 }), /Sauvegarde refusée/);
});

test('départage entre joueurs à égalité en tête', () => {
  const { store, ids, g, sheets, game, result } = setup([9, 9]);
  assert.deepEqual(openTie(sheetGame, game()), [], 'feuilles incomplètes');
  store.addDeal(g.id, { playerId: ids[2], pts: 4 });
  assert.deepEqual(openTie(sheetGame, game()), [ids[0], ids[1]]);
  const cubes = (i, n, pts = 9) => store.updateDeal(g.id, sheets[i].id, { playerId: ids[i], pts, cubes: n });
  cubes(0, 10); cubes(1, 12);
  assert.deepEqual(openTie(sheetGame, game()), []);
  assert.deepEqual(result().ranking.map((r) => [r.id, r.rank]), [[ids[1], 1], [ids[0], 2], [ids[2], 3]]);
  cubes(1, 10);
  assert.deepEqual(result().ranking.map((r) => r.rank), [1, 1, 3], 'victoire partagée');
  cubes(0, 10, 8); cubes(1, 2);
  assert.equal(result().ranking[0].id, ids[1], 'sans égalité, les cubes ne comptent pas');
});

test('cubes saisis d\'un coup, sur les feuilles à jour', () => {
  const { store, ids, g, sheets, game, result } = setup([9, 9, 4]);
  const cubes = { [ids[0]]: 3, [ids[1]]: 5 };
  store.updateDeal(g.id, sheets[2].id, { playerId: ids[2], pts: 7 });
  store.setTieBreak(g.id, cubes);
  assert.deepEqual(game().deals.map((d) => [d.pts, d.cubes]), [[9, 3], [9, 5], [7, null]]);
  assert.equal(result().ranking[0].id, ids[1]);
  assert.throws(() => store.setTieBreak(g.id, { inconnu: 1 }), /Feuille introuvable\./);
  store.finishGame(g.id);
  assert.throws(() => store.setTieBreak(g.id, cubes), /Cette partie est terminée\./);
});

test('un départage incomplet, ou hors de la tête, ne classe personne', () => {
  const { store, ids, g, sheets, game, result } = setup([9, 9, 4]);
  store.updateDeal(g.id, sheets[0].id, { playerId: ids[0], pts: 9, cubes: 8 });
  assert.deepEqual(openTie(sheetGame, game()), [ids[0], ids[1]], 'les deux nombres sont demandés');
  assert.deepEqual(result().ranking.map((r) => r.rank), [1, 1, 3]);
  store.setTieBreak(g.id, { [ids[0]]: 8, [ids[1]]: 2 });
  store.updateDeal(g.id, sheets[2].id, { playerId: ids[2], pts: 20 });
  assert.deepEqual(result().ranking.map((r) => r.rank), [1, 2, 2]);
});

test('« d\'Anne », « de Benoît »', () => {
  assert.deepEqual(['Anne', 'Élise', 'Hugo', 'Yves', 'Yann', 'Benoît', 'Œdipe'].map(ofName), ['d\'Anne', 'd\'Élise', 'd\'Hugo', 'd\'Yves', 'de Yann', 'de Benoît', 'd\'Œdipe']);
});

test('plusieurs feuilles manquantes : message', () => {
  const { store, g } = setup([5]);
  assert.throws(() => store.finishGame(g.id), /Il manque des feuilles : B et C\./);
});

test('départage déjà connu : lu sur la feuille, sans question', () => {
  const known = { ...sheetGame, tieBreak: { label: 'Pièces', value: (d) => d.cubes } };
  const store = createStore(known, memoryStorage());
  const ids = ['A', 'B'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids);
  const [a] = [[0, 4], [1, 6]].map(([i, cubes]) => store.addDeal(g.id, { playerId: ids[i], pts: 9, cubes }));
  assert.deepEqual(openTie(known, store.game(g.id)), []);
  assert.deepEqual(computeGame(known, store.game(g.id)).ranking.map((r) => [r.id, r.rank]), [[ids[1], 1], [ids[0], 2]]);
  assert.throws(() => store.setTieBreak(g.id, { [ids[0]]: 9 }), /se lit sur la feuille/);
  store.updateDeal(g.id, a.id, { playerId: ids[0], pts: 9, cubes: 6 });
  assert.deepEqual(computeGame(known, store.game(g.id)).ranking.map((r) => r.rank), [1, 1]);
});

test('texte du départage', () => {
  assert.equal(tieText('Pièces', [['Anne', 4], ['Bob', 6]]), 'Égalité entre Anne et Bob. Pièces : Anne 4, Bob 6. Le plus grand nombre l\'emporte.');
  assert.equal(tieText('Pièces', [['Anne', 6], ['Bob', 6]]), 'Égalité entre Anne et Bob. Pièces : Anne 6, Bob 6. La victoire est partagée.');
  assert.equal(tieText('Pièces', [['Anne', 6], ['Bob', 6], ['Chloé', 4]]), 'Égalité entre Anne, Bob et Chloé. Pièces : Anne 6, Bob 6, Chloé 4. Anne et Bob se partagent la victoire.');
});
