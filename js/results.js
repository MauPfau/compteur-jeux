// Calculs communs à tous les jeux : totaux d'une partie, évolution, classement et fin.
import { fmt } from './ui.js';

/** Camps d'une partie, dans l'ordre du tableau : les équipes du jeu, sinon un camp par joueur. */
export const sidesOf = (type, playerIds) => (
  type.sides?.(playerIds) ?? playerIds.map((id) => ({ id, playerIds: [id] })));

/** Partie jouée par les positions du jeu (`type.seats.players`) au lieu de joueurs nommés : toutes, et dans l'ordre. */
export const isSeated = (seats, playerIds) => !!seats && seats.length === playerIds.length && seats.every((s, i) => s.id === playerIds[i]);

/** Nom d'un camp : « Anne », ou « Anne et Chloé » pour une équipe. */
export function sideNamer(type, playerIds, playerName) {
  const members = new Map(sidesOf(type, playerIds).map((s) => [s.id, s.playerIds]));
  return (sideId) => nameList((members.get(sideId) ?? [sideId]).map((id) => playerName(id)));
}

/**
 * Résultat d'une partie : chaque donne calculée, totaux, évolution et classement.
 * Une donne illisible (ne devrait pas arriver) est ignorée dans les totaux.
 * Totaux et classement portent sur les camps (joueurs ou équipes).
 * Une manche qui attend ses résultats ne compte pas encore.
 * @param {object} type type de jeu (voir js/games.js), pour son calcul des points ; `compute` remplace tout ce calcul
 */
export function computeGame(type, game) {
  if (type.compute) return type.compute(game);
  const ids = sidesOf(type, game.playerIds).map((s) => s.id);
  const running = Object.fromEntries(ids.map((id) => [id, 0]));
  const cumulative = [{ ...running }];
  const deals = game.deals.map((deal) => {
    if (type.isPending?.(deal)) return { deal, result: null };
    let result = null;
    try {
      result = type.scoreDeal(deal, game.playerIds, game.options);
    } catch {
      result = null;
    }
    if (result) for (const id of ids) running[id] += result.scores[id];
    cumulative.push({ ...running });
    return { deal, result };
  });
  const totals = { ...running };
  return { deals, totals, cumulative, ranking: rank(ids, totals, tieValue(type, game)) };
}

/** Camps qui ont atteint le score visé de la partie ([] si elle n'en a pas). */
export function targetReached(game, totals) {
  const target = game.options?.target;
  return target ? Object.keys(totals).filter((id) => totals[id] >= target) : [];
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
  const sideName = sideNamer(type, game.playerIds, name);
  if (type.ending) return type.ending(game, totals, sideName);
  const reached = targetReached(game, totals);
  return reached.length ? { message: targetMessage(reached.map(sideName), game.options.target), canAdd: true } : null;
}

/** Une feuille enregistrée est-elle entièrement remplie ? Toujours, si le jeu ne dit rien. */
export const isSheetComplete = (type, deal, options) => type.sheet?.isComplete?.(deal, options) ?? true;

/** Joueurs dont la feuille de score reste à remplir ou à compléter ([] pour un jeu sans feuilles). */
export const missingSheets = (type, game) => (type.sheet
  ? game.playerIds.filter((id) => !game.deals.some((d) => d.playerId === id && isSheetComplete(type, d, game.options))) : []);

/** Valeur de départage d'un joueur, ou null si elle n'est pas saisie. */
const tieValue = (type, game) => type.tieBreak && ((id) => {
  const sheet = game.deals.find((d) => d.playerId === id);
  return (sheet && type.tieBreak.value(sheet)) ?? null;
});

/** Joueurs à égalité en tête, toutes feuilles remplies, dans un jeu qui sait les départager. */
export function topTie(type, game) {
  if (!type.tieBreak || missingSheets(type, game).length) return [];
  const { totals } = computeGame(type, game);
  const best = Math.max(...Object.values(totals));
  const tied = game.playerIds.filter((id) => totals[id] === best);
  return tied.length > 1 ? tied : [];
}

/** Les mêmes, tant qu'il manque la valeur d'au moins un d'entre eux. */
export function openTie(type, game) {
  const tied = topTie(type, game);
  return tied.some((id) => tieValue(type, game)(id) === null) ? tied : [];
}

/**
 * Classement : rang partagé en cas d'égalité (1, 1, 3…).
 * `tieOf` départage les premiers, une fois la valeur de chacun d'eux connue.
 */
export function rank(ids, totals, tieOf) {
  const best = Math.max(...ids.map((id) => totals[id]));
  const first = ids.filter((id) => totals[id] === best);
  const known = !!tieOf && first.every((id) => tieOf(id) !== null);
  const extra = (id) => (known && totals[id] === best ? tieOf(id) : 0);
  const compare = (a, b) => totals[b] - totals[a] || extra(b) - extra(a);
  const sorted = [...ids].sort(compare);
  return sorted.map((id) => ({
    id,
    total: totals[id],
    rank: 1 + sorted.filter((o) => compare(o, id) < 0).length,
  }));
}
