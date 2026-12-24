// Statistiques d'Harmonies par joueur, sur toutes les feuilles enregistrées.
import { sheetStatsView } from '../../views/sheetstats.js';
import { harmoniesStats } from './stats.js';

const PARTS = {
  trees: 'Arbres', mountains: 'Montagnes', fields: 'Champs', buildings: 'Bâtiments', water: 'Eau', animals: 'Cartes Animal',
  spirit: 'Esprit', sanctuaries: 'Sanctuaires', whispers: 'Murmures',
};

export const statsView = (ctx) => sheetStatsView(ctx, harmoniesStats(ctx.store.getState()), PARTS);
