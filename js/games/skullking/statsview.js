// Statistiques du Skull King par joueur, sur toutes les parties enregistrées.
import { h, header, plural, stat, orDash } from '../../ui.js';
import { skullStats } from './stats.js';

export function statsView({ store }) {
  const all = skullStats(store.getState()).filter((s) => s.gamesPlayed > 0);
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
        stat('Paris tenus', s.bidPct === null ? '—' : `${s.bidsMade} (${s.bidPct} %)`),
        stat('Paris 0 réussis / tentés', `${s.zeroMade} / ${s.zeroTried}`),
        stat('Meilleure manche', orDash(s.bestRound)),
        stat('Pire manche', orDash(s.worstRound)),
        stat('Meilleur score de partie', orDash(s.bestGame))))),
  );
}
