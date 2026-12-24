// Calcul d'une feuille de score de 7 Wonders (jeu de base, Leaders, Cities et Armada).
// Une feuille garde ce qui est compté sur la table ; l'app calcule le trésor et la science.
import { parseWhole } from '../../ui.js';

/** Réglages au départ : le jeu de base. */
export const DEFAULTS = { leaders: false, cities: false, armada: false };

export const EXPANSIONS = { leaders: 'Leaders', cities: 'Cities', armada: 'Armada' };

export const MAX_POINTS = 199;
export const MAX_SYMBOLS = 12;

const COINS_PER_POINT = 3;
const SET = 7;
const SET_ARISTOTLE = 10;

/** Message si les réglages d'une partie ne conviennent pas, sinon null. */
export const validateOptions = (options) => (
  Object.keys(EXPANSIONS).some((key) => typeof options[key] !== 'boolean') ? 'Réglage inconnu.' : null);

/** « Leaders · Cities ». */
export const describeOptions = (options) => (
  Object.keys(EXPANSIONS).filter((key) => options[key]).map((key) => EXPANSIONS[key]).join(' · ') || 'Jeu de base');

/** Nombres simples d'une feuille, avec leur nom dans les messages. */
const NUMBERS = {
  wonder: 'Merveille',
  coins: 'Pièces',
  debts: 'Dettes',
  warWon: 'Militaire, points gagnés',
  warLost: 'Militaire, points perdus',
  blue: 'Bleu',
  yellow: 'Jaune',
  purple: 'Violet',
  leaders: 'Leaders',
  black: 'Cités',
  navalWon: 'Naval, points gagnés',
  navalLost: 'Naval, points perdus',
  docks: 'Chantiers',
  islands: 'Îles',
};

/** Ne garde que les champs connus d'une feuille. `science` : rouages, compas, tablettes. */
export const cleanDeal = (input) => ({
  playerId: input.playerId,
  ...Object.fromEntries(Object.keys(NUMBERS).map((key) => [key, input[key] ?? 0])),
  science: Array.isArray(input.science) ? [...input.science] : input.science ?? [0, 0, 0],
  wild: input.wild ?? 0,
  aristotle: input.aristotle ?? false,
});

export const emptySheet = (playerId) => cleanDeal({ playerId });

/** Remplace l'identifiant du joueur (import dans un téléphone qui le connaît déjà). */
export const mapDeal = (deal, mapId) => ({ ...deal, playerId: mapId(deal.playerId) });

/** Nombre tapé dans un champ : vide = 0, illisible = NaN. */
export const fieldValue = (text) => (text.trim() ? parseWhole(text) : 0);

/** Lignes utiles de la feuille, dans l'ordre du carnet de score. */
export const rows = ({ leaders, cities, armada }) => [
  { key: 'wonder', label: 'Merveille', hint: 'Points des étapes construites.' },
  { key: 'treasury', label: 'Trésor', hint: `1 point par lot de ${COINS_PER_POINT} pièces.${cities ? ' Les dettes se retirent.' : ''}` },
  { key: 'military', label: 'Militaire', hint: 'Total des jetons Victoire, et total des jetons Défaite.' },
  { key: 'blue', label: 'Bleu', hint: 'Points des cartes bleues.' },
  { key: 'yellow', label: 'Jaune', hint: 'Points de fin de partie de ces cartes.' },
  { key: 'science', label: 'Science', hint: 'Compte aussi les symboles de ta merveille et de tes autres cartes.' },
  { key: 'purple', label: 'Violet', hint: `Points de fin de partie de ces cartes${armada ? ', 10 au plus par carte' : ''}.` },
  leaders && { key: 'leaders', label: 'Leaders', hint: 'Midas et Alexandre se comptent ici.' },
  cities && { key: 'black', label: 'Cités', hint: 'Points des cartes noires.' },
  armada && { key: 'naval', label: 'Naval', hint: 'Total des jetons Victoire navale, et total des jetons Défaite navale.' },
  armada && { key: 'docks', label: 'Chantiers', hint: 'Points de ton plateau Chantier naval.' },
  armada && { key: 'islands', label: 'Îles', hint: 'Points des cartes Île.' },
].filter(Boolean);

/** Problèmes d'une feuille (liste vide si tout va bien). */
export function validateDeal(deal, playerIds) {
  const isCount = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const errors = [];
  if (!playerIds.includes(deal.playerId)) errors.push('Joueur inconnu.');
  for (const [key, label] of Object.entries(NUMBERS)) {
    if (!isCount(deal[key], MAX_POINTS)) errors.push(`${label} : de 0 à ${MAX_POINTS}.`);
  }
  const symbols = Array.isArray(deal.science) && deal.science.length === 3 ? [...deal.science, deal.wild] : [NaN];
  if (!symbols.every((n) => isCount(n, MAX_SYMBOLS))) errors.push(`Science : de 0 à ${MAX_SYMBOLS} par symbole.`);
  if (typeof deal.aristotle !== 'boolean') errors.push('Aristote : oui ou non.');
  return errors;
}

/**
 * Points de science : le carré du nombre de chaque symbole, plus `perSet` par série de trois différents.
 * Les symboles au choix (`wild`) prennent la répartition qui rapporte le plus.
 */
export function sciencePoints([gears, compasses, tablets], wild, perSet = SET) {
  let best = 0;
  for (let i = 0; i <= wild; i++) {
    for (let j = 0; i + j <= wild; j++) {
      const counts = [gears + i, compasses + j, tablets + wild - i - j];
      best = Math.max(best, counts.reduce((sum, n) => sum + n * n, perSet * Math.min(...counts)));
    }
  }
  return best;
}

/** Points de chaque ligne utile, et leur total. Un champ illisible (NaN) rend sa ligne et le total illisibles. */
export function sheetPoints(deal, options) {
  const values = {
    ...deal,
    treasury: Math.floor(deal.coins / COINS_PER_POINT) - (options.cities ? deal.debts : 0),
    military: deal.warWon - deal.warLost,
    science: sciencePoints(deal.science, deal.wild, options.leaders && deal.aristotle ? SET_ARISTOTLE : SET),
    naval: deal.navalWon - deal.navalLost,
  };
  const parts = Object.fromEntries(rows(options).map(({ key }) => [key, values[key]]));
  return { parts, total: Object.values(parts).reduce((a, b) => a + b, 0) };
}

/** @returns {{scores: Record<string, number>, parts: Record<string, number>, total: number}} */
export function scoreDeal(deal, playerIds, options) {
  const errors = validateDeal(deal, playerIds);
  if (errors.length) throw new Error(errors.join(' '));
  const { parts, total } = sheetPoints(deal, options);
  return { scores: Object.fromEntries(playerIds.map((id) => [id, id === deal.playerId ? total : 0])), parts, total };
}

/** Égalité en tête : le plus de pièces l'emporte. Elles sont déjà sur la feuille, donc rien à demander. */
export const tieBreak = { label: 'Pièces', value: (deal) => deal.coins };
