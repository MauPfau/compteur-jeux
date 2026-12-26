// Lecture de la saisie d'une catégorie d'Harmonies, et bouton qui mène au décompte.
import { parseWhole } from '../../ui.js';
import { CARD_KEYS, isValid, limitText, nextCategory, progress, rows } from './scoring.js';

/** Texte d'une case → nombre, null si elle est vide, NaN si elle est illisible. */
export const readBox = (text) => (text.trim() ? parseWhole(text) : null);

/** Une case tapée convient-elle ? (vide compris) */
export function isBoxValid(key, text) {
  const n = readBox(text);
  return n === null || isValid(key, CARD_KEYS.includes(key) ? [n] : n);
}

/**
 * Valeur à ranger pour un joueur : un nombre, une liste pour les cartes, ou null (pas encore compté).
 * @param {string|string[]} typed une case, ou une par carte
 * @param {number|number[]|null} previous valeur déjà enregistrée
 * @param {boolean} validated l'écran est-il validé ? Sans carte, cela veut dire « aucune ».
 */
export function readCategory(key, typed, previous, validated) {
  const isCards = CARD_KEYS.includes(key);
  if ([typed].flat().some((text) => !isBoxValid(key, text))) throw new Error(limitText(key));
  if (!isCards) return readBox(typed);
  const cards = typed.map(readBox).filter((n) => n !== null);
  return cards.length || validated || previous !== null ? cards : null;
}

/** « Commencer le décompte », puis « Continuer : Bâtiments ». */
export function resume(game) {
  if (progress(game).done === 0) return 'Commencer le décompte';
  const next = nextCategory(game);
  return `Continuer : ${rows(game.options).find(({ key }) => key === next)?.label}`;
}
