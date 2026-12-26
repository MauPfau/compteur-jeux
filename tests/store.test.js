import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryStorage } from '../js/store.js';
import { tarot } from '../js/games/tarot/index.js';
import { computeGame, playerStats, rank } from '../js/games/tarot/stats.js';

const STORAGE_KEY = tarot.storageKey;
let clock = 1000;
const now = () => ++clock;

function setup(names = ['Alice', 'Bob', 'Chloé', 'David']) {
  const storage = memoryStorage();
  const store = createStore(tarot, storage, now);
  const players = names.map((n) => store.addPlayer(n));
  return { storage, store, players, ids: players.map((p) => p.id) };
}

const deal = (takerId, over = {}) => ({
  takerId, contract: 'garde', bouts: 2, points: 52, pointsFor: 'attack',
  petitAuBoutBy: null, poignees: [], chelem: { announced: false, result: 'none' }, ...over,
});

test('joueurs : ajout, nom unique, renommage, suppression protégée', () => {
  const { store, ids } = setup();
  assert.throws(() => store.addPlayer('  alice '), /déjà/);
  assert.throws(() => store.addPlayer('   '), /vide/);
  store.renamePlayer(ids[0], 'Alicia');
  assert.equal(store.playerName(ids[0]), 'Alicia');
  assert.deepEqual(store.players().map((p) => p.name), ['Alicia', 'Bob', 'Chloé', 'David']);
  const eve = store.addPlayer('Ève');
  store.createGame(ids.slice(0, 3));
  assert.equal(store.canDeletePlayer(ids[0]), false);
  assert.throws(() => store.deletePlayer(ids[0]), /déjà joué/);
  store.deletePlayer(eve.id);
  assert.equal(store.player(eve.id), undefined);
});

test('parties : création, donnes, modification, suppression, fin et réouverture', () => {
  const { store, ids } = setup();
  assert.throws(() => store.createGame(ids.slice(0, 2)), /3, 4 ou 5/);
  assert.throws(() => store.createGame([ids[0], ids[0], ids[1]]), /deux fois/);
  const g = store.createGame(ids);
  assert.equal(store.currentGame().id, g.id);

  const d1 = store.addDeal(g.id, deal(ids[0]));
  store.addDeal(g.id, deal(ids[1], { contract: 'prise', points: 40 }));
  assert.throws(() => store.addDeal(g.id, deal(ids[0], { points: 95 })), /0 à 91/);

  let r = computeGame(store.game(g.id));
  assert.equal(r.deals.length, 2);
  assert.deepEqual(r.totals, { [ids[0]]: 216 + 26, [ids[1]]: -72 - 78, [ids[2]]: -72 + 26, [ids[3]]: -72 + 26 });
  assert.equal(r.cumulative.length, 3);

  store.updateDeal(g.id, d1.id, deal(ids[0], { contract: 'prise' }));
  r = computeGame(store.game(g.id));
  assert.equal(r.deals[0].result.perDefender, 36);

  store.deleteDeal(g.id, d1.id);
  assert.equal(store.game(g.id).deals.length, 1);

  store.finishGame(g.id);
  assert.equal(store.currentGame(), null);
  assert.ok(store.game(g.id).finishedAt);
  store.reopenGame(g.id);
  assert.equal(store.currentGame().id, g.id);
});

test('les données survivent à un rechargement', () => {
  const { storage, store, ids } = setup();
  const g = store.createGame(ids);
  store.addDeal(g.id, deal(ids[2]));
  const again = createStore(tarot, storage, now);
  assert.equal(again.players().length, 4);
  assert.equal(again.currentGame().deals.length, 1);
});

test('des données illisibles sont mises de côté, pas écrasées', () => {
  const storage = memoryStorage({ [STORAGE_KEY]: '{pas du json' });
  const store = createStore(tarot, storage, now);
  assert.equal(store.players().length, 0);
  store.addPlayer('Zoé');
  const kept = storage.keys().find((k) => k.startsWith(`${STORAGE_KEY}-illisible-`));
  assert.ok(kept);
  assert.equal(storage.getItem(kept), '{pas du json');
});

