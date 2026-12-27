// 7 Wonders, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
import {
  DEFAULTS, cleanDeal, describeOptions, mapDeal, rows, scoreDeal, tieBreak, validateDeal, validateOptions,
} from './scoring.js';
import { dealView } from './deal.js';
import { optionsView } from './options.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

export const sevenWonders = {
  id: '7wonders',
  name: '7 Wonders',
  emblem: '<path d="M9.5 3.5h5v4h-5z"/><path opacity=".75" d="M6.5 8.75h11v4.5h-11z"/><path opacity=".55" d="M3 14.5h18v5.5H3z"/>',
  storageKey: 'compteur-7wonders',
  about: {
    text: 'Remplit la feuille de score de chaque joueur à la fin de la partie.',
    points: [
      'Calcul de la science, du militaire et du trésor',
      'Égalités départagées par les pièces',
      'Extensions Leaders, Cities et Armada',
    ],
  },
  dealWord: 'feuille',
  players: {
    min: 3,
    max: 7,
    error: 'Choisis 3 à 7 joueurs.',
    hint: 'Touche les joueurs de la partie (3 à 7). On compte une seule fois, à la fin.',
  },
  targetScore: null,
  signedScores: false,
  highlightHint: '',
  options: {
    defaults: DEFAULTS, validate: validateOptions, describe: describeOptions, view: optionsView,
    changeHint: 'Une feuille déjà remplie compte 0 pour une extension ajoutée : ouvre-la pour la compléter. Une extension retirée ne compte plus, mais ses points reviennent si tu la remets.',
  },
  sheet: { rows },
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
