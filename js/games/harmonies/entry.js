// Lecture de la saisie d'une catégorie d'Harmonies, et bouton qui mène au décompte.
import { parseWhole } from '../../ui.js';
import { CARD_KEYS, isValid, limitText, nextCategory, rows, toPoints, valueOf } from './scoring.js';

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
 * @param {boolean} validated l'écran est-il validé ? Sans carte, cela veut dire « aucune ».
 */
export function readCategory(key, typed, validated) {
  const isCards = CARD_KEYS.includes(key);
  if ([typed].flat().some((text) => !isBoxValid(key, text))) throw new Error(limitText(key));
  if (!isCards) return readBox(typed);
  const cards = typed.map(readBox).filter((n) => n !== null);
  return cards.length || validated ? cards : null;
}

/** Ce qui est tapé, sans les cases vides ni les espaces : sert à savoir si un joueur a été modifié. */
const content = (typed) => JSON.stringify([typed].flat().map((text) => text.trim()).filter(Boolean));

/**
 * Valeur à enregistrer pour un joueur quand on quitte l'écran. Ce qui n'a pas été touché garde la valeur
 * enregistrée (`current`), même si une autre page de l'app l'a changée depuis l'ouverture de l'écran.
 * @param {{shown: string|string[], typed: string|string[], current: number|number[]|null, validated: boolean}} state
 *   `shown` : ce que l'écran affichait en s'ouvrant
 */
export function mergeCategory(key, { shown, typed, current, validated }) {
  const value = readCategory(key, typed, validated);
  if (content(typed) !== content(shown)) return value;
  // Rien de touché : seule une catégorie encore vide peut devenir « aucune carte », si l'écran est validé.
  return current === null && content(typed) === '[]' ? value : current;
}

/** « Commencer le décompte », puis « Continuer : Bâtiments ». */
export function resume(game) {
  const keys = rows(game.options).map(({ key }) => key);
  const started = game.deals.some((deal) => keys.some((key) => valueOf(toPoints(deal, game.options), key) !== null));
  if (!started) return 'Commencer le décompte';
  const next = nextCategory(game);
  return `Continuer : ${rows(game.options).find(({ key }) => key === next)?.label}`;
}
