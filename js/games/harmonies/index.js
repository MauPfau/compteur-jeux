// Harmonies, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
import {
  DEFAULTS, cleanDeal, describeOptions, isComplete, mapDeal, progress, rows, scoreDeal, tieBreak, toPoints, validateDeal, validateOptions,
} from './scoring.js';
import { dealView } from './deal.js';
import { resume } from './entry.js';
import { optionsView } from './options.js';
import { statsView } from './statsview.js';
import { sheetView } from './sheetview.js';
import { rulesView } from './rules.js';

export const harmonies = {
  id: 'harmonies',
  name: 'Harmonies',
  emblem: '<path d="M12 1.5L16.3 4v5L12 11.5 7.7 9V4z"/><path opacity=".75" d="M7 11l4.3 2.5v5L7 21l-4.3-2.5v-5z"/><path opacity=".55" d="M17 11l4.3 2.5v5L17 21l-4.3-2.5v-5z"/>',
  storageKey: 'compteur-harmonies',
  about: {
    text: 'Fait le décompte de fin de partie, une catégorie à la fois pour toute la table.',
    points: [
      'Résultat présenté comme la feuille du jeu',
      'Rappel du barème sur chaque écran',
      'Extensions Pulse et Crescendo',
    ],
  },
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
  options: {
    defaults: DEFAULTS, validate: validateOptions, describe: describeOptions, view: optionsView, adapt: toPoints,
    changeHint: 'Une extension ajoutée reste à compter. Une extension retirée ne compte plus, mais ses points reviennent si tu la remets.',
  },
  sheet: { rows, isComplete, progress, resume, view: sheetView },
  tieBreak,
  cleanDeal,
  validateDeal,
  scoreDeal,
  mapDeal,
  describeDeal: (deal, result, name) => ({ title: name(deal.playerId), detail: '', highlight: null }),
  dealView,
  statsView,
  rulesView,
};
