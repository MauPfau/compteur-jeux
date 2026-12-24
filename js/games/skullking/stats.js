// Statistiques du Skull King par joueur.
import { computeGame } from '../../results.js';
import { isPending, scoreDeal } from './scoring.js';

/**
 * Statistiques par joueur sur toutes les parties. Une manche qui attend ses résultats ne compte pas.
 * - partie gagnée = 1er (ex æquo compris) d'une partie terminée ;
 * - meilleur score de partie = plus haut total, sur les parties ayant au moins une manche comptée.
 */
export function skullStats(state) {
  const stats = new Map(state.players.map((p) => [p.id, {
    id: p.id, name: p.name, gamesPlayed: 0, gamesFinished: 0, gamesWon: 0,
    rounds: 0, bidsMade: 0, bidPct: null, zeroTried: 0, zeroMade: 0,
    bestRound: null, worstRound: null, bestGame: null,
  }]));

  for (const game of state.games) {
    const { deals, totals, ranking } = computeGame({ scoreDeal, isPending }, game);
    const counted = deals.filter((d) => d.result);
    for (const id of game.playerIds) {
      const s = stats.get(id);
      if (!s) continue;
      s.gamesPlayed++;
      if (counted.length) s.bestGame = Math.max(s.bestGame ?? -Infinity, totals[id]);
      if (game.finishedAt) {
        s.gamesFinished++;
        if (game.deals.length && ranking.find((r) => r.id === id).rank === 1) s.gamesWon++;
      }
      for (const { deal, result } of counted) {
        const made = result.made[id];
        s.rounds++;
        if (made) s.bidsMade++;
        if (deal.entries.find((e) => e.playerId === id).bid === 0) {
          s.zeroTried++;
          if (made) s.zeroMade++;
        }
        s.bestRound = Math.max(s.bestRound ?? -Infinity, result.scores[id]);
        s.worstRound = Math.min(s.worstRound ?? Infinity, result.scores[id]);
      }
    }
  }

  for (const s of stats.values()) if (s.rounds) s.bidPct = Math.round((100 * s.bidsMade) / s.rounds);
  return [...stats.values()].sort((a, b) => b.gamesWon - a.gamesWon || (b.bidPct ?? -1) - (a.bidPct ?? -1) || a.name.localeCompare(b.name, 'fr'));
}
