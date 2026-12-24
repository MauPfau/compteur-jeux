// Statistiques de l'Uno par joueur, sur toutes les parties enregistrées.
import { h, header, fmt, plural, stat, orDash } from '../../ui.js';
import { unoStats } from './stats.js';

export function statsView({ store }) {
  const all = unoStats(store.getState()).filter((s) => s.gamesPlayed > 0);
  if (!all.length) {
    return h('section', { class: 'page' }, header('Statistiques'),
      h('p', { class: 'empty' }, 'Les statistiques apparaîtront après la première partie.'));
  }
  return h('section', { class: 'page' },
    header('Statistiques'),
    h('p', { class: 'hint' }, `Sur ${plural(store.games().length, 'partie')}. Joueurs classés par parties gagnées : touche un nom pour voir le détail.`),
    all.map((s, i) => h('details', { class: 'card', open: i === 0 },
      h('summary', {},
        h('span', { class: 'item-title' }, s.name),
        h('span', { class: 'muted' }, `${s.gamesWon} / ${s.gamesFinished}`)),
      h('div', { class: 'stat-grid' },
        stat('Parties jouées', s.gamesPlayed),
        stat('Parties gagnées / terminées', `${s.gamesWon} / ${s.gamesFinished}`),
        stat('Manches gagnées', s.roundPct === null ? '—' : `${s.roundsWon} (${s.roundPct} %)`),
        stat('Plus grosse manche', orDash(s.bestRound, fmt)),
        stat('Points laissés en main (moyenne)', orDash(s.avgHand, fmt))))),
  );
}
