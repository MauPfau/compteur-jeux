// Statistiques de 7 Wonders Duel par joueur.
import { ENDS, compute, rows } from './scoring.js';

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

/** Toutes les lignes possibles, extensions comprises : { blue: 'Bleu', … }. */
export const LABELS = Object.fromEntries([{ pantheon: false, agora: true }, { pantheon: true, agora: true }]
  .flatMap(rows).map(({ key, label }) => [key, label]));

/**
 * Même forme que sheetStats (js/sheetstats.js), plus `wins` : victoires par type de fin.
 * - partie gagnée = 1er d'une partie terminée, victoire partagée comprise ;
 * - `best`, `average` et `parts` : parties aux points seulement, une suprématie ne compte pas de points.
 */
export function duelStats(state) {
  const data = new Map(state.players.map((p) => [p.id, {
    played: 0, finished: 0, won: 0, wins: Object.fromEntries(Object.keys(ENDS).map((end) => [end, 0])), totals: [], parts: [],
  }]));

  for (const game of state.games) {
    const { deals: [played], ranking } = compute(game);
    for (const { id, rank, total } of ranking) {
      const d = data.get(id);
      if (!d) continue;
      d.played++;
      if (!played) continue;
      if (played.result.parts) {
        d.totals.push(total);
        d.parts.push(played.result.parts[id]);
      }
      if (!game.finishedAt) continue;
      d.finished++;
      if (rank !== 1) continue;
      d.won++;
      d.wins[played.deal.end]++;
    }
  }

  return state.players.map(({ id, name }) => {
    const { played, finished, won, wins, totals, parts } = data.get(id);
    return {
      id, name, gamesPlayed: played, gamesFinished: finished, gamesWon: won, wins,
      best: totals.length ? Math.max(...totals) : null,
      average: mean(totals),
      parts: Object.fromEntries(Object.keys(LABELS).map((key) => [key, mean(parts.filter((p) => key in p).map((p) => p[key]))])),
    };
  }).sort((a, b) => b.gamesWon - a.gamesWon || (b.average ?? -1) - (a.average ?? -1) || a.name.localeCompare(b.name, 'fr'));
}
