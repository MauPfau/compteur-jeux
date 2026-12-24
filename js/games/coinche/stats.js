// Statistiques de la Coinche par joueur.
import { computeGame, sidesOf } from '../../results.js';
import { scoreDeal, sides } from './scoring.js';

/**
 * Statistiques par joueur sur toutes les parties.
 * - partie gagnée = équipe 1re (ex æquo compris) d'une partie terminée ;
 * - prises et contrats coinchés : au preneur seul ;
 * - capots réalisés et meilleure donne : aux deux joueurs de l'équipe.
 */
export function coincheStats(state) {
  const stats = new Map(state.players.map((p) => [p.id, {
    id: p.id, name: p.name, gamesPlayed: 0, gamesFinished: 0, gamesWon: 0,
    taken: 0, takenMade: 0, takenPct: null, doubledMade: 0, doubledLost: 0, capots: 0, bestDeal: null,
  }]));

  for (const game of state.games) {
    const { deals, ranking } = computeGame({ scoreDeal, sides }, game);
    for (const side of sidesOf({ sides }, game.playerIds)) {
      const won = game.deals.length > 0 && ranking.find((r) => r.id === side.id).rank === 1;
      for (const id of side.playerIds) {
        const s = stats.get(id);
        if (!s) continue;
        s.gamesPlayed++;
        if (game.finishedAt) {
          s.gamesFinished++;
          if (won) s.gamesWon++;
        }
        for (const { deal, result } of deals) {
          if (!result) continue;
          s.bestDeal = Math.max(s.bestDeal ?? 0, result.scores[side.id]);
          if (deal.capot && result.takers === side.id) s.capots++;
          if (deal.takerId !== id) continue;
          s.taken++;
          if (result.made) s.takenMade++;
          if (deal.level > 1) s[result.made ? 'doubledMade' : 'doubledLost']++;
        }
      }
    }
  }

  for (const s of stats.values()) if (s.taken) s.takenPct = Math.round((100 * s.takenMade) / s.taken);
  return [...stats.values()].sort((a, b) => b.gamesWon - a.gamesWon || (b.takenPct ?? -1) - (a.takenPct ?? -1) || a.name.localeCompare(b.name, 'fr'));
}
