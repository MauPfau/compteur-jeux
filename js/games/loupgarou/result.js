// Partie terminée.
import { h, header } from '../../ui.js';

export const resultView = ({ type, link }) => h('section', { class: 'page' }, header(type.name, { back: link('/') }));
