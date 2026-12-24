// Statistiques de 7 Wonders Duel par joueur, sur toutes les parties enregistrées.
import { stat } from '../../ui.js';
import { sheetStatsView } from '../../views/sheetstats.js';
import { LABELS, duelStats } from './stats.js';

const WINS = {
  points: 'Victoires aux points', military: 'Victoires militaires', science: 'Victoires scientifiques', politics: 'Victoires politiques',
};

export const statsView = (ctx) => sheetStatsView(ctx, duelStats(ctx.store.getState()), LABELS,
  ({ wins }) => Object.entries(WINS).map(([end, label]) => stat(label, wins[end])));