test('export puis import dans un téléphone vide : tout revient', () => {
  const { store, ids } = setup();
  const g = store.createGame(ids);
  store.addDeal(g.id, deal(ids[0], { petitAuBoutBy: ids[0], poignees: [{ playerId: ids[1], size: 'simple' }] }));
  const file = store.exportData();

  const other = createStore(tarot, memoryStorage(), now);
  const res = other.importData(file);
  assert.deepEqual(res, { playersAdded: 4, gamesAdded: 1, gamesSkipped: 0 });
  assert.deepEqual(computeGame(other.game(g.id)).totals, computeGame(store.game(g.id)).totals);
});

test('import par fusion : rien n\'est effacé ni dupliqué', () => {
  const { store, ids } = setup();
  const g = store.createGame(ids);
  store.addDeal(g.id, deal(ids[0]));
  const file = store.exportData();

  // Autre téléphone : « Bob » existe déjà avec un autre identifiant, et une partie locale.
  const other = createStore(tarot, memoryStorage(), now);
  const bob = other.addPlayer('bob');
  const x = other.addPlayer('Xavier');
  const y = other.addPlayer('Yann');
  const local = other.createGame([bob.id, x.id, y.id]);
  other.addDeal(local.id, deal(x.id));

  const res = other.importData(file);
  assert.equal(res.playersAdded, 3);
  assert.equal(other.players().length, 6);
  const imported = other.game(g.id);
  assert.ok(imported.playerIds.includes(bob.id), 'Bob importé fusionné avec le Bob local');
  assert.equal(other.game(local.id).deals.length, 1, 'la partie locale est intacte');

  // Réimporter le même fichier ne change rien.
  const again = other.importData(file);
  assert.deepEqual(again, { playersAdded: 0, gamesAdded: 0, gamesSkipped: 1 });
});

test('import : refuse un fichier qui n\'est pas une sauvegarde, sans rien toucher', () => {
  const { store } = setup();
  const before = store.exportData();
  assert.throws(() => store.importData('bonjour'), /illisible/);
  assert.throws(() => store.importData('{"foo":1}'), /refusée/);
  assert.throws(() => store.importData(JSON.stringify({ version: 1, players: [], games: [{ id: 'g', playerIds: ['zz', 'yy', 'xx'], deals: [] }] })), /joueur inconnu/);
  assert.equal(JSON.parse(store.exportData()).players.length, JSON.parse(before).players.length);
});

test('classement avec ex æquo', () => {
  assert.deepEqual(rank(['a', 'b', 'c'], { a: 10, b: 30, c: 10 }), [
    { id: 'b', total: 30, rank: 1 }, { id: 'a', total: 10, rank: 2 }, { id: 'c', total: 10, rank: 2 },
  ]);
});

test('statistiques par joueur', () => {
  const { store, ids } = setup(['A', 'B', 'C', 'D', 'E']);
  const g1 = store.createGame(ids.slice(0, 4));
  store.addDeal(g1.id, deal(ids[0], { petitAuBoutBy: ids[0], poignees: [{ playerId: ids[0], size: 'double' }] })); // garde gagnée
  store.addDeal(g1.id, deal(ids[0], { contract: 'prise', points: 30 })); // prise chutée
  store.addDeal(g1.id, deal(ids[1], { contract: 'garde_sans', bouts: 3, points: 91, chelem: { announced: false, result: 'attack' } }));
  store.finishGame(g1.id);
  const g2 = store.createGame([ids[0], ids[1], ids[2], ids[3], ids[4]]);
  store.addDeal(g2.id, deal(ids[4], { partnerId: ids[2] }));

  const st = Object.fromEntries(playerStats(store.getState()).map((s) => [s.name, s]));
  assert.equal(st.A.gamesPlayed, 2);
  assert.equal(st.A.gamesFinished, 1);
  assert.equal(st.A.takes, 2);
  assert.equal(st.A.takesWon, 1);
  assert.equal(st.A.takePct, 50);
  assert.deepEqual(st.A.byContract.garde, { count: 1, won: 1 });
  assert.deepEqual(st.A.byContract.prise, { count: 1, won: 0 });
  assert.equal(st.A.petitsAuBout, 1);
  assert.equal(st.A.poignees, 1);
  assert.equal(st.B.chelems, 1);
  assert.equal(st.B.gamesWon, 1, 'B a gagné la partie terminée');
  assert.equal(st.A.gamesWon, 0);
  assert.equal(st.E.gamesPlayed, 1);
  assert.equal(st.E.gamesFinished, 0);
  assert.equal(st.E.takePct, 100);
  assert.equal(st.C.chelems, 0);

  const g1r = computeGame(store.game(g1.id));
  assert.equal(st.B.bestGame >= g1r.totals[ids[1]], true);
  assert.equal(st.B.bestDeal, g1r.deals[2].result.scores[ids[1]]);
  const all = playerStats(store.getState());
  const sumTotal = all.reduce((s, p) => s + p.totalScore, 0);
  assert.equal(sumTotal, 0, 'tous les scores cumulés s\'équilibrent');
});

