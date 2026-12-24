// Écran d'une partie : tableau des donnes et totaux, nouvelle donne, fin de partie, courbe.
import { h, header, fill, signed, tone, fmtDate, fmtTime, confirmDialog, toast } from '../ui.js';
import { CONTRACTS } from '../games/tarot/scoring.js';
import { computeGame } from '../games/tarot/stats.js';
import { scoreChart } from './chart.js';
import { deleteGamesMessage } from './home.js';

let lastTab = 'scores';

export function gameView({ store, go, render }, gameId) {
  const game = store.game(gameId);
  if (!game) throw new Error('Partie introuvable.');

  const ids = game.playerIds;
  const name = (id) => store.playerName(id);
  const { deals, totals, ranking, cumulative } = computeGame(game);
  const finished = !!game.finishedAt;
  const root = h('section', { class: 'page' });
  let tab = lastTab;

  // Les actions peuvent échouer si une autre page a modifié la partie entre-temps.
  function attempt(fn) {
    try {
      fn();
    } catch (err) {
      toast(err.message, 'error');
      render();
    }
  }

  async function finish() {
    if (!game.deals.length) {
      toast('Aucune donne : rien à terminer.');
      return;
    }
    if (await confirmDialog('Terminer la partie ? Elle restera dans l\'historique et pourra être rouverte.', { ok: 'Terminer' })) {
      attempt(() => { store.finishGame(game.id); render(); });
    }
  }

  async function remove() {
    if (await confirmDialog(deleteGamesMessage([game]), { ok: 'Supprimer', danger: true })) {
      attempt(() => { store.deleteGame(game.id); toast('Partie supprimée.'); go('#/'); });
    }
  }

  async function reopen() {
    if (await confirmDialog('Rouvrir la partie pour ajouter ou corriger des donnes ?', { ok: 'Rouvrir' })) {
      attempt(() => { store.reopenGame(game.id); render(); });
    }
  }

  const podium = () => h('div', {},
    h('h2', {}, 'Classement final'),
    h('ol', { class: 'podium' }, ranking.map((r) => h('li', {},
      h('span', { class: 'rank' }, r.rank),
      h('span', { class: 'item-title' }, name(r.id)),
      h('span', { class: `total ${tone(r.total)}` }, signed(r.total))))));

  const table = () => (deals.length === 0
    ? h('p', { class: 'empty' }, 'Aucune donne pour l\'instant.')
    : h('div', { class: 'score-wrap' },
      h('table', { class: 'scores' },
        h('caption', { class: 'sr-only' }, 'Scores par donne. Touche une ligne pour la modifier.'),
        h('thead', {}, h('tr', {},
          h('th', { scope: 'col' }, 'Donne'),
          ids.map((id) => h('th', { scope: 'col', title: name(id) }, name(id))))),
        h('tbody', {}, deals.map(({ deal, result }, i) => {
          const open = () => go(`#/partie/${game.id}/donne/${deal.id}`);
          return h('tr', finished ? { class: 'locked' } : {
            tabindex: 0, role: 'link', 'aria-label': `Donne ${i + 1}, modifier`,
            onclick: open, onkeydown: (e) => { if (e.key === 'Enter') open(); },
          },
          h('td', { class: 'deal-num' },
            h('span', { class: 'contract' }, `${i + 1}. ${CONTRACTS[deal.contract]?.label ?? '?'}`),
            result ? `${result.won ? 'gagnée' : 'chutée'} de ${Math.abs(result.diff)}` : 'invalide'),
          ids.map((id) => h('td', {
            class: `${tone(result?.scores[id] ?? 0)} ${id === deal.takerId ? 'taker' : ''}`,
          }, result ? signed(result.scores[id]) : '—')));
        })),
        h('tfoot', {}, h('tr', {},
          h('td', {}, 'Total'),
          ids.map((id) => h('td', { class: tone(totals[id]) }, signed(totals[id]))))))));

  function draw() {
    lastTab = tab;
    fill(root,
      header(finished ? 'Partie terminée' : 'Partie en cours', {
        back: '#/',
      }),
      h('p', { class: 'hint', style: 'text-align:center;margin-top:-4px' },
        `${fmtDate(game.createdAt)} à ${fmtTime(game.createdAt)} · ${ids.length} joueurs`),
      finished && podium(),
      h('div', { class: 'tabs', role: 'tablist' },
        [['scores', 'Scores'], ['courbe', 'Courbe']].map(([key, label]) => h('button', {
          type: 'button', role: 'tab', class: `btn ${tab === key ? 'primary' : ''}`,
          'aria-selected': tab === key ? 'true' : 'false',
          onclick: () => { tab = key; draw(); },
        }, label))),
      tab === 'scores'
        ? [table(), deals.length > 0 && h('p', { class: 'hint' }, finished
          ? 'Case verte = preneur. Rouvre la partie pour corriger une donne.'
          : 'Touche une donne pour la corriger ou la supprimer. Case verte = preneur.')]
        : scoreChart(ids.map((id) => ({ id, name: name(id) })), cumulative),
      finished
        ? h('button', { class: 'btn block', style: 'margin-top:16px', onclick: reopen }, 'Rouvrir la partie')
        : [
          h('div', { class: 'sticky-action' },
            h('a', { class: 'btn primary block big', href: `#/partie/${game.id}/donne` }, '+ Nouvelle donne')),
          deals.length > 0 && h('button', { class: 'btn block', style: 'margin-top:8px', onclick: finish }, 'Terminer la partie'),
        ],
      h('button', { class: 'btn ghost block danger-text', style: 'margin-top:8px', onclick: remove }, 'Supprimer cette partie'),
    );
  }

  draw();
  return root;
}
