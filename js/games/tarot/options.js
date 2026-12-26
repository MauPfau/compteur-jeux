// Réglages d'une partie de Tarot, choisis à la création et modifiables ensuite et facultatifs : nombre de donnes prévu, positions à la table.
import { h, ofName, parseWhole, plural } from '../../ui.js';
import { seg } from '../../views/dealform.js';
import { POSITIONS, canHavePositions, completePositions, movePlayer, validPositions } from './positions.js';

export const DEFAULTS = { dealCount: null, positions: null };

export function validateOptions({ dealCount, positions }) {
  if (dealCount !== null && !(Number.isSafeInteger(dealCount) && dealCount > 0)) return 'Le nombre de donnes doit être un nombre entier supérieur à zéro.';
  if (positions !== null && !validPositions(positions)) return 'Les positions à la table sont mal formées.';
  return null;
}

/** L'écran garde le texte tapé ; il devient un nombre ici. Vide = pas de limite. */
function cleanCount(dealCount) {
  if (typeof dealCount !== 'string') return dealCount;
  return dealCount.trim() ? parseWhole(dealCount) : null;
}

export function cleanOptions({ dealCount, positions }, playerIds, mapId = (id) => id) {
  const mapped = positions && canHavePositions(playerIds)
    ? completePositions(Object.fromEntries(Object.entries(positions).map(([id, p]) => [mapId(id), p])), playerIds) : null;
  return { dealCount: cleanCount(dealCount), positions: mapped };
}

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

export function optionsView(options, onChange, players) {
  // Une saisie de texte ne redessine pas l'écran : on garde ici la dernière valeur,
  // sinon le champ suivant repartirait des réglages d'avant.
  let current = options;
  const update = (change, how) => {
    current = { ...current, ...change };
    onChange(current, how);
  };
  const ids = players.map((p) => p.id);
  const positions = current.positions && completePositions(current.positions, ids);

  return [
    h('div', { class: 'field' },
      h('label', { class: 'label', for: 'deal-count' }, 'Nombre de donnes (facultatif)'),
      h('input', {
        id: 'deal-count', class: 'target', type: 'text', inputmode: 'numeric', autocomplete: 'off',
        'data-key': 'deal-count', 'aria-describedby': 'deal-count-hint', value: current.dealCount ?? '',
        oninput: (e) => update({ dealCount: e.target.value }, { redraw: false }),
      }),
      h('p', { class: 'hint', id: 'deal-count-hint' }, 'Laisse vide pour jouer sans limite.')),
    canHavePositions(ids) && h('div', { class: 'field' },
      h('label', { class: 'check-line flush' },
        h('input', {
          type: 'checkbox', checked: !!positions, 'data-key': 'positions',
          onchange: (e) => update({ positions: e.target.checked ? {} : null }),
        }),
        h('span', { class: 'item-title' }, 'Positions à la table (facultatif)')),
      positions && players.map(({ id, name }) => h('div', { class: 'position-row' },
        h('span', { class: 'position-name', title: name }, name),
        seg(POSITIONS, positions[id], (p) => update({ positions: movePlayer(positions, id, p) }), { label: `Position ${ofName(name)}` }))),
      positions && h('p', { class: 'hint' }, 'Touche une place pour la donner à un joueur : si elle est prise, les deux échangent.')),
  ];
}
