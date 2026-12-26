// Statistiques de Zombicide, toutes campagnes confondues.
import { h, header, plural, stat } from '../../ui.js';
import { zombicideStats } from './stats.js';

export function statsView({ store }) {
  const all = zombicideStats(store.getState());
  const players = all.players.filter((p) => p.campaigns > 0);
  const survivors = all.survivors.filter((s) => s.missions > 0);
  if (!survivors.length) {
    return h('section', { class: 'page' }, header('Statistiques'),
      h('p', { class: 'empty' }, 'Les statistiques apparaîtront après le premier bilan de mission.'));
  }
  return h('section', { class: 'page' },
    header('Statistiques'),
    h('p', { class: 'hint' }, `Sur ${plural(store.games().length, 'campagne')}. Touche un nom pour voir le détail.`),
    players.map((p, i) => h('details', { class: 'card', open: i === 0 },
      h('summary', {},
        h('span', { class: 'item-title' }, p.name),
        h('span', { class: 'muted' }, plural(p.missions, 'mission'))),
      h('div', { class: 'stat-grid' },
        stat('Campagnes', p.campaigns),
        stat('Missions jouées', p.missions),
        stat('Missions réussies', p.won),
        stat('Survivants perdus', p.lost)))),
    h('h2', {}, 'Personnages'),
    h('div', { class: 'card' }, h('table', { class: 'contract-table' },
      h('thead', {}, h('tr', {}, ['Nom', 'Missions', 'Rouge', 'Morts'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, survivors.map((s) => h('tr', {},
        h('th', { scope: 'row', class: 'item-title' }, s.name), h('td', {}, s.missions), h('td', {}, s.reds), h('td', {}, s.deaths)))))));
}
