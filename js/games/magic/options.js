// Réglages d'une partie de Magic, choisis à la création et modifiables ensuite : mode, points de vie de départ, decks.
import { h, ofName, parseWhole } from '../../ui.js';
import { field, seg } from '../../views/dealform.js';
import { MAX_DECK, START } from './state.js';

const MODE_CHOICES = [['commander', 'Commander', '40 points de vie'], ['classic', 'Classique', '20 points de vie']];

export function optionsView(options, onChange, players) {
  // Une saisie de texte ne redessine pas l'écran : on garde ici la dernière valeur,
  // sinon le champ suivant repartirait des réglages d'avant.
  let current = options;
  const update = (change, how) => {
    current = { ...current, ...change };
    onChange(current, how);
  };
  const typing = { redraw: false };

  const deckRow = ({ id, name }) => h('div', { class: 'deck-row' },
    h('label', { class: 'label', for: `deck-${id}` }, `Deck ${ofName(name)}`),
    h('input', {
      id: `deck-${id}`, type: 'text', maxlength: MAX_DECK, autocomplete: 'off', placeholder: 'Facultatif',
      value: current.decks[id] ?? '', 'data-key': `deck-${id}`,
      oninput: (e) => update({ decks: { ...current.decks, [id]: e.target.value } }, typing),
    }),
    current.mode === 'commander' && h('label', { class: 'check-line' },
      h('input', {
        type: 'checkbox', checked: !!current.partners[id], 'data-key': `partner-${id}`,
        onchange: (e) => update({ partners: { ...current.partners, [id]: e.target.checked } }, typing),
      }),
      h('span', {}, '2 commandants')));

  return [
    field('Mode', seg(MODE_CHOICES, current.mode, (mode) => update({ mode, life: START[mode] }), { label: 'Mode' })),
    h('div', { class: 'field' },
      h('label', { class: 'label', for: 'start-life' }, 'Points de vie de départ'),
      h('input', {
        id: 'start-life', class: 'target', type: 'text', inputmode: 'numeric', autocomplete: 'off', 'data-key': 'start-life',
        value: Number.isNaN(current.life) ? '' : String(current.life),
        oninput: (e) => update({ life: parseWhole(e.target.value) }, typing),
      })),
    players.length > 0 && field('Decks', players.map(deckRow)),
  ];
}