test('deux pages ouvertes : la seconde n\'efface pas ce que la première a enregistré', () => {
  const storage = memoryStorage();
  const pageA = createStore(tarot, storage, now);
  const pageB = createStore(tarot, storage, now); // ouverte en même temps, état vide
  const ids = ['A', 'B', 'C'].map((n) => pageA.addPlayer(n).id);
  const g = pageA.createGame(ids);
  pageA.addDeal(g.id, deal(ids[0]));
  pageB.addPlayer('D'); // la page B enregistre à son tour
  const fresh = createStore(tarot, storage, now);
  assert.equal(fresh.players().length, 4);
  assert.equal(fresh.game(g.id).deals.length, 1);
  assert.equal(pageB.sync(), false, 'B est déjà à jour après sa modification');
  pageA.addPlayer('E');
  assert.equal(pageB.sync(), true);
  assert.equal(pageB.players().length, 5);
});

test('supprimer une partie, avec ou sans donnes', () => {
  const { store, ids } = setup();
  const g = store.createGame(ids);
  store.addDeal(g.id, deal(ids[0]));
  store.deleteGame(g.id);
  assert.equal(store.game(g.id), null);
  assert.equal(store.currentGame(), null);
  const empty = store.createGame(ids.slice(0, 3));
  store.deleteGame(empty.id);
  assert.equal(store.game(empty.id), null);
  assert.throws(() => store.deleteGame(empty.id), /introuvable/);
});

test('supprimer plusieurs parties d\'un coup (tri de l\'historique)', () => {
  const { store, ids, storage } = setup();
  const a = store.createGame(ids);
  store.addDeal(a.id, deal(ids[0]));
  store.finishGame(a.id);
  const b = store.createGame(ids);
  store.addDeal(b.id, deal(ids[0]));
  const c = store.createGame(ids.slice(0, 3));
  store.setCurrentGame(b.id);
  assert.equal(store.deleteGames([a.id, b.id, 'deja-partie']), 2);
  assert.deepEqual(store.games().map((g) => g.id), [c.id]);
  assert.equal(store.currentGame(), null, 'la partie en cours supprimée n\'est plus en cours');
  assert.equal(createStore(tarot, storage, now).games().length, 1, 'suppression enregistrée');
  assert.equal(store.deleteGames([a.id]), 0);
});

test('import : refuse joueur en double, mauvais nombre de joueurs, identifiants ou noms invalides', () => {
  const { store } = setup();
  const p = (id, name) => ({ id, name });
  const file = (players, games) => JSON.stringify({ version: 1, players, games });
  const three = [p('x1', 'X1'), p('x2', 'X2'), p('x3', 'X3')];
  // « alice » et « Alice » fusionnent vers le même joueur local → doublon dans la partie.
  assert.throws(() => store.importData(file([p('a1', 'Alice'), p('a2', 'alice'), p('x3', 'X3')],
    [{ id: 'g1', playerIds: ['a1', 'a2', 'x3'], deals: [] }])), /deux fois/);
  assert.throws(() => store.importData(file(three, [{ id: 'g2', playerIds: ['x1', 'x2'], deals: [] }])), /nombre de joueurs/);
  assert.throws(() => store.importData(file(three, [{ id: 'mauvais/id', playerIds: ['x1', 'x2', 'x3'], deals: [] }])), /mal formée/);
  assert.throws(() => store.importData(file([p('x1', '   ')], [])), /mal formé/);
  assert.equal(store.players().length, 4, 'rien n\'a été ajouté');
});

