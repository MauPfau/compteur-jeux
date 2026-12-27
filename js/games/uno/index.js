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
  emblem: '<rect x="3" y="5.5" width="9.5" height="14" rx="2" transform="rotate(-16 7.7 12.5)" opacity=".55"/><rect x="10.5" y="4.5" width="9.5" height="14" rx="2" transform="rotate(12 15.2 11.5)"/>',
  storageKey: 'compteur-uno',
  about: {
    text: 'Additionne les points de chaque manche, jusqu\'au score visé.',
    points: [
      'Boutons +20 et +50 pour les cartes spéciales',
      'Score visé modifiable, 500 par défaut',
      'Courbe des scores et statistiques',
    ],
  },
  dealWord: 'manche',
  players: {
    min: 2,
    max: 10,
    error: 'Choisis 2 à 10 joueurs.',
    hint: 'Touche les joueurs de la partie (2 à 10).',
  },
  targetScore: 500,
  signedScores: false,
  highlightHint: 'Case colorée = gagnant de la manche.',
  cleanDeal,
  validateDeal,
  scoreDeal,
  mapDeal,
  describeDeal,
  dealView,
  statsView,
  rulesView,
};
