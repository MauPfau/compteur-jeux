// Magic, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
// Une app companion plus qu'un compteur : les « donnes » sont des actions, et la partie a son propre écran.
import {
  DEFAULTS, cleanDeal, cleanOptions, compute, describeAction, describeOptions, liveText, mapDeal, validateDeal, validateNew, validateOptions,
} from './state.js';
import { boardView } from './board.js';
import { optionsView } from './options.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

export const magic = {
  id: 'magic',
  name: 'Magic',
  emblem: '<path fill-rule="evenodd" d="M7 2.5h10a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM12 6c.6 3.9 1.6 5.2 4.6 6-3 .8-4 2.1-4.6 6-.6-3.9-1.6-5.2-4.6-6 3-.8 4-2.1 4.6-6z"/>',
  storageKey: 'compteur-magic',
  about: {
    companion: true,
    text: 'Suit les points de vie en direct, le téléphone posé au milieu de la table.',
    points: [
      'Commander ou Classique',
      'Poison, blessures de commandant et taxe',
      'Dés, pile ou face, journal des changements',
    ],
  },
  dealWord: 'action',
  players: {
    min: 2,
    max: 6,
    error: 'Choisis 2 à 6 joueurs.',
    hint: 'Touche les joueurs dans l\'ordre du tour (2 à 6). Le premier sera en haut à gauche du téléphone.',
  },
  targetScore: null,
  signedScores: false,
  highlightHint: '',
  options: {
    defaults: DEFAULTS, validate: validateOptions, describe: describeOptions, view: optionsView, clean: cleanOptions,
    changeHint: 'Changer les points de vie de départ décale ceux de tous les joueurs.',
  },
  cleanDeal,
  validateDeal,
  validateNew,
  mapDeal,
  compute,
  scoreDeal: () => ({ scores: {} }), // remplacé par compute
  describeDeal: (deal, result, name) => ({ title: describeAction(deal, name), detail: '', highlight: null }),
  liveText,
  gameView: boardView,
  dealView: boardView, // une action se fait sur l'écran de la partie, sans page de saisie
  statsView,
  rulesView,
};
