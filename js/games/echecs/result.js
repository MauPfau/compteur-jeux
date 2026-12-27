// Partie d'échecs terminée : résultat, temps restants et revanche.
import { h, header, banner, confirmDialog, fmtDate, fmtTime, plural, toast } from '../../ui.js';
import { removeGame } from '../../views/home.js';
import { clockText, compute, countMoves, describeOptions, gameState, outcome } from './state.js';

/** @param {(gameId: string) => void} onRematch appelé avec la nouvelle partie, avant de l'ouvrir */
export function resultView(ctx, game, onRematch) {
  const { type, store, go, render, link } = ctx;
  const name = store.playerName;
  const state = gameState(game);
  const { whiteId, blackId, remaining } = state;

  function attempt(fn) {
    try {
      fn();
    } catch (err) {
      toast(err.message, 'error');
      render();
    }
  }
  const rematch = () => attempt(() => {
    const next = store.createGame(game.playerIds, { ...game.options, whiteId: blackId });
    onRematch(next.id);
    go(link(`/partie/${next.id}`));
  });
  async function reopen() {
    if (await confirmDialog('Rouvrir la partie pour la continuer ?', { ok: 'Rouvrir' })) attempt(() => { store.reopenGame(game.id); render(); });
  }

  const standings = h('section', { class: 'card' },
    h('h2', { class: 'card-title' }, outcome(game, name) ?? 'Partie terminée'),
    h('ol', { class: 'podium' }, compute(game).ranking.map(({ id, rank }) => h('li', { class: rank === 1 && state.result?.winnerId ? 'first' : 'wide' },
      h('span', { class: `ech-disc ${id === whiteId ? 'white' : 'black'}` }),
      h('span', { class: 'item-title' }, name(id), h('small', { class: 'ech-colour' }, id === whiteId ? 'Blancs' : 'Noirs')),
      h('span', { class: 'total', 'aria-label': `Temps restant : ${clockText(remaining[id])}` }, clockText(remaining[id]))))),
    h('p', { class: 'hint ech-legend' }, 'À droite, le temps restant.'));

  return h('section', { class: 'page' },
    header(type.name, { back: link('/') }),
    banner([
      `Partie terminée · ${plural(countMoves(state), 'coup')}`,
      describeOptions(game.options, game),
      `${fmtDate(game.createdAt)} à ${fmtTime(game.createdAt)}`,
    ], standings),
    h('button', { type: 'button', class: 'btn primary block big', onclick: rematch }, 'Revanche, couleurs inversées'),
    h('button', { type: 'button', class: 'btn block', style: 'margin-top:16px', onclick: reopen }, 'Rouvrir la partie'),
    h('button', { type: 'button', class: 'btn ghost block danger-text', style: 'margin-top:8px', onclick: () => removeGame(ctx, game) }, 'Supprimer cette partie'));
}
