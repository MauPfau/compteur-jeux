// Calculs communs à tous les jeux : totaux d'une partie, évolution et classement.

/**
 * Résultat d'une partie : chaque donne calculée, totaux, évolution et classement.
 * Une donne illisible (ne devrait pas arriver) est ignorée dans les totaux.
 * @param {object} type type de jeu (voir js/games.js), pour son calcul des points
 */
export function computeGame(type, game) {
  const ids = game.playerIds;
  const running = Object.fromEntries(ids.map((id) => [id, 0]));
  const cumulative = [{ ...running }];
  const deals = game.deals.map((deal) => {
    let result = null;
    try {
      result = type.scoreDeal(deal, ids);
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

/** Joueurs qui ont atteint le score visé de la partie ([] si elle n'en a pas). */
export function targetReached(game, totals) {
  const target = game.options?.target;
  return target ? game.playerIds.filter((id) => totals[id] >= target) : [];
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
