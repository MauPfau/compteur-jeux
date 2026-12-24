// Réglages d'une partie d'Harmonies, choisis à la création.
import { h } from '../../ui.js';
import { field, seg } from '../../views/dealform.js';

const SIDE_CHOICES = [['A', 'A', 'rivière'], ['B', 'B', 'îles'], ['C', 'C', 'Crescendo'], ['D', 'D', 'Crescendo']];
const MODULES = [
  ['spirits', 'Esprits de la nature'],
  ['sanctuaries', 'Sanctuaires (Crescendo)'],
  ['whispers', 'Murmures (Crescendo)'],
];

export function optionsView(options, onChange) {
  return [
    field('Face du plateau', seg(SIDE_CHOICES, options.side, (side) => onChange({ ...options, side }), { label: 'Face du plateau' })),
    field('Avec', MODULES.map(([key, label]) => h('label', { class: 'check-line' },
      h('input', { type: 'checkbox', checked: options[key], 'data-key': key, onchange: (e) => onChange({ ...options, [key]: e.target.checked }) }),
      h('span', {}, label)))),
    h('p', { class: 'hint' }, 'Sans extension, laisse les cases vides. Pulse se joue sans réglage.'),
  ];
}
