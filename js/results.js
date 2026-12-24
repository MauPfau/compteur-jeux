// Calculs communs à tous les jeux : totaux d'une partie, évolution, classement et fin.
import { fmt } from './ui.js';

/**
 * Résultat d'une partie : chaque donne calculée, totaux, évolution et classement.
 * Une donne illisible (ne devrait pas arriver) est ignorée dans les totaux.
 * Une manche qui attend ses résultats ne compte pas encore.
 * @param {object} type type de jeu (voir js/games.js), pour son calcul des points
 */
export function computeGame(type, game) {
  const ids = game.playerIds;
  const running = Object.fromEntries(ids.map((id) => [id, 0]));
  const cumulative = [{ ...running }];
  const deals = game.deals.map((deal) => {
    if (type.isPending?.(deal)) return { deal, result: null };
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

/** « Alice », « Alice et Bob », « Alice, Bob et Chloé ». */
export const nameList = (names) => (names.length > 1
  ? `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`
  : names[0]);

/** « Alice et Bob ont atteint 500 points. » */
export const targetMessage = (names, target) => (
  `${nameList(names)} ${names.length > 1 ? 'ont' : 'a'} atteint ${fmt(target)} points.`);

/** Manche qui attend ses résultats, ou null. */
export const pendingDeal = (type, game) => (type.isPending && game.deals.find((d) => type.isPending(d))) || null;

/**
 * Fin de partie atteinte : celle que décrit le jeu, sinon le score visé.
 * @returns {null | {message: string, canAdd: boolean}} canAdd : peut-on encore ajouter une donne ?
 */
export function gameEnding(type, game, totals, name) {
  if (pendingDeal(type, game)) return null;
  if (type.ending) return type.ending(game, totals, name);
  const reached = targetReached(game, totals);
  return reached.length ? { message: targetMessage(reached.map(name), game.options.target), canAdd: true } : null;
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
