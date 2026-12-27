// Positions à la table (Nord, Sud, Est, Ouest), facultatives, pour une partie à quatre joueurs.

/** Dans l'ordre des colonnes de la feuille de marque de la FFT. */
export const POSITIONS = [['N', 'Nord'], ['S', 'Sud'], ['E', 'Est'], ['O', 'Ouest']];
export const POSITION_NAMES = Object.fromEntries(POSITIONS);
/** Sens du jeu : inverse des aiguilles d'une montre. */
const TURN = ['N', 'O', 'S', 'E'];

export const canHavePositions = (playerIds) => playerIds.length === POSITIONS.length;

/** Garde les places déjà choisies et donne les places libres aux autres joueurs, dans le sens du jeu. */
export function completePositions(chosen, playerIds) {
  const free = new Set(TURN);
  const kept = {};
  for (const id of playerIds) if (free.delete(chosen[id])) kept[id] = chosen[id];
  const rest = [...free];
  return Object.fromEntries(playerIds.map((id) => [id, kept[id] ?? rest.shift()]));
}

/** Place un joueur ; celui qui y était prend sa place. */
export function movePlayer(positions, id, position) {
  const other = Object.keys(positions).find((x) => positions[x] === position);
  return { ...positions, ...(other && { [other]: positions[id] }), [id]: position };
}

/** Joueurs rangés selon ces places, ou null si la partie n'a pas de positions. */
function orderBy(places, positions, playerIds) {
  if (!positions) return null;
  const order = places.map((place) => playerIds.find((id) => positions[id] === place));
  return order.length === playerIds.length && order.every(Boolean) ? order : null;
}

/** Joueurs dans l'ordre de la feuille de marque, ou null si la partie n'a pas de positions. */
export const sheetOrder = (positions, playerIds) => orderBy(POSITIONS.map(([key]) => key), positions, playerIds);

/** Joueurs dans le sens du jeu ; sans positions, dans l'ordre choisi à la création de la partie. */
export const turnOrder = (positions, playerIds) => orderBy(TURN, positions, playerIds) ?? playerIds;

/** Des positions connues, chacune une seule fois. */
export function validPositions(positions) {
  if (typeof positions !== 'object' || Array.isArray(positions)) return false;
  const values = Object.values(positions);
  return values.every((p) => TURN.includes(p)) && new Set(values).size === values.length;
}
