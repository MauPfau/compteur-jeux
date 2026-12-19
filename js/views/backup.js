import { h, header } from '../ui.js';

export function backupView() {
  return h('section', { class: 'page' }, header('Bientôt', { back: '#/' }), h('p', { class: 'empty' }, 'Page en construction.'));
}
