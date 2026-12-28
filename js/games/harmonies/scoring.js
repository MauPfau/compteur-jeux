// Feuille de score d'Harmonies, en points déjà additionnés, comme la feuille du jeu.
// `null` = pas encore compté. Les feuilles de l'ancienne forme sont converties à la lecture (legacy.js).
import { cleanLegacy, fromLegacy, isLegacy, legacyErrors } from './legacy.js';

/** Une carte Animal ou un sanctuaire, et une autre case de la feuille. */
export const MAX_CARD = 99;
export const MAX_POINTS = 200;

/** Catégories qui gardent une valeur par carte ou par tuile. */
export const CARD_KEYS = ['animals', 'sanctuaries'];
const POINT_KEYS = ['trees', 'mountains', 'fields', 'buildings', 'water', 'spirit', 'whispers'];

/**
 * Réglages au départ. `side` (face du plateau, null si elle n'est pas notée) est une simple information :
 * seules les feuilles de l'ancienne forme s'en servent pour leurs points (legacy.js).
 */
export const DEFAULTS = { side: null, spirits: false, sanctuaries: false, whispers: false };
/** Faces du plateau. A et B : noms du livret. Crescendo n'en donne pas à C et D : ce qui les distingue. */
export const SIDES = { A: 'La rivière', B: 'Les îles', C: 'Centre vide', D: 'Cases arides' };
const MODULES = { spirits: 'Esprits', sanctuaries: 'Sanctuaires', whispers: 'Murmures' };

/** Message si les réglages d'une partie ne conviennent pas, sinon null. */
export function validateOptions(options) {
  if (options.side !== null && !Object.keys(SIDES).includes(options.side)) return 'Choisis la face du plateau : A, B, C ou D.';
  if (Object.keys(MODULES).some((key) => typeof options[key] !== 'boolean')) return 'Réglage inconnu.';
  return null;
}

/** « Esprits · Murmures », précédé de « Face B (Les îles) » si la face est notée. null s'il n'y a rien à dire. */
export const describeOptions = (options) => [
  options.side && `Face ${options.side} (${SIDES[options.side]})`, ...Object.keys(MODULES).filter((key) => options[key]).map((key) => MODULES[key]),
].filter(Boolean).join(' · ') || null;

/** Catégories de la partie, dans l'ordre de la feuille du jeu, avec un rappel du barème. */
export const rows = (options) => [
  { key: 'trees', label: 'Arbres', hint: 'Taille 1, 2, 3 : 1, 3, 7 points (face D : 2, 4, 9, et 0 sur une case aride).' },
  { key: 'mountains', label: 'Montagnes', hint: 'Taille 1, 2, 3 : 1, 3, 7 points, si elle en touche une autre.' },
  { key: 'fields', label: 'Champs', hint: '5 points par champ d\'au moins 2 jetons (face D : 6, si l\'un est sur une case ordinaire).' },
  { key: 'buildings', label: 'Bâtiments', hint: '5 points avec au moins 3 couleurs autour (face C : 8 points, 4 couleurs).' },
  { key: 'water', label: 'Eau', hint: 'Rivière de 1 à 6 jetons : 0, 2, 5, 8, 11, 15, puis 4 par jeton (face B : 5 par île).' },
  { key: 'animals', label: 'Animaux', hint: 'Par carte, même incomplète : le plus grand nombre qui n\'a plus de cube.' },
  options.sanctuaries && { key: 'sanctuaries', label: 'Sanctuaires', hint: 'Pour chacun, 3 points par case voisine de l\'une de ses 2 couleurs.' },
  options.spirits && { key: 'spirit', label: 'Esprit', hint: 'Points de la carte, 0 si son cube n\'est pas posé.' },
  options.whispers && { key: 'whispers', label: 'Murmures', hint: '2 points par cube seul, 5 par cube qui partage sa case avec un Animal ou un Esprit.' },
].filter(Boolean);

/** Feuille où rien n'est encore compté. */
export const emptySheet = (playerId) => ({
  playerId, points: Object.fromEntries(POINT_KEYS.map((key) => [key, null])), animals: null, sanctuaries: null, cubes: null,
});

/** Feuille en points, quelle que soit la version qui l'a enregistrée. */
export const toPoints = (deal, options) => (isLegacy(deal) ? fromLegacy(deal, options) : deal);

/** Valeur d'une catégorie : un nombre, une liste pour les cartes, ou null. */
export const valueOf = (sheet, key) => (CARD_KEYS.includes(key) ? sheet[key] : sheet.points[key]);

/** Nouvelle feuille avec cette valeur ; le reste ne change pas. */
export const withValue = (sheet, key, value) => (CARD_KEYS.includes(key)
  ? { ...sheet, [key]: value } : { ...sheet, points: { ...sheet.points, [key]: value } });

const copy = (list) => (Array.isArray(list) ? [...list] : list ?? null);

/** Ne garde que les champs connus d'une feuille. */
export const cleanDeal = (input) => (isLegacy(input) ? cleanLegacy(input) : {
  playerId: input.playerId,
  points: Object.fromEntries(POINT_KEYS.map((key) => [key, input.points?.[key] ?? null])),
  animals: copy(input.animals),
  sanctuaries: copy(input.sanctuaries),
  cubes: input.cubes ?? null,
});

