// Feuilles d'Harmonies enregistrées avant le 2026-12-26 (livrets du jeu de base et de Crescendo).
// Elles gardent les éléments comptés sur la table, et non des points comme aujourd'hui (scoring.js).

export const SIDES = ['A', 'B', 'C', 'D'];

/** Réglages au départ : le jeu de base, face A, sans module. */
export const DEFAULTS = { side: 'A', spirits: false, sanctuaries: false, whispers: false };

const MODULES = { spirits: 'Esprits', sanctuaries: 'Sanctuaires', whispers: 'Murmures' };

/** Cases d'un plateau : aucun élément ne peut être compté plus de fois. */
export const SPACES = 23;
export const MAX_CARD = 99;
export const MAX_NEIGHBOURS = 6;

const TREES = [1, 3, 7];
const TREES_D = [2, 4, 9];
const MOUNTAINS = [1, 3, 7];
const RIVER = [0, 0, 2, 5, 8, 11, 15];

/** Points d'un élément, selon la face jouée (l'eau des faces A, C et D se compte à part). */
export const unitValues = ({ side }) => ({
  trees: side === 'D' ? TREES_D : TREES,
  mountains: MOUNTAINS,
  fields: side === 'D' ? 6 : 5,
  buildings: side === 'C' ? 8 : 5,
  island: 5,
  sanctuary: 3,
  whispers: { alone: 2, shared: 5 },
});

/** Points d'une rivière : 6 jetons font 15 points, puis 4 par jeton. */
const riverValue = (length) => RIVER[length] ?? 15 + 4 * (length - 6);

const sum = (list) => list.reduce((a, b) => a + b, 0);
const bySize = (counts, values) => sum(counts.map((n, i) => n * values[i]));

/** Message si les réglages d'une partie ne conviennent pas, sinon null. */
export function validateOptions(options) {
  if (!SIDES.includes(options.side)) return 'Choisis la face du plateau : A, B, C ou D.';
  if (Object.keys(MODULES).some((key) => typeof options[key] !== 'boolean')) return 'Réglage inconnu.';
  return null;
}

/** « Face B · Esprits ». */
export const describeOptions = (options) => [
  `Face ${options.side}`, ...Object.keys(MODULES).filter((key) => options[key]).map((key) => MODULES[key]),
].join(' · ');

/** Feuille vierge. `water` : longueur de la rivière, ou nombre d'îles sur la face B (toujours au moins une). */
export const emptySheet = (playerId, options) => ({
  playerId, trees: [0, 0, 0], mountains: [0, 0, 0], fields: 0, buildings: 0, water: options.side === 'B' ? 1 : 0,
  animals: [], spirit: 0, sanctuaries: [], whispers: { alone: 0, shared: 0 }, cubes: null,
});

/** Lignes utiles de la feuille, avec la condition à vérifier sur la table pour la face jouée. */
export function rows(options) {
  const { side } = options;
  return [
    { key: 'trees', label: 'Arbres', hint: side === 'D' ? 'Par taille, sans ceux posés sur une case aride.' : 'Nombre d\'arbres de chaque taille.' },
    { key: 'mountains', label: 'Montagnes', hint: 'Par taille, seulement celles qui en touchent une autre.' },
    { key: 'fields', label: 'Champs', hint: side === 'D' ? 'D\'au moins 2 jetons, dont un sur une case ordinaire.' : 'D\'au moins 2 jetons.' },
    { key: 'buildings', label: 'Bâtiments', hint: `Entourés d'au moins ${side === 'C' ? 4 : 3} couleurs différentes.` },
    side === 'B'
      ? { key: 'water', label: 'Îles', hint: 'Zones séparées par l\'eau. Il y en a toujours au moins une.' }
      : { key: 'water', label: 'Rivière', hint: 'Jetons de la plus longue, par le plus court chemin d\'un bout à l\'autre.' },
    { key: 'animals', label: 'Cartes Animal', hint: 'Pour chaque carte, même incomplète : le plus grand nombre qui n\'a plus de cube.' },
    options.spirits && { key: 'spirit', label: 'Esprit', hint: 'Points de la carte Esprit, 0 si son cube n\'est pas posé.' },
    options.sanctuaries && { key: 'sanctuaries', label: 'Sanctuaires', hint: 'Pour chacun, cases voisines dont le jeton du dessus est de l\'une de ses 2 couleurs.' },
    options.whispers && { key: 'whispers', label: 'Murmures', hint: 'Cubes seuls sur leur case, et cubes qui la partagent avec un Animal ou un Esprit.' },
  ].filter(Boolean);
}

const copy = (list) => (Array.isArray(list) ? [...list] : list);

/** Ne garde que les champs connus d'une feuille. */
export const cleanDeal = (input) => ({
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

/** Remplace l'identifiant du joueur (import dans un téléphone qui le connaît déjà). */
export const mapDeal = (deal, mapId) => ({ ...deal, playerId: mapId(deal.playerId) });

/** Problèmes d'une feuille (liste vide si tout va bien). */
export function validateDeal(deal, playerIds, options) {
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

/** Points de chaque ligne utile, et leur total. */
export function sheetPoints(deal, options) {
  const units = unitValues(options);
  const values = {
    trees: () => bySize(deal.trees, units.trees),
    mountains: () => bySize(deal.mountains, units.mountains),
    fields: () => deal.fields * units.fields,
    buildings: () => deal.buildings * units.buildings,
    water: () => (options.side === 'B' ? deal.water * units.island : riverValue(deal.water)),
    animals: () => sum(deal.animals),
    spirit: () => deal.spirit,
    sanctuaries: () => sum(deal.sanctuaries) * units.sanctuary,
    whispers: () => deal.whispers.alone * units.whispers.alone + deal.whispers.shared * units.whispers.shared,
  };
  const parts = Object.fromEntries(rows(options).map(({ key }) => [key, values[key]()]));
  return { parts, total: sum(Object.values(parts)) };
}

/** @returns {{scores: Record<string, number>, parts: Record<string, number>, total: number}} */
export function scoreDeal(deal, playerIds, options) {
  const errors = validateDeal(deal, playerIds, options);
  if (errors.length) throw new Error(errors.join(' '));
  const { parts, total } = sheetPoints(deal, options);
  return { scores: Object.fromEntries(playerIds.map((id) => [id, id === deal.playerId ? total : 0])), parts, total };
}

/** Égalité en tête : le plus grand nombre de cubes Animal posés l'emporte. */
export const tieBreak = {
  label: 'Cubes Animal posés',
  question: 'Combien de cubes Animal chacun a-t-il posés ?',
  value: (deal) => deal.cubes,
  apply: (deal, cubes) => ({ ...deal, cubes }),
};

/** Ancienne feuille : elle garde les éléments comptés sur la table, pas des points. */
export const isLegacy = (deal) => !('points' in deal);
export const cleanLegacy = cleanDeal;
export const legacyErrors = validateDeal;

/** La même feuille, en points (forme : voir scoring.js). */
export function fromLegacy(deal, options) {
  const all = { ...options, spirits: true, sanctuaries: true, whispers: true };
  const { animals, sanctuaries, ...points } = sheetPoints(deal, all).parts;
  return {
    playerId: deal.playerId,
    points,
    animals: [...deal.animals],
    sanctuaries: deal.sanctuaries.map((n) => n * unitValues(options).sanctuary),
    cubes: deal.cubes ?? null,
  };
}
