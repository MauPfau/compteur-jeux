// Harmonies, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
import {
  DEFAULTS, cleanDeal, describeOptions, mapDeal, rows, scoreDeal, tieBreak, validateDeal, validateOptions,
} from './scoring.js';

export const harmonies = {
  id: 'harmonies',
  name: 'Harmonies',
  storageKey: 'compteur-harmonies',
  dealWord: 'feuille',
  players: {
    min: 2,
    max: 4,
    error: 'Choisis 2 à 4 joueurs.',
    hint: 'Touche les joueurs de la partie (2 à 4). On compte une seule fois, à la fin.',
  },
  targetScore: null,
  signedScores: false,
  highlightHint: '',
  options: { defaults: DEFAULTS, validate: validateOptions, describe: describeOptions },
  sheet: { rows },
  tieBreak,
  cleanDeal,
  validateDeal,
  scoreDeal,
  mapDeal,
  describeDeal: (deal, result, name) => ({ title: name(deal.playerId), detail: '', highlight: null }),
};
