// Écran d'une partie de 7 Wonders Duel : le résultat, ou l'invitation à le saisir.
import { h, header, banner, fmt, fmtDate, fmtTime, plural, toast } from '../../ui.js';
import { removeGame } from '../../views/home.js';
import { ENDS, compute, describeOptions, rows } from './scoring.js';

/** « Anne contre Benoît ». */
export const opponents = (game, name) => game.playerIds.map(name).join(' contre ');

/** Le résultat en une phrase, ou null s'il n'est pas saisi. */
export function resultText(game, name) {
  const [deal] = game.deals;
  if (!deal) return null;
  const [first, second] = compute(game).ranking;
  if (deal.end !== 'points') return `${name(first.id)} gagne par ${ENDS[deal.end].toLowerCase()}.`;
  const score = `${fmt(first.total)} à ${fmt(second.total)}`;
  if (second.rank === 1) return `Victoire partagée, ${score}.`;
  if (first.total > second.total) return `${name(first.id)} gagne, ${score}.`;
  const blue = (id) => deal.sheets.find((s) => s.playerId === id).blue;
  return `${name(first.id)} gagne, ${score} : ${plural(blue(first.id), 'point')} ${blue(first.id) > 1 ? 'bleus' : 'bleu'} contre ${blue(second.id)}.`;
}

/** Points de chaque ligne, un joueur par colonne. */
const table = (game, parts, totals, name) => h('div', { class: 'score-wrap' },
  h('table', { class: 'scores sheets' },
    h('caption', { class: 'sr-only' }, 'Points par ligne et par joueur.'),
    h('thead', {}, h('tr', {},
      h('th', { scope: 'col' }, h('span', { class: 'sr-only' }, 'Ligne')),
      game.playerIds.map((id) => h('th', { scope: 'col', title: name(id) }, name(id))))),
    h('tbody', {}, rows(game.options).map(({ key, label }) => h('tr', {},
      h('th', { scope: 'row' }, label),
      game.playerIds.map((id) => h('td', {}, fmt(parts[id][key])))))),
    h('tfoot', {}, h('tr', {},
      h('td', {}, 'Total'),
      game.playerIds.map((id) => h('td', {}, fmt(totals[id])))))));

export function resultView(ctx, gameId) {
  const { type, store, go, render, link } = ctx;
  const game = store.game(gameId);
  if (!game) throw new Error('Partie introuvable.');
  const name = store.playerName;
  const finished = !!game.finishedAt;
  const { deals: [played], totals, ranking } = compute(game);
  const parts = played?.result.parts;
  const form = link(`/partie/${game.id}/donne`);

  function correct() {
    try {
      if (finished) store.reopenGame(game.id);
      go(form);
    } catch (err) {
      toast(err.message, 'error');
      render();
    }
  }

  const standings = played && h('section', { class: 'card' },
    h('h2', { class: 'card-title' }, resultText(game, name)),
    parts && h('ol', { class: 'podium' }, ranking.map((r) => h('li', { class: r.rank === 1 ? 'first' : '' },
      h('span', { class: 'rank' }, r.rank),
      h('span', { class: 'item-title' }, name(r.id)),
      h('span', { class: 'total' }, fmt(r.total))))));

  return h('section', { class: 'page' },
    header(type.name, { back: link('/') }),
    banner([
      `${finished ? 'Partie terminée' : 'Partie en cours'} · ${opponents(game, name)}`,
      describeOptions(game.options),
      `${fmtDate(game.createdAt)} à ${fmtTime(game.createdAt)}`,
    ], standings),
    parts && table(game, parts, totals, name),
    !played && h('p', { class: 'empty' }, 'Quand la partie est finie, saisis son résultat.'),
    played && !finished && h('p', { class: 'hint' }, 'Partie rouverte : enregistre le résultat pour la terminer.'),
    h('div', { class: 'sticky-action' }, played
      ? h('button', { type: 'button', class: `btn block ${finished ? '' : 'primary big'}`, onclick: correct }, 'Corriger le résultat')
      : h('a', { class: 'btn primary block big', href: form }, 'Saisir le résultat')),
    h('button', { type: 'button', class: 'btn ghost block danger-text', style: 'margin-top:8px', onclick: () => removeGame(ctx, game) }, 'Supprimer cette partie'));
}
