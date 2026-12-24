// Outils de table (annuler, tirages, journal) et fin d'une partie de Magic.
import { h, fill, confirmDialog, fmtTime, toast } from '../../ui.js';
import { fold } from '../../views/dealform.js';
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

/** Boîte de dialogue ajoutée dans la page : elle disparaît avec elle. */
export function openDialog(root, attrs, content) {
  const dlg = h('dialog', { ...attrs, class: `dialog mtg-dialog ${attrs.class ?? ''}` }, content);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  root.append(dlg);
  dlg.showModal();
  return dlg;
}

/**
 * Demande qui a gagné, puis termine. Avec un seul joueur encore en jeu, il n'y a rien à demander.
 * @param {(winnerIds: string[]) => void} onPick
 */
export function askWinner(root, game, name, onPick) {
  const { alive } = gameState(game);
  const candidates = alive.length ? alive : game.playerIds;
  if (candidates.length === 1) {
    onPick(candidates);
    return;
  }
  const pick = (ids) => () => { dlg.close(); onPick(ids); };
  const dlg = openDialog(root, { 'aria-label': 'Qui a gagné ?' }, [
    h('h2', {}, 'Qui a gagné ?'),
    h('div', { class: 'mtg-choices' },
      candidates.map((id) => h('button', { type: 'button', class: 'btn block', onclick: pick([id]) }, name(id))),
      h('button', { type: 'button', class: 'btn block', onclick: pick(candidates) }, 'Match nul'),
      h('button', { type: 'button', class: 'btn ghost block', onclick: () => dlg.close() }, 'Continuer la partie')),
  ]);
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

/** « Victoire de Léa », « Match nul entre Léa et Tom ». */
export function outcome(game, name) {
  const { winnerIds } = gameState(game);
  if (!winnerIds.length) return null;
  return winnerIds.length > 1
    ? `Match nul entre ${nameList(winnerIds.map(name))}`
    : describeAction({ kind: 'winner', winnerIds }, name);
}
