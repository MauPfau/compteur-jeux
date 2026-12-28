// Réglages d'une partie d'Harmonies, choisis à la création et modifiables ensuite.
import { h } from '../../ui.js';
import { field, seg } from '../../views/dealform.js';
import { SIDES } from './scoring.js';

const MODULES = [
  ['spirits', 'Esprits de la nature'],
  ['sanctuaries', 'Sanctuaires (Crescendo)'],
  ['whispers', 'Murmures (Crescendo)'],
];

export function optionsView(options, onChange) {
  return [
    field('Face du plateau (facultatif)',
      seg([...Object.entries(SIDES).map(([side, name]) => [side, side, name]), [null, 'Non notée']], options.side,
        (side) => onChange({ ...options, side }), { cols: 2, label: 'Face du plateau' }),
      h('p', { class: 'hint' }, 'Notée pour mémoire : elle ne change aucun point.')),
    field('Avec', MODULES.map(([key, label]) => h('label', { class: 'check-line' },
      h('input', { type: 'checkbox', checked: options[key], 'data-key': key, onchange: (e) => onChange({ ...options, [key]: e.target.checked }) }),
      h('span', {}, label)))),
    h('p', { class: 'hint' }, 'Sans extension, laisse les cases vides. Pulse se joue sans réglage.'),
  ];
}
