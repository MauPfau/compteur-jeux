// Statistiques de 7 Wonders par joueur, sur toutes les feuilles enregistrées.
import { sheetStatsView } from '../../views/sheetstats.js';
import { LABELS, sevenWondersStats } from './stats.js';

export const statsView = (ctx) => sheetStatsView(ctx, sevenWondersStats(ctx.store.getState()), LABELS);
