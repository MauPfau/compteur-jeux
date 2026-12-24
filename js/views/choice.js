// Page d'entrée : à quoi on joue ?
import { h, header, plural } from '../ui.js';

/** État d'un jeu, affiché sur sa tuile. */
export function tileStatus(store) {
  if (store.currentGame()) return 'Partie en cours';
  const n = store.games().length;
  return n ? plural(n, 'partie') : 'Aucune partie';
}

/**
 * @param {object[]} games types de jeux
 * @param {(type: object) => object} storeOf magasin de données d'un jeu
 */
export function choiceView({ games, storeOf }) {
  return h('section', { class: 'page' },
    header('Compteur de points'),
    h('h2', { class: 'choice-title' }, 'À quoi on joue ?'),
    h('ul', { class: 'tiles' }, games.map((type) => {
      const store = storeOf(type);
      return h('li', {}, h('a', { class: `tile ${store.currentGame() ? 'live' : ''}`, href: `#/${type.id}` },
        h('span', { class: 'tile-name' }, type.name),
        h('span', { class: 'tile-status' }, tileStatus(store))));
    })));
}
