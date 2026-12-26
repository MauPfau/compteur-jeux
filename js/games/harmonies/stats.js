// Statistiques d'Harmonies par joueur.
import { sheetStats } from '../../sheetstats.js';
import { isComplete, scoreDeal, tieBreak } from './scoring.js';

const KEYS = ['trees', 'mountains', 'fields', 'buildings', 'water', 'animals', 'spirit', 'sanctuaries', 'whispers'];

export const harmoniesStats = (state) => sheetStats({ scoreDeal, tieBreak, sheet: { isComplete } }, KEYS, state);
