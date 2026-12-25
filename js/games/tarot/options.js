// Réglage d'une partie de Tarot, choisi à la création : le nombre de donnes prévu (facultatif).
import { h, parseWhole, plural } from '../../ui.js';

export const DEFAULTS = { dealCount: null };

export const validateOptions = ({ dealCount }) => (dealCount === null || (Number.isSafeInteger(dealCount) && dealCount > 0)
  ? null : 'Le nombre de donnes doit être un nombre entier supérieur à zéro.');

/** L'écran garde le texte tapé ; il devient un nombre ici. Vide = pas de limite. */
export const cleanOptions = ({ dealCount }) => {
  if (typeof dealCount !== 'string') return { dealCount };
  return { dealCount: dealCount.trim() ? parseWhole(dealCount) : null };
};

/** « 5 donnes sur 12 », ou rien sans nombre prévu. */
export function describeOptions({ dealCount }, game) {
  if (!dealCount) return null;
  const played = game.deals.length;
  return played > dealCount
    ? `${plural(played, 'donne')} (${plural(dealCount, 'prévue')})`
    : `${plural(played, 'donne')} sur ${dealCount}`;
}

/** Donnes prévues jouées : l'app l'annonce, mais on peut en ajouter. */
export function ending(game) {
  const count = game.options?.dealCount;
  if (!count || game.deals.length < count) return null;
  return { message: count > 1 ? `Les ${count} donnes prévues sont jouées.` : 'La donne prévue est jouée.', canAdd: true };
}

export const optionsView = (options, onChange) => h('div', { class: 'field' },
  h('label', { class: 'label', for: 'deal-count' }, 'Nombre de donnes (facultatif)'),
  h('input', {
    id: 'deal-count', class: 'target', type: 'text', inputmode: 'numeric', autocomplete: 'off',
    'data-key': 'deal-count', 'aria-describedby': 'deal-count-hint', value: options.dealCount ?? '',
    oninput: (e) => onChange({ ...options, dealCount: e.target.value }, { redraw: false }),
  }),
  h('p', { class: 'hint', id: 'deal-count-hint' }, 'Laisse vide pour jouer sans limite.'));
