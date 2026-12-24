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
  storageKey: 'compteur-coinche',
  dealWord: 'donne',
  players: {
    min: 4,
    max: 4,
    error: 'Choisis 4 joueurs.',
    hint: 'Touche les 4 joueurs dans l\'ordre autour de la table : le 1er joue avec le 3e, le 2e avec le 4e.',
  },
  targetScore: 1000,
  signedScores: false,
  highlightHint: 'Case verte = équipe qui a pris.',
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
