// Page des statistiques, commune aux jeux à feuilles de score.
import { h, header, fmt, plural, stat, orDash } from '../ui.js';

/**
 * @param {object[]} stats résultat de sheetStats (js/sheetstats.js)
 * @param {Record<string, string>} labels nom de chaque ligne de la feuille
 * @param {(s: object) => Node[]} [extra] cases de plus, propres au jeu
 */
export function sheetStatsView({ store }, stats, labels, extra) {
  const all = stats.filter((s) => s.gamesPlayed > 0);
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
        stat('Meilleur score', orDash(s.best, fmt)),
        stat('Score moyen', orDash(s.average, fmt)),
        extra?.(s)),
      s.average !== null && [
        h('p', { class: 'fold-label' }, 'Points en moyenne'),
        h('div', { class: 'stat-grid' }, Object.entries(labels)
          .filter(([key]) => s.parts[key] !== null)
          .map(([key, label]) => stat(label, fmt(s.parts[key])))),
      ])),
  );
}
