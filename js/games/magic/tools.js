// Outils de table (annuler, tirages, journal) et fin d'une partie de Magic.
import { h, fill, confirmDialog, fmtTime, ofName, toast } from '../../ui.js';
import { fold, keepFocus } from '../../views/dealform.js';
import { deleteGamesMessage } from '../../views/home.js';
import { nameList } from '../../results.js';
import { describeAction, gameState } from './state.js';

/** Tirage de 1 à `sides`. */
export const roll = (sides, random = Math.random) => 1 + Math.floor(random() * sides);

/** Termine la partie : un gagnant, ou plusieurs pour un match nul. */
export function finishWith(store, gameId, winnerIds) {
  store.addDeal(gameId, { kind: 'winner', winnerIds });
  store.finishGame(gameId);
}

/** Journal des changements, du plus récent au plus ancien. */
export const journal = (game, name) => (game.deals.length
  ? h('ol', { class: 'mtg-journal', reversed: true }, [...game.deals].reverse().map((d) => h('li', {},
    h('span', { class: 'muted' }, fmtTime(d.createdAt)), ` ${describeAction(d, name)}`)))
  : h('p', { class: 'hint' }, 'Aucun changement pour l\'instant.'));

/** Supprime la partie après confirmation, puis revient à l'accueil du jeu. */
export async function removeGame({ type, store, go, link }, game) {
  if (!await confirmDialog(deleteGamesMessage([game], type.dealWord), { ok: 'Supprimer', danger: true })) return;
  try {
    store.deleteGame(game.id);
    toast('Partie supprimée.');
  } catch (err) {
    toast(err.message, 'error');
  }
  go(link('/'));
}

/** L'appui est-il en dehors de ce rectangle ? La marge intérieure d'une fenêtre en fait partie. */
export const isOutside = (rect, { clientX: x, clientY: y }) => x < rect.left || x > rect.right || y < rect.top || y > rect.bottom;

/** Boîte de dialogue ajoutée dans la page : elle disparaît avec elle. */
export function openDialog(root, attrs, content) {
  const dlg = h('dialog', { ...attrs, class: `dialog mtg-dialog ${attrs.class ?? ''}` }, content);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg && isOutside(dlg.getBoundingClientRect(), e)) dlg.close(); });
  root.append(dlg);
  dlg.showModal();
  return dlg;
}

/** « Victoire de Léa », « Match nul entre Léa et Tom », ou null si personne n'est désigné. */
export function outcome(game, name) {
  const { winnerIds } = gameState(game);
  if (winnerIds.length > 1) return `Match nul entre ${nameList(winnerIds.map(name))}`;
  return winnerIds.length ? `Victoire ${ofName(name(winnerIds[0]))}` : null;
}

/**
 * Demande qui a gagné : un nom, ou plusieurs pour un match nul. Les joueurs hors jeu restent proposés,
 * car les derniers peuvent perdre en même temps.
 * @param {(winnerIds: string[]) => void} onPick
 */
export function askWinner(root, game, name, onPick) {
  const { alive, outOrder } = gameState(game);
  const candidates = [...alive, ...[...outOrder].reverse()];
  let picked = alive.length === 1 ? alive : [];
  const body = h('div', { class: 'mtg-detail' });

  const label = () => {
    if (!picked.length) return 'Choisis au moins un joueur';
    return `Terminer : ${picked.length > 1 ? 'match nul' : `victoire ${ofName(name(picked[0]))}`}`;
  };
  const draw = () => keepFocus(body, () => fill(body,
    h('h2', {}, 'Qui a gagné ?'),
    h('p', { class: 'hint' }, 'Touche plusieurs noms pour un match nul.'),
    h('div', { class: 'chips', role: 'group', 'aria-label': 'Gagnants' }, candidates.map((id) => {
      const on = picked.includes(id);
      return h('button', {
        type: 'button', class: `chip ${on ? 'on' : ''}`, 'aria-pressed': on ? 'true' : 'false', 'data-key': id,
        onclick: () => { picked = candidates.filter((x) => (x === id ? !on : picked.includes(x))); draw(); },
      }, name(id), !alive.includes(id) && h('span', { class: 'muted small' }, 'hors jeu'));
    })),
    h('div', { class: 'mtg-choices mtg-actions' },
      h('button', {
        type: 'button', class: 'btn primary block', disabled: !picked.length, onclick: () => { dlg.close(); onPick(picked); },
      }, label()),
      h('button', { type: 'button', class: 'btn ghost block', onclick: () => dlg.close() }, 'Continuer la partie'))));

  draw();
  const dlg = openDialog(root, { 'aria-label': 'Qui a gagné ?' }, body);
}

/**
 * Menu des outils.
 * @param {{root: HTMLElement, undo: () => void, finish: () => void}} board écran de la partie
 */
export function openTools(ctx, gameId, { root, undo, finish }) {
  const { store, link } = ctx;
  const name = store.playerName;
  const opened = new Set();
  const body = h('div', { class: 'mtg-detail' });
  const drawn = h('p', { class: 'mtg-drawn', role: 'status' });
  const show = (text) => () => { drawn.textContent = text(); };
  const one = (list) => list[roll(list.length) - 1];

  const draw = () => {
    const game = store.game(gameId);
    const last = game.deals.at(-1);
    fill(body,
      h('h2', {}, 'Outils'),
      h('button', { type: 'button', class: 'btn block', disabled: !last, onclick: () => { undo(); if (store.game(gameId)) draw(); } },
        last ? `Annuler « ${describeAction(last, name)} »` : 'Rien à annuler'),
      h('h3', {}, 'Tirage au sort'),
      h('div', { class: 'mtg-draws' },
        h('button', { type: 'button', class: 'btn', onclick: show(() => `${name(one(game.playerIds))} commence`) }, 'Premier joueur'),
        h('button', { type: 'button', class: 'btn', onclick: show(() => one(['Pile', 'Face'])) }, 'Pile ou face'),
        h('button', { type: 'button', class: 'btn', onclick: show(() => `Dé à 6 faces : ${roll(6)}`) }, 'Dé à 6'),
        h('button', { type: 'button', class: 'btn', onclick: show(() => `Dé à 20 faces : ${roll(20)}`) }, 'Dé à 20')),
      drawn,
      fold(opened, 'journal', 'Journal des changements', journal(game, name)),
      h('div', { class: 'mtg-choices' },
        h('button', { type: 'button', class: 'btn block', onclick: () => { dlg.close(); finish(); } }, 'Terminer la partie'),
        h('a', { class: 'btn block', href: link('/') }, 'Quitter l\'écran (la partie est gardée)'),
        h('button', { type: 'button', class: 'btn ghost block danger-text', onclick: () => removeGame(ctx, game) }, 'Supprimer cette partie')),
      h('div', { class: 'row end mtg-actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => dlg.close() }, 'Fermer')));
  };
  const dlg = openDialog(root, { 'aria-label': 'Outils' }, body);
  draw();
}
