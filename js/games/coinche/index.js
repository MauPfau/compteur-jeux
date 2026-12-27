// La Coinche, décrite pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
import {
  LEVELS, cleanDeal, ending, mapDeal, scoreDeal, sides, validateDeal,
} from './scoring.js';
import { dealView } from './deal.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

function describeDeal(deal, result, name) {
  const level = deal.level > 1 ? `, ${LEVELS.find(([n]) => n === deal.level)?.[1].toLowerCase()}` : '';
  return {
    title: `${name(deal.takerId)}, ${deal.contract}`,
    detail: result ? `${result.made ? 'réussi' : 'chuté'}${level}` : 'invalide',
    highlight: result?.takers ?? null,
  };
}

export const coinche = {
  id: 'coinche',
  name: 'Coinche',
  emblem: '<path d="M12 2C9.5 6 3.5 8.8 3.5 13.5a4.3 4.3 0 0 0 7.3 3.1C10.7 19 9.8 20.7 8 22h8c-1.8-1.3-2.7-3-2.8-5.4a4.3 4.3 0 0 0 7.3-3.1C20.5 8.8 14.5 6 12 2z"/>',
  storageKey: 'compteur-coinche',
  about: {
    text: 'Compte les points des deux équipes avec le barème de la Fédération Française de Belote.',
    points: [
      'Contrats, coinche, belote et annonces',
      'Score visé modifiable, 1 000 par défaut',
      'Courbe des scores et statistiques par joueur',
    ],
  },
  dealWord: 'donne',
  players: {
    min: 4,
    max: 4,
    error: 'Choisis 4 joueurs.',
    hint: 'Touche les 4 joueurs dans l\'ordre autour de la table : le 1er joue avec le 3e, le 2e avec le 4e.',
  },
  targetScore: 1000,
  signedScores: false,
  highlightHint: 'Case colorée = équipe qui a pris.',
  sides,
  cleanDeal,
  validateDeal,
  scoreDeal,
  mapDeal,
  ending,
  describeDeal,
  dealView,
  statsView,
  rulesView,
};
