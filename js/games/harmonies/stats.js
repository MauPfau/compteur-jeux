// Statistiques d'Harmonies par joueur.
import { computeGame } from '../../results.js';
import { scoreDeal, tieBreak } from './scoring.js';

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const KEYS = ['trees', 'mountains', 'fields', 'buildings', 'water', 'animals', 'spirit', 'sanctuaries', 'whispers'];

/**
 * Statistiques par joueur sur toutes les feuilles remplies.
 * - partie gagnée = 1er (ex æquo compris) d'une partie terminée ;
 * - `parts` : points moyens par ligne, sur les parties où cette ligne existait (null sinon).
 */
export function harmoniesStats(state) {
  const data = new Map(state.players.map((p) => [p.id, { played: 0, finished: 0, won: 0, sheets: [] }]));

  for (const game of state.games) {
    const { deals, ranking } = computeGame({ scoreDeal, tieBreak }, game);
    for (const { id, rank } of ranking) {
      const d = data.get(id);
      if (!d) continue;
      d.played++;
      if (!game.finishedAt) continue;
      d.finished++;
      if (rank === 1) d.won++;
    }
    for (const { deal, result } of deals) if (result) data.get(deal.playerId)?.sheets.push(result);
  }

  return state.players.map(({ id, name }) => {
    const { played, finished, won, sheets } = data.get(id);
    return {
      id, name, gamesPlayed: played, gamesFinished: finished, gamesWon: won,
      best: sheets.length ? Math.max(...sheets.map((s) => s.total)) : null,
      average: mean(sheets.map((s) => s.total)),
      parts: Object.fromEntries(KEYS.map((key) => [key, mean(sheets.filter((s) => key in s.parts).map((s) => s.parts[key]))])),
    };
  }).sort((a, b) => b.gamesWon - a.gamesWon || (b.average ?? -1) - (a.average ?? -1) || a.name.localeCompare(b.name, 'fr'));
}
