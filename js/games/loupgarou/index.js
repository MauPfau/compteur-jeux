// Loup-Garou, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
// Une app companion pour le meneur : les « donnes » sont ses actions, et la partie a son propre écran.
import { DEFAULTS, cleanDeal, cleanOptions, describeOptions, mapDeal, validateChange, validateDeal, validateOptions } from './actions.js';
import { compute } from './state.js';
import { homeText, liveText } from './texts.js';
import { boardView } from './board.js';
import { optionsView } from './options.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

export const loupgarou = {
  id: 'loupgarou',
  name: 'Loup-Garou',
  emblem: '<path fill-rule="evenodd" d="M3.8 2l4.6 3.9a10 10 0 0 1 7.2 0L20.2 2l.9 8.6c.3 3-1.4 5.2-4 6.6L12 22l-5.1-4.8c-2.6-1.4-4.3-3.6-4-6.6zM7 10.2l3.9 2.1-3 1zm10 0l-3.9 2.1 3 1zM10.3 16.8h3.4L12 18.9z"/>',
  storageKey: 'compteur-loupgarou',
  about: {
    companion: true,
    text: 'Aide le meneur à conduire la partie ; le téléphone reste dans ses mains.',
    points: [
      'Rôles de chacun et nuit guidée étape par étape',
      'Votes, morts et victoire',
      'Jeu de base et extension Personnages',
    ],
  },
  dealWord: 'action',
  players: {
    min: 5,
    max: 43,
    error: 'Choisis 5 à 43 joueurs.',
    hint: 'Touche les joueurs dans l\'ordre de la table, dans le sens des aiguilles d\'une montre (sans le meneur).',
  },
  targetScore: null,
  signedScores: false,
  highlightHint: '',
  removable: 'last',
  options: {
    defaults: DEFAULTS, validate: validateOptions, validateChange, describe: describeOptions, view: optionsView, clean: cleanOptions,
  },
  cleanDeal,
  validateDeal,
  mapDeal,
  compute,
  scoreDeal: () => ({ scores: {} }), // remplacé par compute
  describeDeal: () => ({ title: 'Action', detail: '', highlight: null }), // l'écran de la partie a son propre journal
  liveText,
  homeText,
  gameView: boardView,
  dealView: boardView, // une action se fait sur l'écran de la partie, sans page de saisie
  statsView,
  rulesView,
};
