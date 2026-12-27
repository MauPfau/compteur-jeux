// Page d'entrée : à quoi on joue ?
import { h, capital, emblemUrl, fmt, plural, signed } from '../ui.js';
import { computeGame, missingSheets, nameList, sideNamer, sidesOf } from '../results.js';
import { openAbout } from './about.js';
import { progress } from './sheet.js';

/** État d'un jeu, affiché sur sa tuile. */
export function tileStatus(store, gameWord = 'partie') {
  if (store.currentGame()) return `${capital(gameWord)} en cours`;
  const n = store.games().length;
  return n ? plural(n, gameWord) : `Aucune ${gameWord}`;
}

/** Où en est la partie en cours : « Anne mène avec 120 points ». null s'il n'y en a pas. */
export function leaderText(type, store) {
  const game = store.currentGame();
  if (!game) return null;
  if (type.liveText) return type.liveText(game, store.playerName);
  if (missingSheets(type, game).length) return progress(type, game);
  const { ranking, deals } = computeGame(type, game);
  if (!deals.some((d) => d.result)) return plural(game.playerIds.length, 'joueur');
  const name = sideNamer(type, game.playerIds, store.playerName);
  const first = ranking.filter((r) => r.rank === 1);
  if (first.length > 1) return `Égalité en tête : ${nameList(first.map((r) => name(r.id)))}`;
  const [{ id, total }] = first;
  const team = sidesOf(type, game.playerIds).find((s) => s.id === id).playerIds.length > 1;
  return `${name(id)} ${team ? 'mènent' : 'mène'} avec ${total < 0 ? signed(total) : fmt(total)} point${Math.abs(total) > 1 ? 's' : ''}`;
}

/** Le jeu de la partie en cours la plus récente passe devant, sinon le dernier jeu joué. Les autres gardent leur place. */
export function tileOrder(games, storeOf) {
  const last = (type) => {
    const store = storeOf(type);
    const current = store.currentGame();
    return { type, live: !!current, at: current?.updatedAt ?? Math.max(0, ...store.games().map((g) => g.updatedAt)) };
  };
  const [first] = games.map(last).sort((a, b) => b.live - a.live || b.at - a.at);
  return [first.type, ...games.filter((g) => g !== first.type)];
}

/**
 * @param {object[]} games types de jeux
 * @param {(type: object) => object} storeOf magasin de données d'un jeu
 */
export function choiceView({ games, storeOf }) {
  const root = h('section', { class: 'page' },
    h('header', { class: 'hello' },
      h('p', {}, 'Compteur de points'),
      h('h1', {}, 'À quoi on joue ?')),
    h('ul', { class: 'tiles' }, tileOrder(games, storeOf).map((type, i) => {
      const store = storeOf(type);
      const live = !!store.currentGame();
      return h('li', {}, h('a', {
        class: 'tile', href: `#/${type.id}`, 'data-game': type.id, style: `--emblem:${emblemUrl(type)}`,
      },
      live && h('span', { class: 'tile-badge' }, i === 0 ? tileStatus(store, type.gameWord) : 'En cours'),
      h('span', { class: 'tile-name' }, type.name),
      h('span', { class: 'tile-status' }, leaderText(type, store) ?? tileStatus(store, type.gameWord))),
      // À côté du lien, pas dedans : toucher le « i » n'ouvre pas le jeu.
      h('button', {
        type: 'button', class: 'tile-info', 'data-game': type.id, 'aria-haspopup': 'dialog',
        'aria-label': `${type.name} : ce que fait l'app`, onclick: () => openAbout(root, type),
      }, h('span', { 'aria-hidden': 'true' }, 'i')));
    })));
  return root;
}
