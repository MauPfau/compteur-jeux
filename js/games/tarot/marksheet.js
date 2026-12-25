// Calcul de la feuille de marque de la FFT : gains et pertes de chaque joueur dans deux colonnes.

/**
 * @param {string[]} playerIds
 * @param {{deal: object, result: {scores: Record<string, number>}|null}[]} deals donnes calculées (computeGame)
 * @returns {{rows: object[], digits: number, totals: Record<string, {plus: number|null, minus: number|null}>, balance: Record<string, number>}}
 *   `digits` : chiffres du plus grand nombre (3 au moins), pour la largeur des colonnes ; null = case vide ; `cells` d'une ligne vaut null si la donne est illisible
 */
export function markSheet(playerIds, deals) {
  const totals = Object.fromEntries(playerIds.map((id) => [id, { plus: null, minus: null }]));
  const rows = deals.map(({ deal, result }) => {
    if (!result) return { deal, cells: null };
    const cells = Object.fromEntries(playerIds.map((id) => {
      const score = result.scores[id];
      const side = score < 0 ? 'minus' : 'plus';
      totals[id][side] += Math.abs(score);
      return [id, { plus: null, minus: null, [side]: Math.abs(score) }];
    }));
    return { deal, cells };
  });
  const balance = Object.fromEntries(playerIds.map((id) => [id, totals[id].plus - totals[id].minus]));
  const sums = playerIds.flatMap((id) => [totals[id].plus, totals[id].minus]);
  const digits = Math.max(3, String(Math.max(...sums)).length);
  return { rows, digits, totals, balance };
}
