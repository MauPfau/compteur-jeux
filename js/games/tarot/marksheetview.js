// Onglet « Feuille FFT » : la feuille de marque officielle, avec une colonne + et une colonne − par joueur.
import { h, tone } from '../../ui.js';
import { CONTRACTS } from './scoring.js';
import { markSheet } from './marksheet.js';
import { isSeated } from '../../results.js';
import { POSITION_NAMES, SEATS, positionsOf, sheetOrder } from './positions.js';

export function markSheetView({ game, ids: tableOrder, deals, name, rowAttrs }) {
  const positions = positionsOf(game);
  const seated = isSeated(SEATS, game.playerIds); // les positions sont déjà les noms
  const placed = sheetOrder(positions, tableOrder); // null : partie sans positions
  const ids = placed ?? tableOrder;
  const { rows, digits, totals, balance } = markSheet(ids, deals);
  const pair = (plus, minus, cls = '') => [
    h('td', { class: `plus ${cls}` }, plus),
    h('td', { class: `minus ${cls}` }, minus),
  ];
  return h('div', { class: 'score-wrap' },
    h('table', { class: 'scores marks', style: `--columns: ${ids.length * 2}; --digits: ${digits}` },
      h('caption', { class: 'sr-only' }, 'Feuille de marque : gains (+) et pertes (−) de chaque joueur, par donne.'),
      h('thead', {},
        placed && !seated && h('tr', {},
          h('th', { scope: 'row' }, 'Position'),
          ids.map((id) => h('th', { scope: 'colgroup', colspan: 2, class: 'plus' }, POSITION_NAMES[positions[id]]))),
        h('tr', {},
          h('th', { scope: 'row' }, seated ? 'Position' : 'Nom'),
          ids.map((id) => h('th', { scope: 'colgroup', colspan: 2, class: 'plus', title: name(id) }, name(id)))),
        h('tr', {},
          h('th', { scope: 'col' }, 'Contrat'),
          ids.map((id) => [
            h('th', { scope: 'col', class: 'plus', 'aria-label': `${name(id)}, plus` }, '+'),
            h('th', { scope: 'col', class: 'minus', 'aria-label': `${name(id)}, moins` }, '−'),
          ]))),
      h('tbody', {}, rows.map(({ deal, cells }, i) => h('tr', rowAttrs(deal, i),
        h('td', { class: 'deal-num' }, h('span', { class: 'contract' }, `${i + 1}.\u00a0${CONTRACTS[deal.contract]?.label ?? '?'}`)),
        ids.map((id) => (cells ? pair(cells[id].plus, cells[id].minus) : pair('—', '—')))))),
      h('tfoot', {},
        h('tr', {}, h('td', {}, 'Total'), ids.map((id) => pair(totals[id].plus, totals[id].minus))),
        h('tr', { class: 'balance' }, h('td', {}, 'Bilan'), ids.map((id) => {
          const n = balance[id];
          return pair(n >= 0 ? n : null, n < 0 && h('span', {}, `−${-n}`), tone(n));
        })))));
}