/** Remplace l'identifiant du joueur (import dans un téléphone qui le connaît déjà). */
export const mapDeal = (deal, mapId) => ({ ...deal, playerId: mapId(deal.playerId) });

const isWhole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const LABELS = Object.fromEntries(rows({ spirits: true, sanctuaries: true, whispers: true }).map(({ key, label }) => [key, label]));

/** Ce qui est accepté dans une catégorie, pour un message d'erreur. */
export const limitText = (key) => (CARD_KEYS.includes(key)
  ? `${LABELS[key]} : de 0 à ${MAX_CARD} points par ${key === 'animals' ? 'carte' : 'tuile'}`
  : `${LABELS[key]} : un nombre entier de 0 à ${MAX_POINTS}`);

/** Cette valeur convient-elle à la catégorie ? null (pas encore compté) convient toujours. */
export const isValid = (key, value) => value === null || (CARD_KEYS.includes(key)
  ? Array.isArray(value) && value.every((n) => isWhole(n, MAX_CARD)) : isWhole(value, MAX_POINTS));

/** Problèmes d'une feuille (liste vide si tout va bien). */
export function validateDeal(deal, playerIds, options) {
  if (isLegacy(deal)) return legacyErrors(deal, playerIds, options);
  const errors = [...POINT_KEYS, ...CARD_KEYS].filter((key) => !isValid(key, valueOf(deal, key))).map((key) => `${limitText(key)}.`);
  if (!playerIds.includes(deal.playerId)) errors.unshift('Joueur inconnu.');
  if (deal.cubes !== null && !isWhole(deal.cubes, MAX_CARD)) errors.push(`Départage : de 0 à ${MAX_CARD} cubes.`);
  return errors;
}

export const sum = (list) => list.reduce((a, b) => a + b, 0);

/** @returns {{scores: Record<string, number>, parts: Record<string, number|null>, total: number}} */
export function scoreDeal(deal, playerIds, options) {
  const errors = validateDeal(deal, playerIds, options);
  if (errors.length) throw new Error(errors.join(' '));
  const sheet = toPoints(deal, options);
  const parts = Object.fromEntries(rows(options).map(({ key }) => {
    const value = valueOf(sheet, key);
    return [key, Array.isArray(value) ? sum(value) : value];
  }));
  const total = sum(Object.values(parts));
  return { scores: Object.fromEntries(playerIds.map((id) => [id, id === deal.playerId ? total : 0])), parts, total };
}

const COLUMNS = [['trees', 'mountains', 'fields', 'buildings', 'water'], ['animals'], ['sanctuaries', 'spirit', 'whispers']];

/**
 * Cases et sous-totaux de la feuille du jeu, colonne par colonne. Une case par carte ; une seule, vide ou à 0, s'il n'y en a pas.
 * @param {object|null} deal feuille enregistrée, null si rien n'est commencé
 * @returns {{boxes: {key: string, value: number|null}[], subtotal: number}[]}
 */
export function sheetColumns(deal, options) {
  const sheet = deal ? toPoints(deal, options) : emptySheet(null);
  const shown = rows(options).map(({ key }) => key);
  return COLUMNS.map((keys) => keys.filter((key) => shown.includes(key))).filter((keys) => keys.length).map((keys) => {
    const boxes = keys.flatMap((key) => {
      const value = valueOf(sheet, key);
      const list = Array.isArray(value) ? (value.length ? value : [0]) : [value];
      return list.map((n) => ({ key, value: n }));
    });
    return { boxes, subtotal: sum(boxes.map((b) => b.value)) };
  });
}

/** Toutes les catégories de la partie sont-elles comptées sur cette feuille ? */
export const isComplete = (deal, options) => rows(options).every(({ key }) => valueOf(toPoints(deal, options), key) !== null);

/** La catégorie est-elle comptée pour toute la table ? */
export const isCounted = (game, key) => game.playerIds.every((id) => {
  const deal = game.deals.find((d) => d.playerId === id);
  return !!deal && valueOf(toPoints(deal, game.options), key) !== null;
});

/** Première catégorie qui reste à compter, après `afterKey` s'il est donné. null s'il n'y en a pas. */
export function nextCategory(game, afterKey) {
  const keys = rows(game.options).map(({ key }) => key);
  return keys.slice(keys.indexOf(afterKey) + 1).find((key) => !isCounted(game, key)) ?? null;
}

/** Avancement du décompte. */
export function progress(game) {
  const all = rows(game.options);
  return { label: 'Catégories comptées', done: all.filter(({ key }) => isCounted(game, key)).length, total: all.length };
}

/** Égalité en tête : le plus grand nombre de cubes Animal posés l'emporte. */
export const tieBreak = {
  label: 'Cubes Animal posés',
  question: 'Combien de cubes Animal chacun a-t-il posés ?',
  value: (deal) => deal.cubes,
  apply: (deal, cubes) => ({ ...deal, cubes }),
};
