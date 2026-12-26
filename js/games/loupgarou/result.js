// Partie de Loup-Garou terminée : camp gagnant, rôles de tous et récit.
import { h, header, banner, confirmDialog, fmtDate, fmtTime, plural, toast } from '../../ui.js';
import { removeGame } from '../../views/home.js';
import { TEAMS, reopen, replay } from './day.js';
import { roleLabel } from './pictos.js';
import { gameState } from './state.js';
import { journal } from './texts.js';
import { journalList, tagsOf } from './tools.js';

export function resultView(ctx, game) {
  const { type, store, render, link, go } = ctx;
  const name = store.playerName;
  const state = gameState(game);
  const { team = null, winnerIds = [] } = state.end ?? {};
  const won = (p) => winnerIds.includes(p.id);
  const players = [...state.players].sort((a, b) => won(b) - won(a));

  async function askReopen() {
    if (!await confirmDialog('Rouvrir la partie pour la continuer ?', { ok: 'Rouvrir' })) return;
    try {
      reopen(store, game.id);
    } catch (err) {
      toast(err.message, 'error');
    }
    render();
  }
  function again() {
    try {
      go(link(`/partie/${replay(store, game).id}`));
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  const title = !team ? 'Partie arrêtée' : team === 'personne' ? 'Personne ne gagne' : `Victoire : ${TEAMS[team]}`;
  const list = h('section', { class: 'card' },
    h('h2', { class: 'card-title' }, title),
    h('ul', { class: 'lg-table' }, players.map((p) => h('li', { class: 'lg-line' },
      h('span', {},
        h('span', { class: 'item-title' }, name(p.id)),
        tagsOf(state, p).length > 0 && h('small', { class: 'muted' }, tagsOf(state, p).join(' · '))),
      h('span', { class: 'lg-role' }, p.role ? roleLabel(p.role) : '–', won(p) && h('small', { class: 'winner' }, 'a gagné'))))));

  return h('section', { class: 'page' },
    header(type.name, { back: link('/') }),
    banner([
      `Partie terminée · ${plural(game.playerIds.length, 'joueur')}`, plural(state.night, 'nuit'), `${fmtDate(game.createdAt)} à ${fmtTime(game.createdAt)}`,
    ], list),
    h('button', { type: 'button', class: 'btn primary block', onclick: again }, 'Rejouer (mêmes joueurs, mêmes cartes)'),
    h('h2', {}, 'Récit'),
    journalList(journal(game, name)),
    h('button', { type: 'button', class: 'btn block', style: 'margin-top:16px', onclick: askReopen }, 'Rouvrir la partie'),
    h('button', { type: 'button', class: 'btn ghost block danger-text', style: 'margin-top:8px', onclick: () => removeGame(ctx, game) }, 'Supprimer cette partie'));
}
