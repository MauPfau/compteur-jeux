// Résultat d'une partie d'Harmonies, présenté comme la feuille du jeu : un bloc par joueur.
import { h, fmt, plural } from '../../ui.js';
import { CARD_KEYS, isComplete, rows, sheetColumns, sum } from './scoring.js';
import { symbol } from './symbols.js';

/** @param {{game: object, deals: {deal: object}[], name: (id: string) => string, href: ((key: string) => string)|null}} data */
export function sheetView({ game, deals, name, href }) {
  const categories = rows(game.options);
  const labels = Object.fromEntries(categories.map(({ key, label }) => [key, label]));

  function box(id, { key, value }, i, boxes) {
    const first = boxes.findIndex((b) => b.key === key);
    const numbered = CARD_KEYS.includes(key) && boxes.filter((b) => b.key === key).length > 1;
    const label = `${labels[key]}${numbered ? ` ${i - first + 1}` : ''} : ${value === null ? 'pas encore compté' : plural(value, 'point')}`;
    const attrs = { class: 'cat-box', style: `background:var(--cat-${key})` };
    const content = [i === first && symbol(key), h('span', { 'aria-hidden': 'true' }, value === null ? '' : fmt(value))];
    return href
      ? h('a', { ...attrs, href: href(key), 'aria-label': `${name(id)}, ${label}${value === null ? '' : ', corriger'}` }, content)
      : h('div', attrs, h('span', { class: 'sr-only' }, label), content);
  }

  function block(id) {
    const deal = deals.find((d) => d.deal.playerId === id)?.deal ?? null;
    const columns = sheetColumns(deal, game.options);
    const partial = !deal || !isComplete(deal, game.options);
    return h('section', { class: `sheet-block ${partial ? 'partial' : ''}`, 'aria-label': name(id) },
      h('h3', { title: name(id) }, name(id)),
      h('div', { class: 'sheet-columns' }, columns.map(({ boxes, subtotal }) => h('div', { class: 'sheet-column' },
        boxes.map((b, i) => box(id, b, i, boxes)),
        h('span', { class: 'subtotal' }, h('span', { class: 'sr-only' }, 'Sous-total : '), fmt(subtotal))))),
      h('p', { class: 'block-total' }, h('span', { class: 'sr-only' }, partial ? 'Total provisoire' : 'Total'), ' = ', fmt(sum(columns.map((c) => c.subtotal)))));
  }

  return h('div', { class: 'harmonies-sheet' },
    h('div', { class: 'sheet-blocks' }, game.playerIds.map(block)),
    h('ul', { class: 'sheet-legend', 'aria-label': 'Légende' }, categories.map(({ key, label }) => h('li', {},
      h('span', { class: 'cat-key', style: `background:var(--cat-${key})` }, symbol(key)), label))));
}
