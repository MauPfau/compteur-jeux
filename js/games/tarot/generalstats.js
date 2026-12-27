// Statistiques générales du Tarot : toutes les donnes ensemble, sans distinguer les joueurs.
import { computeGame } from './stats.js';
import { CONTRACTS, THRESHOLDS, petitAuBoutSide } from './scoring.js';

const count = () => ({ count: 0, won: 0 });

/** Part en pour cent, arrondie ; null s'il n'y a rien à compter. */
export const percent = (part, whole) => (whole ? Math.round((100 * part) / whole) : null);

/**
 * Toutes les donnes de toutes les parties, en cours comprises. Une donne illisible est ignorée.
 * - `byBouts` : indice = nombre de bouts de l'attaque ;
 * - records : { gameId, at, … } ou null ; à égalité, le plus ancien reste ;
 * - `topDeal` : plus gros gain d'un joueur sur une donne ; `topGame` : plus gros total sur une partie terminée.
 */
export function generalStats(state) {
  const s = {
    games: 0, finished: 0, deals: 0, won: 0, averagePoints: null,
    byContract: Object.fromEntries(Object.keys(CONTRACTS).map((c) => [c, count()])),
    byBouts: THRESHOLDS.map(count),
    bestWin: null, worstLoss: null, topDeal: null, topGame: null,
    petits: { attack: 0, defense: 0 }, poignees: 0, chelems: 0,
  };
  let points = 0;

  for (const game of [...state.games].sort((a, b) => a.createdAt - b.createdAt)) {
    const { deals, totals } = computeGame(game);
    s.games++;
    for (const { deal, result } of deals) {
      if (!result) continue;
      const { won, diff, attackPoints, scores } = result;
      s.deals++;
      points += attackPoints;
      for (const group of [s, s.byContract[deal.contract], s.byBouts[deal.bouts]]) {
        if (group !== s) group.count++;
        if (won) group.won++;
      }
      const record = { gameId: game.id, at: deal.createdAt, playerId: deal.takerId, contract: deal.contract, diff: Math.abs(diff) };
      const key = won ? 'bestWin' : 'worstLoss';
      if (!s[key] || record.diff > s[key].diff) s[key] = record;
      for (const id of game.playerIds) {
        if (scores[id] > (s.topDeal?.points ?? 0)) s.topDeal = { gameId: game.id, at: deal.createdAt, playerId: id, points: scores[id] };
      }
      const side = petitAuBoutSide(deal, game.playerIds);
      if (side) s.petits[side]++;
      s.poignees += (deal.poignees || []).length;
      if (deal.chelem?.result === 'attack' || deal.chelem?.result === 'defense') s.chelems++;
    }
    if (!game.finishedAt) continue;
    s.finished++;
    for (const id of game.playerIds) {
      if (totals[id] > (s.topGame?.points ?? 0)) s.topGame = { gameId: game.id, at: game.createdAt, playerId: id, points: totals[id] };
    }
  }
  if (s.deals) s.averagePoints = points / s.deals;
  return s;
}
