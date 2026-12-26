// Réglages d'une partie d'Harmonies, choisis à la création et modifiables ensuite.
import { h } from '../../ui.js';
import { field } from '../../views/dealform.js';

const MODULES = [
  ['spirits', 'Esprits de la nature'],
  ['sanctuaries', 'Sanctuaires (Crescendo)'],
  ['whispers', 'Murmures (Crescendo)'],
];

export function optionsView(options, onChange) {
  return [
    field('Avec', MODULES.map(([key, label]) => h('label', { class: 'check-line' },
      h('input', { type: 'checkbox', checked: options[key], 'data-key': key, onchange: (e) => onChange({ ...options, [key]: e.target.checked }) }),
      h('span', {}, label)))),
    h('p', { class: 'hint' }, 'Sans extension, laisse les cases vides. Pulse se joue sans réglage.'),
  ];
}
