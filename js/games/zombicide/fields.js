// Champs communs aux écrans de Zombicide : fenêtre, choix d'un joueur ou d'un survivant, liste de textes.
import { h } from '../../ui.js';
import { BOXES } from './data.js';
import { MAX_TEXT } from './state.js';

/** Fenêtre ajoutée dans la page : elle disparaît avec elle, par exemple au bouton retour du téléphone. */
export function openDialog(root, label, content) {
  const dlg = h('dialog', { class: 'dialog zc-dialog', 'aria-label': label }, content);
  dlg.addEventListener('close', () => dlg.remove());
  root.append(dlg);
  dlg.showModal();
  return dlg;
}

/** Résumé d'un bilan (`recap`), un bloc par survivant. */
export const recapList = (entries, cls = '') => entries.map(({ name, lines }) => h('div', { class: `zc-recap ${cls}` },
  h('span', { class: 'item-title' }, name), h('ul', {}, lines.map((line) => h('li', {}, line)))));

/** @param {[string, string][]} options valeur et texte */
export const select = ({ options, value, label, key, onChange }) => h('select', {
  class: 'zc-select', 'aria-label': label, 'data-key': key, onchange: (e) => onChange(e.target.value),
}, options.map(([v, text]) => h('option', { value: v, selected: v === value }, text)));

/** Joueur qui tient un survivant ; `value` null : personne. */
export const playerSelect = ({ players, value, onChange, ...how }) => select({
  ...how, options: [['', 'Personne'], ...players.map((p) => [p.id, p.name])], value: value ?? '', onChange: (v) => onChange(v || null),
});

export const textInput = ({ value, label, key, placeholder, onInput, onEnter, listId }) => h('input', {
  type: 'text', maxlength: MAX_TEXT, autocomplete: 'off', enterkeyhint: 'done', value, placeholder, 'aria-label': label, 'data-key': key, list: listId,
  oninput: (e) => onInput?.(e.target.value),
  onkeydown: (e) => { if (e.key === 'Enter' && onEnter) { e.preventDefault(); onEnter(); } },
});

/** Choix « Autre personnage… » : le nom est dans `text`. */
export const OTHER = '*';
export const noPick = () => ({ choice: '', text: '' });
/** Nom choisi, ou '' : `pick` vient de `survivorPicker`. */
export const pickedName = (pick) => (pick.choice === OTHER ? pick.text.trim() : pick.choice);

/**
 * Un survivant parmi ceux des boîtes choisies, ou un nom libre. `onChange` demande un nouveau dessin.
 * @param {{pick: {choice: string, text: string}, free: Record<string, string[]>, none: string}} data `none` : texte sans choix
 */
export const survivorPicker = ({ pick, free, none, label, key, onChange }) => [
  h('select', { class: 'zc-select', 'aria-label': label, 'data-key': key, onchange: (e) => onChange({ ...pick, choice: e.target.value }) },
    h('option', { value: '' }, none),
    Object.entries(free).filter(([, names]) => names.length).map(([box, names]) => h('optgroup', { label: BOXES[box] },
      names.map((name) => h('option', { value: name, selected: name === pick.choice }, name)))),
    h('option', { value: OTHER, selected: pick.choice === OTHER }, 'Autre personnage…')),
  pick.choice === OTHER && textInput({
    value: pick.text, label: `${label} : nom`, key: `${key}-text`, placeholder: 'Nom du personnage', onInput: (text) => { pick.text = text; },
  }),
];

/**
 * Liste de textes courts, avec un champ pour en ajouter. Le texte tapé reste dans `drafts[key]` : l'écran l'ajoute
 * lui-même en passant à la suite (`addText`), pour qu'un oubli du bouton « Ajouter » ne perde rien.
 */
export const textList = ({ items, drafts, label, key, placeholder, suggestions = [], onAdd, onRemove }) => h('div', { class: 'zc-texts' },
  items.length > 0 && h('ul', {}, items.map((text, i) => h('li', {},
    h('span', { class: 'grow item-title' }, text),
    h('button', { type: 'button', class: 'btn small ghost', 'aria-label': `Retirer ${text}`, onclick: () => onRemove(i) }, 'Retirer')))),
  addField({ drafts, label, key, placeholder, suggestions, onAdd }));

export function addField({ drafts, label, key, placeholder, suggestions = [], onAdd }) {
  const listId = suggestions.length ? `list-${key}` : null;
  return h('div', { class: 'row' },
    textInput({ value: drafts[key] ?? '', label, key, placeholder, listId, onInput: (text) => { drafts[key] = text; }, onEnter: onAdd }),
    listId && h('datalist', { id: listId }, suggestions.map((value) => h('option', { value }))),
    h('button', { type: 'button', class: 'btn', onclick: onAdd }, 'Ajouter'));
}
