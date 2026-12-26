// Symboles des catégories d'Harmonies, dessinés pour l'app : tracés d'un SVG de 24 × 24, d'une seule couleur.
import { h } from '../../ui.js';

export const SYMBOLS = {
  trees: 'M12 2a6.5 6.5 0 0 0-3 12.3V15h2v7h2v-7h2v-.7A6.5 6.5 0 0 0 12 2z',
  mountains: 'M1.5 20 9 5.5l4.2 7.3 2.4-3.6L22.5 20z',
  fields: 'M12 1.5c2 2 2 4.5 0 6.5-2-2-2-4.5 0-6.5zM5.5 7.5c3.3 0 5.5 2 5.5 5-3.3 0-5.5-2-5.5-5zM18.5 7.5c0 3-2.2 5-5.5 5 0-3 2.2-5 5.5-5zM5.5 13.5c3.3 0 5.5 2 5.5 5-3.3 0-5.5-2-5.5-5zM18.5 13.5c0 3-2.2 5-5.5 5 0-3 2.2-5 5.5-5zM11.25 9h1.5v13.5h-1.5z',
  buildings: 'M12 2.5 2 11h2.8v10.5H10V15h4v6.5h5.2V11H22z',
  water: 'M12 2c4.2 5.2 6.8 8.7 6.8 12.5a6.8 6.8 0 0 1-13.6 0C5.2 10.7 7.8 7.2 12 2z',
  animals: 'M12 12c3 0 6 3.2 6 6.2 0 2-1.5 3.3-3.3 3.3-1 0-1.7-.5-2.7-.5s-1.7.5-2.7.5C7.5 21.5 6 20.2 6 18.2 6 15.2 9 12 12 12zM8.7 3a2.2 2.9 0 1 0 .01 0zM15.3 3a2.2 2.9 0 1 0 .01 0zM4 8.5a2 2.6 0 1 0 .01 0zM20 8.5a2 2.6 0 1 0 .01 0z',
  sanctuaries: 'M2.5 3.5h19v3.3h-2.3V21.5h-3.2V12H8v9.5H4.8V6.8H2.5zM8 6.8V9h8V6.8z',
  spirit: 'M12 1.5l2.8 7.7 7.7 2.8-7.7 2.8L12 22.5l-2.8-7.7L1.5 12l7.7-2.8z',
  whispers: 'M3 3.5h18v13h-8.5L7 21.5v-5H3z',
};

/** Le symbole d'une catégorie ; toujours accompagné de son nom ou d'un texte pour les lecteurs d'écran. */
export const symbol = (key) => h('svg', { class: 'cat-symbol', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d: SYMBOLS[key], 'fill-rule': 'evenodd' }));
