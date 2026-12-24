// Statistiques de 7 Wonders par joueur.
import { sheetStats } from '../../sheetstats.js';
import { DEFAULTS, rows, scoreDeal, tieBreak } from './scoring.js';

/** Toutes les lignes possibles, extensions comprises : { wonder: 'Merveille', … }. */
export const LABELS = Object.fromEntries(
  rows(Object.fromEntries(Object.keys(DEFAULTS).map((key) => [key, true]))).map(({ key, label }) => [key, label]));

export const sevenWondersStats = (state) => sheetStats({ scoreDeal, tieBreak }, Object.keys(LABELS), state);
