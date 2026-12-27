// Fiche d'un jeu, ouverte par le bouton « i » de sa tuile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../js/games.js';
import { kindText, playersText } from '../js/views/about.js';

test('chaque jeu dit ce que fait l\'app, en peu de mots', () => {
  for (const { id, about } of GAMES) {
    assert.ok(about, `${id} : champ about manquant`);
    assert.match(about.text, /^\p{Lu}.*\.$/u, `${id} : une phrase`);
    assert.ok(about.text.length <= 120, `${id} : phrase de ${about.text.length} caractères`);
    assert.ok(about.points.length >= 2 && about.points.length <= 3, `${id} : 2 ou 3 points forts`);
    for (const point of about.points) assert.ok(point.length > 0 && point.length <= 70, `${id} : « ${point} »`);
  }
});

test('compteur de points ou app companion', () => {
  assert.equal(kindText({ companion: true }), 'App companion');
  assert.equal(kindText({}), 'Compteur de points');
  assert.deepEqual(GAMES.filter((g) => g.about.companion).map((g) => g.id), ['magic', 'zombicide', 'loupgarou', 'echecs']);
});

test('nombre de joueurs', () => {
  assert.equal(playersText({ min: 3, max: 5 }), '3 à 5 joueurs');
  assert.equal(playersText({ min: 2, max: 2 }), '2 joueurs');
});
