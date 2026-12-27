// Écran d'une partie : tableau des donnes (ou manches) et totaux, saisie, fin de partie, courbe.
import { h, header, banner, fill, fmt, plural, scoreText, capital, tone, fmtDate, fmtTime, confirmDialog, toast } from '../ui.js';
import { computeGame, gameEnding, pendingDeal, sideNamer, sidesOf } from '../results.js';
import { scoreChart } from './chart.js';
import { deleteGamesMessage } from './home.js';
import { sheetBoard } from './sheet.js';
import { settingsLink } from './settings.js';

let lastTab = 'scores';

/** Onglets de l'écran de partie : [clé, texte][]. */
export const tabsOf = (type) => [
  ['scores', 'Scores'],
  ...(type.extraTab ? [[type.extraTab.key, type.extraTab.label]] : []),
  ['courbe', 'Courbe'],
];

/** Onglet à ouvrir : le dernier choisi, s'il existe dans ce jeu. */
export const openTab = (type, key) => (tabsOf(type).some(([k]) => k === key) ? key : 'scores');

export function gameView(ctx, gameId) {
  const { type, store, go, render, link } = ctx;
  const word = type.dealWord;
  const score = (n) => scoreText(type, n);
  const game = store.game(gameId);
  if (!game) throw new Error('Partie introuvable.');

  const sides = sidesOf(type, game.playerIds);
  const ids = sides.map((s) => s.id); // colonnes du tableau : les joueurs, ou les équipes
  const name = (id) => store.playerName(id);
  const sideName = sideNamer(type, game.playerIds, name);
  const result = computeGame(type, game);
  const { deals, totals, ranking, cumulative } = result;
  const finished = !!game.finishedAt;
  const target = game.options?.target;
  const ending = finished ? null : gameEnding(type, game, totals, name);
  const pending = finished ? null : pendingDeal(type, game);
  const root = h('section', { class: 'page' });
  let tab = openTab(type, lastTab);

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
      toast(`Aucune ${word} : rien à terminer.`);
      return;
    }
    if (await confirmDialog('Terminer la partie ? Elle restera dans l\'historique et pourra être rouverte.', { ok: 'Terminer' })) {
      attempt(() => { store.finishGame(game.id); render(); });
    }
  }

  async function remove() {
    if (await confirmDialog(deleteGamesMessage([game], word), { ok: 'Supprimer', danger: true })) {
      attempt(() => { store.deleteGame(game.id); toast('Partie supprimée.'); go(link('/')); });
    }
  }

  async function reopen() {
    if (await confirmDialog(`Rouvrir la partie pour ajouter ou corriger des ${word}s ?`, { ok: 'Rouvrir' })) {
      attempt(() => { store.reopenGame(game.id); render(); });
    }
  }

  const played = deals.some((d) => d.result);

  /** Classement, posé à cheval sur l'en-tête : le meneur en grand. */
  const standings = () => h('section', { class: 'card' },
    h('h2', { class: finished ? 'card-title' : 'sr-only' }, finished ? 'Classement final' : 'Classement'),
    h('ol', { class: `podium ${ranking.length > 4 ? 'many' : ''}` }, ranking.map((r) => h('li', { class: r.rank === 1 ? 'first' : sideName(r.id).length > 14 ? 'wide' : '' },
      h('span', { class: 'rank' }, r.rank),
      h('span', { class: 'item-title' }, sideName(r.id)),
      h('span', { class: `total ${tone(r.total)}` }, score(r.total))))));

  /** Attributs d'une ligne de tableau qui ouvre sa donne (rien à ouvrir quand la partie est terminée). */
  function rowAttrs(deal, i) {
    if (finished) return { class: 'locked' };
    const open = () => go(link(`/partie/${game.id}/donne/${deal.id}`));
    return {
      tabindex: 0, role: 'link', 'aria-label': `${capital(word)} ${i + 1}, modifier`,
      onclick: open, onkeydown: (e) => { if (e.key === 'Enter') open(); },
    };
  }

  const table = () => (deals.length === 0
    ? noDeals()
    : h('div', { class: 'score-wrap' },
      h('table', { class: 'scores' },
        h('caption', { class: 'sr-only' }, `Scores par ${word}. Touche une ligne pour la modifier.`),
        h('thead', {}, h('tr', {},
          h('th', { scope: 'col' }, capital(word)),
          sides.map((s) => h('th', { scope: 'col', title: sideName(s.id) }, s.playerIds.length > 1
            ? s.playerIds.map((id) => h('span', { class: 'side-member' }, name(id)))
            : sideName(s.id))))),
        h('tbody', {}, deals.map(({ deal, result }, i) => {
          const { title, detail, highlight, note } = type.describeDeal(deal, result, name);
          return h('tr', rowAttrs(deal, i),
          h('td', { class: 'deal-num' },
            h('span', { class: 'contract' }, `${i + 1}. ${title}`),
            detail,
            note && h('span', { class: 'cell-note' }, note)),
          ids.map((id) => h('td', {
            class: `${tone(result?.scores[id] ?? 0)} ${id === highlight ? 'taker' : ''}`,
          },
          result ? score(result.scores[id]) : '—',
          type.cellNote && h('span', { class: 'cell-note' }, type.cellNote(deal, id)))));
        })),
        h('tfoot', {}, h('tr', {},
          h('td', {}, 'Total'),
          ids.map((id) => h('td', { class: tone(totals[id]) }, score(totals[id]))))))));

  const noDeals = () => h('p', { class: 'empty' }, `Aucune ${word} pour l'instant.`);

  /** Aide sous un tableau ; `legend` explique ses couleurs. */
  const hint = (legend = '') => deals.length > 0 && h('p', { class: 'hint' }, finished
    ? `${legend} Rouvre la partie pour corriger une ${word}.`
    : `Touche une ${word} pour la corriger${type.removable === 'last' ? '. Seule la dernière peut être supprimée.' : ' ou la supprimer.'} ${legend}`);

  function tabContent() {
    if (tab === 'courbe') return [scoreChart(type, ids.map((id) => ({ id, name: sideName(id) })), cumulative), type.chartExtra?.({ game, name: sideName })];
    if (tab === 'scores') return [table(), hint(type.highlightHint)];
    return [deals.length ? type.extraTab.view({ game, ids, deals, name: sideName, rowAttrs }) : noDeals(), hint()];
  }

  /** Tableau des donnes et courbe, avec la saisie d'une nouvelle donne. */
  function dealsBoard() {
    return [
      ending && h('div', { class: 'card current', role: 'status' },
        h('p', { class: 'item-title' }, ending.message),
        h('button', { class: 'btn primary block', onclick: finish }, 'Terminer la partie')),
      h('div', { class: 'tabs', role: 'tablist' },
        tabsOf(type).map(([key, label]) => h('button', {
          type: 'button', role: 'tab',
          'aria-selected': tab === key ? 'true' : 'false',
          onclick: () => { tab = key; draw(); },
        }, label))),
      tabContent(),
      !finished && (pending || !ending || ending.canAdd) && h('div', { class: 'sticky-action' },
        h('a', { class: 'btn primary block big', href: link(`/partie/${game.id}/donne${pending ? `/${pending.id}` : ''}`) },
          pending ? 'Saisir les résultats' : `+ Nouvelle ${word}`)),
      !finished && deals.length > 0 && !pending && !ending && h('button', { class: 'btn block', style: 'margin-top:8px', onclick: finish }, 'Terminer la partie'),
    ];
  }

  function draw() {
    lastTab = tab;
    const sheets = type.sheet && sheetBoard(ctx, game, result, { standings, finish, attempt });
    fill(root,
      header(type.name, { back: link('/') }),
      banner([
        `${finished ? 'Partie terminée' : 'Partie en cours'} · ${plural(game.playerIds.length, 'joueur')}${target ? ` · premier à ${fmt(target)}` : ''}`,
        type.options?.describe(game.options, game),
        `${fmtDate(game.createdAt)} à ${fmtTime(game.createdAt)}`,
      ], sheets ? sheets.top : played && standings()),
      sheets ? sheets.content : dealsBoard(),
      finished && h('button', { class: 'btn block', style: 'margin-top:16px', onclick: reopen }, 'Rouvrir la partie'),
      settingsLink(ctx, game),
      h('button', { class: 'btn ghost block danger-text', style: 'margin-top:8px', onclick: remove }, 'Supprimer cette partie'),
    );
  }

  draw();
  return root;
}
