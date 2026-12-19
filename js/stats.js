// Calculs dérivés des données : résultat d'une partie et statistiques par joueur.
import { scoreDeal, attackers, CONTRACTS } from './scoring.js';

/**
 * Résultat d'une partie : chaque donne calculée, totaux, évolution et classement.
 * Une donne illisible (ne devrait pas arriver) est ignorée dans les totaux.
 */
export function computeGame(game) {
  const ids = game.playerIds;
  const running = Object.fromEntries(ids.map((id) => [id, 0]));
  const cumulative = [{ ...running }];
  const deals = game.deals.map((deal) => {
    let result = null;
    try {
      result = scoreDeal(deal, ids);
    } catch {
      result = null;
    }
    if (result) for (const id of ids) running[id] += result.scores[id];
    cumulative.push({ ...running });
    return { deal, result };
  });
  const totals = { ...running };
  return { deals, totals, cumulative, ranking: rank(ids, totals) };
}

/** Classement : rang partagé en cas d'égalité (1, 1, 3…). */
export function rank(ids, totals) {
  const sorted = [...ids].sort((a, b) => totals[b] - totals[a]);
  return sorted.map((id) => ({
    id,
    total: totals[id],
    rank: 1 + sorted.filter((o) => totals[o] > totals[id]).length,
  }));
}

function emptyStats(player) {
  return {
    id: player.id,
    name: player.name,
    gamesPlayed: 0,
    gamesFinished: 0,
    gamesWon: 0,
    totalScore: 0,
    dealsPlayed: 0,
    takes: 0,
    takesWon: 0,
    takePct: null,
    byContract: Object.fromEntries(Object.keys(CONTRACTS).map((c) => [c, { count: 0, won: 0 }])),
    bestDeal: null,
    worstDeal: null,
    bestGame: null,
    petitsAuBout: 0,
    poignees: 0,
    chelems: 0,
  };
}

/**
 * Statistiques par joueur sur toutes les parties.
 * - partie gagnée = 1er (ex æquo compris) d'une partie terminée ;
 * - meilleure / pire donne = points gagnés ou perdus par le joueur sur une donne ;
 * - plus gros score = meilleur total du joueur sur une partie ;
 * - petits au bout = menés par le joueur ; poignées = montrées par le joueur ;
 *   chelems = réussis dans le camp de l'attaque.
 */
export function playerStats(state) {
  const stats = new Map(state.players.map((p) => [p.id, emptyStats(p)]));

  for (const game of state.games) {
    const { deals, totals, ranking } = computeGame(game);
    for (const id of game.playerIds) {
      const s = stats.get(id);
      if (!s) continue;
      s.gamesPlayed++;
      s.totalScore += totals[id];
      if (game.deals.length && (s.bestGame === null || totals[id] > s.bestGame)) s.bestGame = totals[id];
      if (game.finishedAt) {
        s.gamesFinished++;
        if (game.deals.length && ranking.find((r) => r.id === id).rank === 1) s.gamesWon++;
      }
    }
    for (const { deal, result } of deals) {
      if (!result) continue;
      const team = attackers(deal, game.playerIds);
      for (const id of game.playerIds) {
        const s = stats.get(id);
        if (!s) continue;
        const pts = result.scores[id];
        s.dealsPlayed++;
        if (s.bestDeal === null || pts > s.bestDeal) s.bestDeal = pts;
        if (s.worstDeal === null || pts < s.worstDeal) s.worstDeal = pts;
        if (deal.petitAuBoutBy === id) s.petitsAuBout++;
        s.poignees += (deal.poignees || []).filter((p) => p.playerId === id).length;
        if (deal.chelem?.result === 'attack' && team.includes(id)) s.chelems++;
      }
      const taker = stats.get(deal.takerId);
      if (taker) {
        taker.takes++;
        taker.byContract[deal.contract].count++;
        if (result.won) {
          taker.takesWon++;
          taker.byContract[deal.contract].won++;
        }
      }
    }
  }

  for (const s of stats.values()) {
    s.takePct = s.takes ? Math.round((100 * s.takesWon) / s.takes) : null;
  }
  return [...stats.values()].sort((a, b) => b.totalScore - a.totalScore || a.name.localeCompare(b.name, 'fr'));
}
