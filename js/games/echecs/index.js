// Échecs, décrits pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
// Une app companion : le téléphone est la pendule, les « donnes » sont des actions, et la partie a son propre écran.
import {
  DEFAULTS, cleanDeal, cleanOptions, compute, describeOptions, homeText, liveText, mapDeal, validateChange, validateDeal, validateNew, validateOptions,
} from './state.js';
import { boardView } from './board.js';
import { optionsView } from './options.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

export const echecs = {
  id: 'echecs',
  name: 'Échecs',
  emblem: '<path d="M12 2.5a3.8 3.8 0 0 1 2.3 6.8h1.9v2.2h-1.9c.2 2.9 1.1 4.9 2.9 6.5H6.8c1.8-1.6 2.7-3.6 2.9-6.5H7.8V9.3h1.9A3.8 3.8 0 0 1 12 2.5zM5.5 19h13v2.5h-13z"/>',
  storageKey: 'compteur-echecs',
  about: {
    companion: true,
    text: 'Remplace la pendule, avec une moitié d\'écran par joueur.',
    points: [
      'Cadences courantes, ou la tienne',
      'Avec ou sans secondes ajoutées par coup',
      'Pause, correction des temps et revanche',
    ],
  },
  dealWord: 'action',
  players: {
    min: 2,
    max: 2,
    error: 'Choisis 2 joueurs.',
    hint: 'Touche les deux joueurs. Le premier aura les Blancs\u00a0; tu peux inverser ou tirer au sort ensuite.',
  },
  targetScore: null,
  signedScores: false,
  highlightHint: '',
  options: {
    defaults: DEFAULTS, validate: validateOptions, validateChange, describe: describeOptions, view: optionsView, clean: cleanOptions,
    changeHint: 'La nouvelle cadence compte depuis le début de la partie : le temps déjà utilisé reste utilisé.',
  },
  cleanDeal,
  validateDeal,
  validateNew,
  mapDeal,
  compute,
  scoreDeal: () => ({ scores: {} }), // remplacé par compute
  describeDeal: (deal) => ({ title: deal.kind, detail: '', highlight: null }), // la pendule n'affiche pas ses actions
  countDeals: () => 0, // des appuis et des pauses : rien à annoncer avant une suppression
  homeText,
  liveText,
  gameView: boardView,
  dealView: boardView, // un coup se joue sur la pendule, sans page de saisie
  statsView,
  rulesView,
};
