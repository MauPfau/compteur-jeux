// Statistiques de l'Uno par joueur.
import { computeGame } from '../../results.js';
import { scoreDeal } from './scoring.js';

/**
 * Statistiques par joueur sur toutes les parties.
 * - partie gagnée = 1er (ex æquo compris) d'une partie terminée ;
 * - plus grosse manche = plus grand gain sur une manche gagnée ;
 * - points laissés en main = moyenne sur les manches que le joueur n'a pas gagnées.
 */
export function unoStats(state) {
  const stats = new Map(state.players.map((p) => [p.id, {
    id: p.id, name: p.name, gamesPlayed: 0, gamesFinished: 0, gamesWon: 0,
    rounds: 0, roundsWon: 0, roundPct: null, bestRound: null, avgHand: null,
  }]));
  const left = new Map(state.players.map((p) => [p.id, 0]));

  for (const game of state.games) {
    const { deals, ranking } = computeGame({ scoreDeal }, game);
    for (const id of game.playerIds) {
      const s = stats.get(id);
      if (!s) continue;
      s.gamesPlayed++;
      if (!game.finishedAt) continue;
      s.gamesFinished++;
      if (game.deals.length && ranking.find((r) => r.id === id).rank === 1) s.gamesWon++;
    }
    for (const { deal, result } of deals) {
      if (!result) continue;
      for (const id of game.playerIds) {
        const s = stats.get(id);
        if (!s) continue;
        s.rounds++;
        if (id === deal.winnerId) {
          s.roundsWon++;
          s.bestRound = Math.max(s.bestRound ?? 0, result.total);
        } else {
          left.set(id, left.get(id) + deal.hands.find((h) => h.playerId === id).points);
        }
      }
    }
  }

  for (const s of stats.values()) {
    const lost = s.rounds - s.roundsWon;
    if (s.rounds) s.roundPct = Math.round((100 * s.roundsWon) / s.rounds);
    if (lost) s.avgHand = left.get(s.id) / lost;
  }
  return [...stats.values()].sort((a, b) => b.gamesWon - a.gamesWon || b.roundsWon - a.roundsWon || a.name.localeCompare(b.name, 'fr'));
}
