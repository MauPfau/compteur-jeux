import { h, header } from '../ui.js';

export function statsView() {
  return h('section', { class: 'page' }, header('Bientôt', { back: '#/' }), h('p', { class: 'empty' }, 'Page en construction.'));
}
