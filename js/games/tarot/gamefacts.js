// Chiffres d'une seule partie de Tarot, affichés sous sa courbe. Fonctions pures, sans accès au DOM.
// `cumulative` : totaux après chaque donne, départ à 0 compris (voir computeGame de js/results.js).
import { computeGame } from './stats.js';

/** Joueurs en tête, ex æquo compris. */
function leaders(totals, ids) {
  const best = Math.max(...ids.map((id) => totals[id]));
  return ids.filter((id) => totals[id] === best);
}

/** Combien de fois la première place passe d'un joueur à un autre. Une égalité en tête ne compte pas. */
export function leadChanges(cumulative, ids) {
  let last = null;
  let changes = 0;
  for (const totals of cumulative.slice(1)) {
    const [leader, other] = leaders(totals, ids);
    if (other) continue;
    if (last && leader !== last) changes++;
    last = leader;
  }
  return changes;
}

/**
 * Plus forte hausse d'un joueur entre un creux (un total juste après une perte) et un sommet qui suit.
 * @returns {null | {playerId: string, points: number, from: number, to: number}} `from`, `to` : première et dernière donne de la hausse
 */
export function comeback(cumulative, ids) {
  let best = null;
  for (const id of ids) {
    let low = null;
    for (let i = 1; i < cumulative.length; i++) {
      const total = cumulative[i][id];
      if (total < cumulative[i - 1][id] && (!low || total <= low.total)) low = { total, at: i };
      else if (low && total - low.total > (best?.points ?? 0)) best = { playerId: id, points: total - low.total, from: low.at + 1, to: i };
    }
  }
  return best;
}

/**
 * Une donne illisible est ignorée, mais garde son numéro. À égalité, le premier record reste.
 * - `bestGain` : plus gros gain d'un joueur sur une donne, ou null ;
 * - `players`, dans l'ordre du classement : `leads`, donnes après lesquelles il est en tête (ex æquo compris) ;
 *   `best`, son plus gros gain, ou null s'il n'a jamais gagné de points.
 */
export function gameFacts(game) {
  const ids = game.playerIds;
  const { deals, cumulative, ranking } = computeGame(game);
  const players = new Map(ranking.map(({ id }) => [id, { id, takes: 0, takesWon: 0, leads: 0, best: null }]));
  const facts = { deals: 0, won: 0, leadChanges: leadChanges(cumulative, ids), bestGain: null, comeback: comeback(cumulative, ids) };
  deals.forEach(({ deal, result }, i) => {
    if (!result) return;
    const taker = players.get(deal.takerId);
    facts.deals++;
    taker.takes++;
    if (result.won) {
      facts.won++;
      taker.takesWon++;
    }
    for (const id of leaders(cumulative[i + 1], ids)) players.get(id).leads++;
    for (const id of ids) {
      const points = result.scores[id];
      const player = players.get(id);
      if (points > (player.best ?? 0)) player.best = points;
      if (points > (facts.bestGain?.points ?? 0)) facts.bestGain = { playerId: id, points, deal: i + 1 };
    }
  });
  return { ...facts, players: [...players.values()] };
}
