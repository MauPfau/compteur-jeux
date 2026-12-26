// Statistiques du Loup-Garou par joueur, sur toutes les parties enregistrées.
import { h, header, plural, stat } from '../../ui.js';
import { roleLabel } from './pictos.js';
import { loupgarouStats } from './stats.js';

const roleTable = (roles) => h('table', { class: 'contract-table' },
  h('thead', {}, h('tr', {}, ['Personnage', 'Parties', 'Victoires'].map((t) => h('th', { scope: 'col' }, t)))),
  h('tbody', {}, roles.map((r) => h('tr', {},
    h('th', { scope: 'row' }, roleLabel(r.role)), h('td', {}, r.played), h('td', {}, r.won)))));

const ratio = ({ won, played }) => `${won} / ${played}`;

export function statsView({ store }) {
  const all = loupgarouStats(store.getState()).filter((s) => s.gamesFinished > 0);
  if (!all.length) {
    return h('section', { class: 'page' }, header('Statistiques'),
      h('p', { class: 'empty' }, 'Les statistiques apparaîtront après la première partie terminée.'));
  }
  const finished = store.games().filter((g) => g.finishedAt).length;
  return h('section', { class: 'page' },
    header('Statistiques'),
    h('p', { class: 'hint' }, `Sur ${plural(finished, 'partie')} terminée${finished > 1 ? 's' : ''}. Joueurs classés par parties gagnées : touche un nom pour voir le détail. Un personnage compte pour celui qui l'avait au tour de table.`),
    all.map((s, i) => h('details', { class: 'card', open: i === 0 },
      h('summary', {},
        h('span', { class: 'item-title' }, s.name),
        h('span', { class: 'muted' }, `${s.gamesWon} / ${s.gamesFinished}`)),
      h('div', { class: 'stat-grid' },
        stat('Parties gagnées / terminées', `${s.gamesWon} / ${s.gamesFinished}`),
        stat('Mort dès la première nuit', s.firstNight),
        stat('Avec le village', ratio(s.sides.village)),
        stat('Avec les loups', ratio(s.sides.loups)),
        stat('En solitaire', ratio(s.sides.solitaire))),
      s.roles.length > 0 && roleTable(s.roles))));
}
