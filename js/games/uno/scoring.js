// Calcul des points de l'Uno : le gagnant de la manche marque les cartes restées en main chez les autres.
import { parseWhole } from '../../ui.js';

export { parseWhole };

/** Garde-fou contre les fautes de frappe : aucune main réelle n'approche ce total. */
export const MAX_HAND = 1500;

/** Ne garde que les champs connus d'une manche. */
export function cleanDeal(input) {
  return {
    winnerId: input.winnerId ?? null,
    hands: (Array.isArray(input.hands) ? input.hands : []).map((h) => ({ playerId: h?.playerId, points: h?.points })),
  };
}

/** Problèmes d'une manche (liste vide si tout va bien). */
export function validateDeal(deal, playerIds) {
  if (!playerIds.includes(deal.winnerId)) return ['Choisis qui a fini.'];
  const others = playerIds.filter((id) => id !== deal.winnerId);
  const complete = deal.hands.length === others.length
    && others.every((id) => deal.hands.some((h) => h.playerId === id));
  if (!complete) return ['Indique les points de chaque joueur.'];
  if (deal.hands.some((h) => !Number.isInteger(h.points) || h.points < 0 || h.points > MAX_HAND)) {
    return [`Les points d'un joueur sont un nombre entier de 0 à ${MAX_HAND}.`];
  }
  return [];
}

export function scoreDeal(deal, playerIds) {
  const errors = validateDeal(deal, playerIds);
  if (errors.length) throw new Error(errors.join(' '));
  const total = deal.hands.reduce((sum, h) => sum + h.points, 0);
  const scores = Object.fromEntries(playerIds.map((id) => [id, id === deal.winnerId ? total : 0]));
  return { scores, total };
}

/** Remplace les identifiants des joueurs (import dans un téléphone qui les connaît déjà). */
export function mapDeal(deal, mapId) {
  const { winnerId, hands } = cleanDeal(deal);
  return { ...deal, winnerId: mapId(winnerId), hands: hands.map((h) => ({ ...h, playerId: mapId(h.playerId) })) };
}

/**
 * Manche décrite par le formulaire. Les points saisis pour le gagnant sont ignorés.
 * @param {{winnerId: string|null, texts: Record<string, string>}} form texte saisi par joueur
 */
export function dealFromForm({ winnerId, texts }, playerIds) {
  return {
    winnerId,
    hands: playerIds.filter((id) => id !== winnerId).map((playerId) => ({ playerId, points: parseWhole(texts[playerId] ?? '') })),
  };
}
