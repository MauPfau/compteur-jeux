// Onglet « Général » des statistiques du Tarot.
import { h, stat, orDash, plural, fmt, signed, fmtDay } from '../../ui.js';
import { CONTRACTS } from './scoring.js';
import { generalStats, percent } from './generalstats.js';

const pct = (n) => orDash(n, (v) => `${v}\u00a0%`); // espace insécable

export const table = (caption, heads, rows) => h('table', { class: 'contract-table' },
  h('caption', { class: 'sr-only' }, caption),
  h('thead', {}, h('tr', {}, heads.map((t) => h('th', { scope: 'col' }, t)))),
  h('tbody', {}, rows.map(([head, ...cells]) => h('tr', {}, h('th', { scope: 'row' }, head), cells.map((c) => h('td', {}, c))))));

export const card = (title, ...content) => h('section', { class: 'card' }, h('h2', { class: 'card-title' }, title), content);

export function generalView(store) {
  const s = generalStats(store.getState());
  if (!s.deals) return h('p', { class: 'empty' }, 'Les chiffres apparaîtront après la première donne.');

  const record = (label, r, text) => h('li', {},
    h('span', { class: 'k' }, label),
    h('strong', {}, r ? text(r) : '—'),
    r && h('span', { class: 'k' }, `${store.playerName(r.playerId)}, ${fmtDay(r.at)}`));
  const contract = (word) => (r) => `${CONTRACTS[r.contract].label} ${word} de ${r.diff}`;
  const points = (r) => signed(r.points);

  return [
    card('En bref', h('div', { class: 'stat-grid' },
      stat('Donnes jouées', s.deals),
      stat('Contrats remplis', pct(percent(s.won, s.deals))),
      stat(`Parties, dont ${plural(s.finished, 'terminée')}`, s.games),
      stat('Points de l\'attaque, en moyenne', fmt(s.averagePoints)))),

    card('Contrats', table('Donnes par contrat', ['Contrat', 'Jouées', 'Part', 'Remplis'],
      Object.entries(CONTRACTS).map(([key, { label }]) => {
        const c = s.byContract[key];
        return [label, c.count, pct(percent(c.count, s.deals)), pct(percent(c.won, c.count))];
      }))),

    card('Selon les bouts de l\'attaque', table('Donnes selon le nombre de bouts', ['Bouts', 'Jouées', 'Part', 'Remplis'],
      s.byBouts.map((b, n) => [plural(n, 'bout'), b.count, pct(percent(b.count, s.deals)), pct(percent(b.won, b.count))]))),

    card('Records', h('ul', { class: 'records' },
      record('Plus belle réussite', s.bestWin, contract('gagnée')),
      record('Plus grosse chute', s.worstLoss, contract('chutée')),
      record('Plus gros gain sur une donne', s.topDeal, points),
      record('Plus gros score d\'une partie terminée', s.topGame, points))),

    card('Primes', h('div', { class: 'stat-grid' },
      stat('Petits au bout de l\'attaque', s.petits.attack),
      stat('Petits au bout de la défense', s.petits.defense),
      stat('Poignées montrées', s.poignees),
      stat('Chelems réussis', s.chelems))),
  ];
}