test('se mettre à jour depuis une autre page n\'écrit rien (pas d\'aller-retour entre pages)', () => {
  const inner = memoryStorage();
  let writes = 0;
  const storage = { ...inner, setItem: (k, v) => { writes++; inner.setItem(k, v); } };
  const pageA = createStore(tarot, storage, now);
  const pageB = createStore(tarot, storage, now);
  const ids = ['A', 'B', 'C'].map((n) => pageA.addPlayer(n).id);
  const x = pageA.createGame(ids);
  pageB.sync();
  const y = pageB.createGame(ids);
  const before = writes;
  assert.equal(pageA.sync(), true);
  assert.equal(pageA.sync(), false);
  assert.equal(writes, before, 'sync ne fait que lire');
  assert.equal(pageA.getState().currentGameId, y.id);
  pageA.addDeal(x.id, deal(ids[0]));
  assert.equal(pageA.getState().currentGameId, x.id, 'saisir une donne rend la partie « en cours »');
});

const roundGame = {
  id: 'essai', name: 'Essai', storageKey: 'compteur-essai', dealWord: 'manche',
  players: { min: 2, max: 3, error: 'Choisis 2 ou 3 joueurs.', hint: '' }, targetScore: null, removable: 'last',
  cleanDeal: ({ points = null }) => ({ points }), validateDeal: () => [], mapDeal: (d) => d,
  isPending: (d) => d.points === null,
  scoreDeal: (d, ids) => ({ scores: Object.fromEntries(ids.map((id) => [id, d.points])) }),
};
function roundStore() {
  const store = createStore(roundGame, memoryStorage());
  const ids = ['A', 'B'].map((n) => store.addPlayer(n).id);
  return { store, g: store.createGame(ids) };
}
test('manche en attente : ni nouvelle manche, ni fin de partie', () => {
  const { store, g } = roundStore();
  const d = store.addDeal(g.id, {});
  assert.throws(() => store.addDeal(g.id, { points: 1 }), /Une manche attend ses résultats\./);
  assert.throws(() => store.finishGame(g.id), /Une manche attend ses résultats\./);
  store.updateDeal(g.id, d.id, { points: 3 });
  store.addDeal(g.id, { points: 1 });
  store.finishGame(g.id);
});
test('manche en attente : seulement la dernière, et on peut corriger les autres', () => {
  const { store, g } = roundStore();
  const first = store.addDeal(g.id, { points: 1 });
  store.addDeal(g.id, {});
  store.updateDeal(g.id, first.id, { points: 2 });
  assert.equal(store.game(g.id).deals[1].points, null);
  assert.throws(() => store.updateDeal(g.id, first.id, {}), /Seule la dernière manche peut attendre ses résultats\./);
});
test('suppression réservée à la dernière manche', () => {
  const { store, g } = roundStore();
  const [a, b] = [1, 2].map((points) => store.addDeal(g.id, { points }));
  assert.throws(() => store.deleteDeal(g.id, a.id), /Seule la dernière manche peut être supprimée\./);
  store.deleteDeal(g.id, b.id);
  assert.equal(store.game(g.id).deals.length, 1);
});
test('import : manche en attente acceptée en dernier d\'une partie ouverte, refusée ailleurs', () => {
  const { store, g } = roundStore();
  store.addDeal(g.id, { points: 1 });
  store.addDeal(g.id, {});
  const file = JSON.parse(store.exportData());
  const importGame = (patch) => {
    const to = createStore(roundGame, memoryStorage());
    to.importData(JSON.stringify({ ...file, games: [{ ...file.games[0], ...patch }] }));
    return to.games()[0];
  };
  assert.equal(importGame({}).deals[1].points, null);
  assert.throws(() => importGame({ finishedAt: 1 }), /Sauvegarde refusée/);
  assert.throws(() => importGame({ deals: [...file.games[0].deals].reverse() }), /Sauvegarde refusée/);
});

test('une page restée ouverte ne met pas une manche en attente dans une partie terminée', () => {
  const { store, g } = roundStore();
  const d = store.addDeal(g.id, { points: 1 });
  store.finishGame(g.id);
  assert.throws(() => store.addDeal(g.id, {}), /Cette partie est terminée\./);
  assert.throws(() => store.updateDeal(g.id, d.id, {}), /Cette partie est terminée\./);
  assert.equal(store.game(g.id).deals.length, 1);
  const to = createStore(roundGame, memoryStorage());
  assert.equal(to.importData(store.exportData()).gamesAdded, 1, 'la sauvegarde reste réimportable');
});

