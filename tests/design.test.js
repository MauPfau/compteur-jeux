// Apparence : chaque jeu a sa couleur et son emblème, et les textes restent lisibles en clair et en sombre.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../js/games.js';
import { createStore, memoryStorage } from '../js/store.js';
import { leaderText, tileOrder, tileStatus } from '../js/views/choice.js';
import { uno } from '../js/games/uno/index.js';
import { coinche } from '../js/games/coinche/index.js';
import { harmonies } from '../js/games/harmonies/index.js';
import { rows } from '../js/games/harmonies/scoring.js';

const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
const [lightCss, darkCss] = css.split('@media (prefers-color-scheme: dark)');

/** Variables de couleur déclarées pour un sélecteur. */
function tokens(source, selector) {
  const start = source.indexOf(`${selector} {`);
  if (start < 0) return {};
  const block = source.slice(start, source.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
}

const luminance = (hex) => [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS = [
  ['on-game', 'game'], ['game-ink', 'bg'], ['game-ink', 'surface'], ['game-ink', 'game-soft'],
  ['text', 'bg'], ['text', 'surface'], ['text', 'game-soft'], ['muted', 'bg'], ['muted', 'surface'], ['muted', 'surface-2'], ['muted', 'game-soft'],
  ['pos', 'surface'], ['neg', 'surface'], ['neg', 'bg'], ['pos', 'game-soft'], ['neg', 'game-soft'], ['bg', 'danger'],
  ['bg', 'pos'], ['bg', 'neg'], ['pos', 'pos-soft'], ['neg', 'neg-soft'], ['text', 'pos-soft'], ['text', 'neg-soft'],
];

test('chaque jeu a sa couleur et son emblème', () => {
  for (const { id, emblem } of GAMES) {
    assert.match(emblem, /^<(path|g|rect)/, id);
    for (const source of [lightCss, darkCss]) {
      assert.deepEqual(Object.keys(tokens(source, `[data-game='${id}']`)).sort(), ['game', 'game-ink', 'game-soft'], id);
    }
  }
});

test('contraste d\'au moins 4,5 pour tous les textes, en clair et en sombre', () => {
  const root = tokens(lightCss, ':root');
  for (const [mode, source] of [['clair', lightCss], ['sombre', darkCss]]) {
    for (const { id } of GAMES) {
      const t = { ...root, ...tokens(source, ':root'), ...tokens(source, `[data-game='${id}']`) };
      for (const [fg, bg] of PAIRS) {
        const c = contrast(t[fg], t[bg]);
        assert.ok(c >= 4.5, `${mode}, ${id} : ${fg} sur ${bg} = ${c.toFixed(2)}`);
      }
    }
  }
});

test('feuille d\'Harmonies : chiffres lisibles sur la couleur de chaque catégorie', () => {
  const keys = rows({ sanctuaries: true, spirits: true, whispers: true }).map(({ key }) => key);
  const root = tokens(lightCss, ':root');
  for (const [mode, source] of [['clair', lightCss], ['sombre', darkCss]]) {
    const { text } = { ...root, ...tokens(source, ':root') };
    const cats = tokens(source, '.harmonies-sheet');
    for (const key of keys) {
      assert.ok(cats[`cat-${key}`], `${mode} : --cat-${key}`);
      const c = contrast(text, cats[`cat-${key}`]);
      assert.ok(c >= 4.5, `${mode}, ${key} = ${c.toFixed(2)}`);
    }
  }
});

test('Loup-Garou : écran de nuit lisible', () => {
  const night = tokens(css, '.lg-night');
  for (const [a, b] of [['text', 'bg'], ['text', 'surface'], ['muted', 'bg'], ['muted', 'surface'], ['on-game', 'game'], ['game-ink', 'surface'], ['game-ink', 'game-soft']]) {
    assert.ok(contrast(night[a], night[b]) >= 4.5, `${a} sur ${b}`);
  }
});

const open = (type, names, options) => {
  const store = createStore(type, memoryStorage());
  const ids = names.map((n) => store.addPlayer(n).id);
  return { store, ids, game: store.createGame(ids, options) };
};

test('tuile : qui mène la partie en cours', () => {
  const { store, ids, game } = open(uno, ['Anne', 'Benoît', 'Chloé']);
  assert.equal(leaderText(uno, store), '3 joueurs');
  store.addDeal(game.id, { winnerId: ids[1], hands: [{ playerId: ids[0], points: 1 }, { playerId: ids[2], points: 0 }] });
  assert.equal(leaderText(uno, store), 'Benoît mène avec 1 point');
  store.addDeal(game.id, { winnerId: ids[0], hands: [{ playerId: ids[1], points: 1 }, { playerId: ids[2], points: 0 }] });
  assert.equal(leaderText(uno, store), 'Égalité en tête : Anne et Benoît');
  store.finishGame(game.id);
  assert.equal(leaderText(uno, store), null);
});

test('tuile : une équipe mène au pluriel, des catégories à compter se comptent', () => {
  const c = open(coinche, ['Anne', 'Benoît', 'Chloé', 'David']);
  assert.equal(leaderText(coinche, c.store), '4 joueurs');
  const h = open(harmonies, ['Anne', 'Benoît']);
  assert.equal(leaderText(harmonies, h.store), 'Catégories comptées : 0 sur 6');
});

test('ordre des tuiles : la partie en cours la plus récente devant, sinon le dernier jeu joué', () => {
  const type = (id) => ({ id });
  const games = ['a', 'b', 'c'].map(type);
  const order = (data) => tileOrder(games, (t) => ({
    games: () => data[t.id] ?? [], currentGame: () => (data[t.id] ?? []).find((g) => !g.finishedAt) ?? null,
  })).map((t) => t.id).join('');
  assert.equal(order({}), 'abc');
  assert.equal(order({ b: [{ updatedAt: 5, finishedAt: 5 }], a: [{ updatedAt: 3, finishedAt: 3 }] }), 'bac');
  assert.equal(order({ b: [{ updatedAt: 5, finishedAt: 5 }], c: [{ updatedAt: 1 }] }), 'cab');
});

test('tuile : texte propre au jeu', () => {
  const type = { ...uno, liveText: (g, name) => g.playerIds.map(name).join(' · ') };
  const { store } = open(type, ['Anne', 'Benoît']);
  assert.equal(leaderText(type, store), 'Anne · Benoît');
});

test('un message bref ne bloque pas les boutons qu\'il recouvre', () => {
  const start = css.indexOf('.toast {');
  assert.match(css.slice(start, css.indexOf('}', start)), /pointer-events: none/);
});

test('tuile : mot propre au jeu', () => {
  const store = createStore(uno, memoryStorage());
  assert.equal(tileStatus(store, 'campagne'), 'Aucune campagne');
  assert.equal(tileStatus(store), 'Aucune partie');
});
