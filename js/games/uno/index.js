// L'Uno, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
import { plural } from '../../ui.js';
import { cleanDeal, validateDeal, scoreDeal, mapDeal } from './scoring.js';
import { dealView } from './deal.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

const describeDeal = (deal, result, name) => ({
  title: name(deal.winnerId),
  detail: result ? plural(result.total, 'point') : 'invalide',
  highlight: deal.winnerId,
});

export const uno = {
  id: 'uno',
  name: 'Uno',
  storageKey: 'compteur-uno',
  dealWord: 'manche',
  players: {
    min: 2,
    max: 10,
    error: 'Choisis 2 à 10 joueurs.',
    hint: 'Touche les joueurs de la partie (2 à 10).',
  },
  targetScore: 500,
  signedScores: false,
  highlightHint: 'Case verte = gagnant de la manche.',
  cleanDeal,
  validateDeal,
  scoreDeal,
  mapDeal,
  describeDeal,
  dealView,
  statsView,
  rulesView,
};
