// Partie de Magic terminée : classement, decks et journal.
import { h, header, banner, confirmDialog, fmtDate, fmtTime, plural, signed, toast } from '../../ui.js';
import { compute, describeOptions, gameState } from './state.js';
import { removeGame } from '../../views/home.js';
import { journal, outcome } from './tools.js';

export function resultView(ctx, game) {
  const { type, store, render, link } = ctx;
  const name = store.playerName;
  const { ranking } = compute(game);
  const players = new Map(gameState(game).players.map((p) => [p.id, p]));

  async function reopen() {
    if (!await confirmDialog('Rouvrir la partie pour la continuer ?', { ok: 'Rouvrir' })) return;
    try {
      store.reopenGame(game.id);
    } catch (err) {
      toast(err.message, 'error');
    }
    render();
  }

  const standings = h('section', { class: 'card' },
    h('h2', { class: 'card-title' }, outcome(game, name) ?? 'Classement final'),
    h('ol', { class: `podium ${ranking.length > 4 ? 'many' : ''}` }, ranking.map((r) => {
      const { life, out } = players.get(r.id);
      return h('li', { class: r.rank === 1 ? 'first' : 'wide' },
        h('span', { class: 'rank' }, r.rank),
        h('span', { class: 'item-title' }, name(r.id), game.options.decks[r.id] && h('small', { class: 'mtg-deck' }, game.options.decks[r.id])),
        h('span', { class: 'total' }, out ? 'Hors jeu' : `${signed(life).replace('+', '')} PV`));
    })));

  return h('section', { class: 'page' },
    header(type.name, { back: link('/') }),
    banner([
      `Partie terminée · ${plural(game.playerIds.length, 'joueur')}`,
      describeOptions(game.options),
      `${fmtDate(game.createdAt)} à ${fmtTime(game.createdAt)}`,
    ], standings),
    h('details', { class: 'fold card' }, h('summary', {}, 'Journal des changements'), journal(game, name)),
    h('button', { type: 'button', class: 'btn block', style: 'margin-top:16px', onclick: reopen }, 'Rouvrir la partie'),
    h('button', { type: 'button', class: 'btn ghost block danger-text', style: 'margin-top:8px', onclick: () => removeGame(ctx, game) }, 'Supprimer cette partie'));
}
