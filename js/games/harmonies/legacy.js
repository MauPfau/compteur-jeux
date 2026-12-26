// Feuilles d'Harmonies enregistrées avant le 2026-12-26 (livrets du jeu de base et de Crescendo).
// Elles gardent les éléments comptés sur la table, et non des points comme aujourd'hui (scoring.js).
// Rien n'écrit plus cette forme : elle est seulement contrôlée, puis convertie à la lecture.

/** Cases d'un plateau : aucun élément ne peut être compté plus de fois. */
const SPACES = 23;
const MAX_CARD = 99;
const MAX_NEIGHBOURS = 6;
const RIVER = [0, 0, 2, 5, 8, 11, 15];

/** Points d'un élément, selon la face jouée. */
const unitValues = ({ side }) => ({
  trees: side === 'D' ? [2, 4, 9] : [1, 3, 7],
  mountains: [1, 3, 7],
  fields: side === 'D' ? 6 : 5,
  buildings: side === 'C' ? 8 : 5,
  island: 5,
  sanctuary: 3,
  whispers: { alone: 2, shared: 5 },
});

/** Points d'une rivière : 6 jetons font 15 points, puis 4 par jeton. */
const riverValue = (length) => RIVER[length] ?? 15 + 4 * (length - 6);
const bySize = (counts, values) => counts.reduce((total, n, i) => total + n * values[i], 0);
const copy = (list) => (Array.isArray(list) ? [...list] : list);

export const isLegacy = (deal) => !('points' in deal);

/** Ne garde que les champs connus. `water` : longueur de la rivière, ou nombre d'îles sur la face B. */
export const cleanLegacy = (input) => ({
  playerId: input.playerId,
  trees: copy(input.trees),
  mountains: copy(input.mountains),
  fields: input.fields,
  buildings: input.buildings,
  water: input.water,
  animals: copy(input.animals ?? []),
  spirit: input.spirit ?? 0,
  sanctuaries: copy(input.sanctuaries ?? []),
  whispers: { alone: input.whispers?.alone ?? 0, shared: input.whispers?.shared ?? 0 },
  cubes: input.cubes ?? null,
});

/** Problèmes d'une ancienne feuille (liste vide si tout va bien). */
export function legacyErrors(deal, playerIds, options) {
  const isCount = (n, max = SPACES) => Number.isInteger(n) && n >= 0 && n <= max;
  const areCounts = (list, max, length = list?.length) => Array.isArray(list) && list.length === length && list.every((n) => isCount(n, max));
  const errors = [];
  if (!playerIds.includes(deal.playerId)) errors.push('Joueur inconnu.');
  if (!areCounts(deal.trees, SPACES, 3)) errors.push(`Arbres : de 0 à ${SPACES} par taille.`);
  if (!areCounts(deal.mountains, SPACES, 3)) errors.push(`Montagnes : de 0 à ${SPACES} par taille.`);
  if (!isCount(deal.fields)) errors.push(`Champs : de 0 à ${SPACES}.`);
  if (!isCount(deal.buildings)) errors.push(`Bâtiments : de 0 à ${SPACES}.`);
  if (!isCount(deal.water)) errors.push(`Eau : de 0 à ${SPACES}.`);
  else if (options.side === 'B' && deal.water === 0) errors.push('Eau : il y a toujours au moins une île.');
  if (!areCounts(deal.animals, MAX_CARD)) errors.push(`Cartes Animal : de 0 à ${MAX_CARD} points par carte.`);
  if (!isCount(deal.spirit, MAX_CARD)) errors.push(`Esprit : de 0 à ${MAX_CARD} points.`);
  if (!areCounts(deal.sanctuaries, MAX_NEIGHBOURS)) errors.push(`Sanctuaires : de 0 à ${MAX_NEIGHBOURS} cases voisines chacun.`);
  if (!isCount(deal.whispers.alone) || !isCount(deal.whispers.shared)) errors.push(`Murmures : de 0 à ${SPACES}.`);
  if (deal.cubes !== null && !isCount(deal.cubes, MAX_CARD)) errors.push(`Départage : de 0 à ${MAX_CARD} cubes.`);
  return errors;
}

/** La même feuille, en points (forme : voir scoring.js). Une extension absente de la partie n'a pas été comptée : null, pas 0. */
export function fromLegacy(deal, options) {
  const units = unitValues(options);
  const { playerId, trees, mountains, fields, buildings, water, animals, spirit, sanctuaries, whispers, cubes } = cleanLegacy(deal);
  return {
    playerId,
    points: {
      trees: bySize(trees, units.trees),
      mountains: bySize(mountains, units.mountains),
      fields: fields * units.fields,
      buildings: buildings * units.buildings,
      water: options.side === 'B' ? water * units.island : riverValue(water),
      spirit: options.spirits ? spirit : null,
      whispers: !options.whispers ? null : whispers.alone * units.whispers.alone + whispers.shared * units.whispers.shared,
    },
    animals,
    sanctuaries: options.sanctuaries ? sanctuaries.map((n) => n * units.sanctuary) : null,
    cubes,
  };
}
