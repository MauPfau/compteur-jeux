// Zombicide, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
// Une app companion : une partie est une campagne, et ses « donnes » sont les bilans de mission et les corrections.
import {
  DEFAULTS, cleanDeal, cleanOptions, compute, countMissions, describeOptions, homeText, isPending, liveText, mapDeal,
  validateChange, validateDeal, validateNew, validateOptions,
} from './state.js';
import { campaignView } from './campaign.js';
import { dealView } from './deal.js';
import { optionsView } from './options.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

export const zombicide = {
  id: 'zombicide',
  name: 'Zombicide',
  emblem: '<path d="M2 21.5c1.2-2.6 3.4-4 5.6-4.3l-.5-5.4-1.9-2.6a1.2 1.2 0 0 1 2-1.4l1.7 2.3-.6-5.6a1.2 1.2 0 0 1 2.4-.3l.8 5.2.2-6a1.2 1.2 0 0 1 2.4 0l.1 6 1-4.9a1.2 1.2 0 0 1 2.4.5l-1 6.1 1.5-1.9a1.2 1.2 0 0 1 1.9 1.5l-3.2 5-.4 3c2.2.4 4.3 1.7 5.6 4.3z"/>',
  storageKey: 'compteur-zombicide',
  about: {
    companion: true,
    text: 'Suit la progression des survivants d\'une session à l\'autre.',
    points: [
      'Campagne Fort Hendrix ou jeu de base',
      'Bilan guidé à la fin de chaque mission',
      'Fiche par survivant : expérience, compétences, matériel',
    ],
  },
  dealWord: 'mission',
  gameWord: 'campagne',
  players: {
    min: 1,
    max: 6,
    error: 'Choisis 1 à 6 joueurs.',
    hint: 'Touche les joueurs de la campagne (1 à 6).',
  },
  targetScore: null,
  signedScores: false,
  highlightHint: '',
  removable: 'last',
  editable: 'last',
  options: {
    defaults: DEFAULTS, validate: validateOptions, validateChange, describe: describeOptions, view: optionsView, clean: cleanOptions,
  },
  cleanDeal,
  validateDeal,
  validateNew,
  mapDeal,
  isPending,
  compute,
  scoreDeal: () => ({ scores: {} }), // remplacé par compute
  describeDeal: (deal) => ({ title: deal.kind, detail: '', highlight: null }), // l'écran de campagne a son propre historique
  countDeals: countMissions,
  homeText,
  liveText,
  gameView: campaignView,
  dealView,
  statsView,
  rulesView,
};
