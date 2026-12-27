// 7 Wonders Duel, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
// Une partie n'a qu'une feuille, commune aux deux joueurs : elle a donc son propre écran et son propre calcul.
import {
  DEFAULTS, cleanDeal, compute, describeOptions, mapDeal, validateDeal, validateNew, validateOptions,
} from './scoring.js';
import { dealView } from './deal.js';
import { opponents, resultText, resultView } from './result.js';
import { optionsView } from './options.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

export const duel = {
  id: '7wondersduel',
  name: '7 Wonders Duel',
  emblem: '<path d="M1.5 19.5L8 6l6.5 13.5z"/><path opacity=".55" d="M12.6 11.6L15.5 6 22 19.5h-5.6z"/>',
  storageKey: 'compteur-7wondersduel',
  about: {
    text: 'Compte les points des deux joueurs à la fin de la partie, ou note une suprématie.',
    points: [
      'Pièces converties en points, égalités départagées',
      'Extensions Panthéon et Agora',
      'Statistiques par type de victoire',
    ],
  },
  dealWord: 'feuille',
  players: {
    min: 2,
    max: 2,
    error: 'Choisis 2 joueurs.',
    hint: 'Touche les deux joueurs. Le résultat se saisit une seule fois, à la fin.',
  },
  targetScore: null,
  signedScores: false,
  highlightHint: '',
  options: {
    defaults: DEFAULTS, validate: validateOptions, describe: describeOptions, view: optionsView,
    changeHint: 'Le résultat déjà noté compte 0 pour une extension ajoutée : ouvre-le pour le compléter. Une extension retirée ne compte plus, mais ses points reviennent si tu la remets.',
  },
  cleanDeal,
  validateDeal,
  validateNew,
  mapDeal,
  compute,
  scoreDeal: () => ({ scores: {} }), // remplacé par compute
  describeDeal: () => ({ title: 'Résultat', detail: '', highlight: null }),
  liveText: (game, name) => resultText(game, name) ?? opponents(game, name),
  gameView: resultView,
  dealView,
  statsView,
  rulesView,
};
