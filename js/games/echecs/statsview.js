// Statistiques des échecs par joueur, sur toutes les parties enregistrées.
import { h, header, plural, stat } from '../../ui.js';
import { chessStats } from './stats.js';

const row = (label, { won, drawn, lost }) => h('tr', {}, h('th', { scope: 'row' }, label), [won, drawn, lost].map((n) => h('td', {}, n)));

export function statsView({ store }) {
  const finished = store.games().filter((g) => g.finishedAt).length;
  const all = chessStats(store.getState()).filter((s) => s.gamesPlayed > 0);
  if (!all.length) {
    return h('section', { class: 'page' }, header('Statistiques'),
      h('p', { class: 'empty' }, 'Les statistiques apparaîtront après la première partie terminée.'));
  }
  return h('section', { class: 'page' },
    header('Statistiques'),
    h('p', { class: 'hint' }, `Parties terminées : ${finished}. Joueurs classés par victoires : touche un nom pour voir le détail.`),
    all.map((s, i) => h('details', { class: 'card', open: i === 0 },
      h('summary', {},
        h('span', { class: 'item-title' }, s.name),
        h('span', { class: 'muted ech-wins' }, plural(s.all.won, 'victoire'))),
      h('table', { class: 'contract-table' },
        h('thead', {}, h('tr', {}, ['Couleur', 'Gagnées', 'Nulles', 'Perdues'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, row('Blancs', s.white), row('Noirs', s.black), row('Total', s.all))),
      h('div', { class: 'stat-grid' },
        stat('Victoires par mat', s.by.mate),
        stat('Victoires par abandon', s.by.resign),
        stat('Victoires au temps', s.by.time),
        stat('Parties terminées', s.gamesPlayed)))),
  );
}