test('une page restée ouverte n\'efface pas des résultats déjà saisis', () => {
  const { store, g } = roundStore();
  const d = store.addDeal(g.id, {});
  store.updateDeal(g.id, d.id, { points: 3 });
  assert.throws(() => store.updateDeal(g.id, d.id, {}), /Les résultats de cette manche sont déjà saisis\./);
  assert.equal(store.game(g.id).deals[0].points, 3);
});

test('une page restée ouverte ne change pas une partie terminée', () => {
  const { storage, store, ids } = setup();
  const g = store.createGame(ids);
  const first = store.addDeal(g.id, deal(ids[0]));
  const stale = createStore(tarot, storage, now);
  store.finishGame(g.id);
  assert.throws(() => stale.addDeal(g.id, deal(ids[1])), /Cette partie est terminée\./);
  assert.throws(() => stale.updateDeal(g.id, first.id, deal(ids[1])), /Cette partie est terminée\./);
  assert.throws(() => stale.deleteDeal(g.id, first.id), /Cette partie est terminée\./);
  assert.deepEqual(stale.game(g.id).deals, [first]);
  stale.reopenGame(g.id);
  stale.addDeal(g.id, deal(ids[1]));
  assert.equal(stale.game(g.id).deals.length, 2);
});

const seatType = {
  ...roundGame, storageKey: 'compteur-places', isPending: undefined,
  options: {
    defaults: { decks: {} },
    validate: () => null,
    clean: (o, ids, mapId = (x) => x) => ({
      decks: Object.fromEntries(Object.entries(o.decks).map(([id, d]) => [mapId(id), d]).filter(([id]) => ids.includes(id))),
    }),
  },
};
test('réglages par joueur : seuls ceux de la partie sont gardés', () => {
  const store = createStore(seatType, memoryStorage());
  const [a, b, c] = ['A', 'B', 'C'].map((n) => store.addPlayer(n).id);
  const g = store.createGame([a, b], { decks: { [a]: 'Elfes', [c]: 'Gobelins' } });
  assert.deepEqual(g.options.decks, { [a]: 'Elfes' });
});
test('réglages par joueur : ils suivent un joueur de même nom à l\'import', () => {
  const from = createStore(seatType, memoryStorage());
  const [a, b] = ['A', 'B'].map((n) => from.addPlayer(n).id);
  from.createGame([a, b], { decks: { [a]: 'Elfes' } });
  const to = createStore(seatType, memoryStorage());
  const local = to.addPlayer('a').id;
  to.importData(from.exportData());
  assert.deepEqual(to.games()[0].options.decks, { [local]: 'Elfes' });
});

test('les réglages peuvent dépendre du nombre de joueurs, sans bloquer le chargement', () => {
  const type = { ...seatType, options: { ...seatType.options,
    validate: (options, ids) => (ids && ids.length !== 2 ? 'Il faut 2 joueurs.' : null) } };
  const storage = memoryStorage();
  const store = createStore(type, storage);
  const ids = ['A', 'B', 'C'].map((n) => store.addPlayer(n).id);
  assert.throws(() => store.createGame(ids), /Il faut 2 joueurs/);
  store.createGame(ids.slice(0, 2));
  assert.equal(createStore(type, storage).games().length, 1);
});

test('entrée modifiable seulement si c\'est la dernière, avec les contrôles d\'une nouvelle', () => {
  const seen = [];
  const type = {
    ...roundGame, isPending: undefined, editable: 'last',
    validateNew: (deal, game) => { seen.push(game.deals.length); return null; },
  };
  const store = createStore(type, memoryStorage());
  const ids = ['A', 'B'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids);
  const input = { points: 1 };
  const first = store.addDeal(g.id, input);
  const last = store.addDeal(g.id, input);
  assert.throws(() => store.updateDeal(g.id, first.id, input), /Seule la dernière/);
  store.updateDeal(g.id, last.id, input);
  assert.deepEqual(seen, [0, 1, 1]);
});

test('un jeu peut refuser un changement de réglages selon la partie', () => {
  const type = { ...seatType, options: { ...seatType.options, validateChange: (next, game) => (game.deals.length ? 'Trop tard.' : null) } };
  const store = createStore(type, memoryStorage());
  const ids = ['A', 'B'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids);
  store.updateOptions(g.id, { decks: { [ids[0]]: 'Elfes' } });
  store.addDeal(g.id, { points: 1 });
  assert.throws(() => store.updateOptions(g.id, { decks: {} }), /Trop tard/);
});
