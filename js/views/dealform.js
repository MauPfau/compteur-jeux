// Morceaux communs aux écrans de saisie d'une donne (ou d'une manche) de tous les jeux.
import { h, header, toast, confirmDialog, capital } from '../ui.js';
import { computeGame, gameEnding, pendingDeal } from '../results.js';

/** Boutons côte à côte dont un seul est choisi. options : [valeur, texte, petit texte][]. */
export function seg(options, current, onPick, { cols, label } = {}) {
  return h('div', { class: `seg ${cols ? `cols-${cols}` : ''}`, role: 'group', 'aria-label': label },
    options.map(([value, text, small]) => h('button', {
      type: 'button', 'aria-pressed': value === current ? 'true' : 'false', onclick: () => onPick(value),
    }, text, small && h('small', {}, small))));
}

export function field(label, ...content) {
  return h('fieldset', { class: 'field' }, h('legend', {}, label), ...content);
}

/**
 * Compteur « − n + ». `value` null : rien n'est encore saisi, « − » donne alors le minimum.
 * `key` permet à l'écran de rendre le focus au même bouton après un nouveau dessin (data-key).
 */
export function counter({ value, min = 0, max, label, key, onChange }) {
  const button = (sign, next, off, action) => h('button', {
    type: 'button', class: 'btn', 'data-key': `${key}${sign}`, 'aria-label': `${label} : ${action}`,
    'aria-disabled': off ? 'true' : null, onclick: () => { if (!off) onChange(next); },
  }, sign);
  return h('div', { class: 'counter', role: 'group', 'aria-label': label },
    button('−', Math.max(min, (value ?? min) - 1), value === min, 'moins'),
    h('output', { class: value === null ? 'muted' : '' }, value ?? '–'),
    button('+', (value ?? min) + 1, value === max, 'plus'));
}

/** Erreur de saisie, à placer dans `.sticky-action` au-dessus du bouton : elle reste visible où qu'on soit dans la page. */
export const problemBox = (text) => h('p', { class: 'neg problem', 'aria-live': 'polite' }, text);

/** Section dépliable ; `opened` (un Set) retient celles qui sont ouvertes d'un dessin à l'autre. */
export const fold = (opened, key, title, ...content) => h('details', {
  class: 'fold', open: opened.has(key),
  ontoggle: (e) => { if (e.target.open) opened.add(key); else opened.delete(key); },
}, h('summary', { 'data-key': key }, title), ...content);

/** Dessine l'écran puis rend le focus à l'élément qui l'avait (repéré par data-key). */
export function keepFocus(root, draw) {
  const key = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  draw();
  if (key) [...root.querySelectorAll('[data-key]')].find((el) => el.dataset.key === key)?.focus({ preventScroll: true });
}

/** Champ « Score visé », à la création d'une partie et dans ses réglages. */
export const targetField = (value, onInput) => h('div', { class: 'field' },
  h('label', { class: 'label', for: 'target' }, 'Score visé'),
  h('input', {
    id: 'target', class: 'target', type: 'text', inputmode: 'numeric', autocomplete: 'off', value,
    oninput: (e) => onInput(e.target.value),
  }));

/** Page affichée quand il n'y a rien à saisir. */
export const messagePage = (title, message, back) => h('section', { class: 'page' },
  header(title, { back }),
  h('p', { class: 'empty' }, message),
  h('a', { class: 'btn primary block', href: back }, 'Voir la partie'));

/**
 * Retrouve la partie et la donne à saisir ou à corriger.
 * Sans `dealId`, une manche qui attend ses résultats est reprise plutôt qu'en ouvrir une autre.
 * `locked` est la page à afficher s'il n'y a rien à saisir (partie terminée, ou toutes les
 * manches jouées), sinon null. `canRemove` : cette donne peut-elle être supprimée ?
 */
export function openDeal({ type, store, link }, gameId, dealId) {
  const game = store.game(gameId);
  if (!game) throw new Error('Partie introuvable.');
  const existing = dealId ? game.deals.find((d) => d.id === dealId) : pendingDeal(type, game);
  if (dealId && !existing) throw new Error(`${capital(type.dealWord)} introuvable.`);
  const back = link(`/partie/${gameId}`);
  let locked = null;
  if (game.finishedAt) {
    locked = messagePage('Partie terminée', `Cette partie est terminée : rouvre-la pour ajouter ou corriger une ${type.dealWord}.`, back);
  } else if (!existing) {
    const ending = gameEnding(type, game, computeGame(type, game).totals, store.playerName);
    if (ending && !ending.canAdd) locked = messagePage('Fin de partie', ending.message, back);
  }
  const number = existing ? game.deals.indexOf(existing) + 1 : game.deals.length + 1;
  const canRemove = !!existing && (type.removable !== 'last' || existing === game.deals.at(-1));
  return { game, existing, number, back, locked, canRemove };
}

/** Enregistre la donne (nouvelle ou corrigée) puis revient à la partie. */
export function saveDeal({ type, store, go, link }, game, existing, deal, message) {
  try {
    if (existing) store.updateDeal(game.id, existing.id, deal);
    else store.addDeal(game.id, deal);
    toast(message ?? `${capital(type.dealWord)} ${existing ? 'modifiée' : 'enregistrée'}.`);
    go(link(`/partie/${game.id}`));
  } catch (err) {
    toast(err.message, 'error');
  }
}

/** Supprime la donne après confirmation, puis revient à la partie. */
export async function removeDeal({ type, store, go, link }, game, existing, number) {
  const ok = await confirmDialog(`Supprimer la ${type.dealWord} n° ${number} ? Les scores seront recalculés.`, { ok: 'Supprimer', danger: true });
  if (!ok) return;
  try {
    store.deleteDeal(game.id, existing.id);
    toast(`${capital(type.dealWord)} supprimée.`);
  } catch (err) {
    toast(err.message, 'error');
  }
  go(link(`/partie/${game.id}`));
}
