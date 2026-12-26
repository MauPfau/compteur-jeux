// Réglages d'une partie de 7 Wonders Duel, choisis à la création et modifiables ensuite : les extensions.
import { h } from '../../ui.js';
import { field } from '../../views/dealform.js';
import { EXPANSIONS } from './scoring.js';

export function optionsView(options, onChange) {
  return [
    field('Avec', Object.entries(EXPANSIONS).map(([key, label]) => h('label', { class: 'check-line' },
      h('input', { type: 'checkbox', checked: options[key], 'data-key': key, onchange: (e) => onChange({ ...options, [key]: e.target.checked }) }),
      h('span', {}, label)))),
    h('p', { class: 'hint' }, 'Sans extension, laisse les cases vides.'),
  ];
}
