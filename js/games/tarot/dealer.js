// Donneur d'une donne, facultatif : il sert de repère et ne change jamais les points.
import { positionsOf, turnOrder } from './positions.js';

/** Joueur qui distribue après le donneur de la dernière donne ; null si celle-ci n'en a pas. */
export function nextDealer(game) {
  const order = turnOrder(positionsOf(game), game.playerIds);
  const i = order.indexOf(game.deals.at(-1)?.dealerId);
  return i < 0 ? null : order[(i + 1) % order.length];
}
