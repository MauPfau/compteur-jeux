import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute } from '../js/routes.js';
import { tileStatus } from '../js/views/choice.js';

const ids = ['tarot', 'uno'];
test('adresses : choix du jeu, jeu, page inconnue', () => {
  for (const hash of ['', '#', '#/']) assert.deepEqual(parseRoute(hash, ids), { page: 'choice' });
  assert.deepEqual(parseRoute('#/tarot', ids), { page: 'game', gameId: 'tarot', path: '/' });
  assert.deepEqual(parseRoute('#/uno/', ids), { page: 'game', gameId: 'uno', path: '/' });
  assert.deepEqual(parseRoute('#/uno/partie/ab-1/donne', ids), { page: 'game', gameId: 'uno', path: '/partie/ab-1/donne' });
  assert.deepEqual(parseRoute('#/belote', ids), { page: 'unknown' });
});
test('les anciennes adresses renvoient vers le Tarot', () => {
  for (const p of ['nouvelle', 'joueurs', 'stats', 'regles', 'sauvegarde', 'partie/ab-1', 'partie/ab-1/donne/cd-2']) {
    assert.deepEqual(parseRoute(`#/${p}`, ids), { page: 'redirect', to: `#/tarot/${p}` });
  }
});
test('état affiché sur la tuile d\'un jeu', () => {
  const store = (current, n) => ({ currentGame: () => current, games: () => Array(n).fill({}) });
  assert.equal(tileStatus(store({}, 3)), 'Partie en cours');
  assert.equal(tileStatus(store(null, 0)), 'Aucune partie');
  assert.equal(tileStatus(store(null, 1)), '1 partie');
  assert.equal(tileStatus(store(null, 12)), '12 parties');
});
