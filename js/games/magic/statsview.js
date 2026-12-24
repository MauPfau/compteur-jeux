// Statistiques de Magic par joueur, sur toutes les parties enregistrées.
import { h, header, plural, stat } from '../../ui.js';
import { magicStats } from './stats.js';

const deckTable = (decks) => h('table', { class: 'contract-table' },
  h('thead', {}, h('tr', {}, ['Deck', 'Parties', 'Victoires'].map((t) => h('th', { scope: 'col' }, t)))),
  h('tbody', {}, decks.map((d) => h('tr', {},
    h('th', { scope: 'row' }, d.name), h('td', {}, d.played), h('td', {}, d.won)))));

export function statsView({ store }) {
  const all = magicStats(store.getState()).filter((s) => s.gamesPlayed > 0);
  if (!all.length) {
    return h('section', { class: 'page' }, header('Statistiques'),
      h('p', { class: 'empty' }, 'Les statistiques apparaîtront après la première partie.'));
  }
  return h('section', { class: 'page' },
    header('Statistiques'),
    h('p', { class: 'hint' }, `Sur ${plural(store.games().length, 'partie')}. Joueurs classés par parties gagnées : touche un nom pour voir le détail. Un match nul ne compte comme victoire pour personne.`),
    all.map((s, i) => h('details', { class: 'card', open: i === 0 },
      h('summary', {},
        h('span', { class: 'item-title' }, s.name),
        h('span', { class: 'muted' }, `${s.gamesWon} / ${s.gamesFinished}`)),
      h('div', { class: 'stat-grid' },
        stat('Parties jouées', s.gamesPlayed),
        stat('Parties gagnées / terminées', `${s.gamesWon} / ${s.gamesFinished}`),
        stat('Victoires en Commander', s.wins.commander),
        stat('Victoires en Classique', s.wins.classic)),
      s.decks.length > 0 && deckTable(s.decks))),
  );
}
