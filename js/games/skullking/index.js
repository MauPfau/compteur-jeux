// Le Skull King, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
import { plural } from '../../ui.js';
import {
  cleanDeal, ending, isPending, mapDeal, scoreDeal, validateDeal, validateNew,
} from './scoring.js';
import { dealView } from './deal.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

function describeDeal(deal, result) {
  const kept = result && Object.values(result.made).filter(Boolean).length;
  let detail = 'invalide';
  if (isPending(deal)) detail = 'en attente';
  else if (result) detail = `${plural(kept, 'pari')} ${kept > 1 ? 'tenus' : 'tenu'}`;
  return { title: plural(deal.cards, 'carte'), detail, highlight: null };
}

function cellNote(deal, playerId) {
  const e = deal.entries.find((x) => x.playerId === playerId);
  if (!e) return null;
  return e.tricks === null ? `pari ${e.bid}` : `${e.tricks}/${e.bid}`;
}

export const skullking = {
  id: 'skullking',
  name: 'Skull King',
  storageKey: 'compteur-skullking',
  dealWord: 'manche',
  players: {
    min: 2,
    max: 8,
    error: 'Choisis 2 à 8 joueurs.',
    hint: 'Touche les joueurs dans l\'ordre autour de la table (2 à 8 joueurs).',
  },
  targetScore: null,
  signedScores: true,
  highlightHint: 'Sous le score : plis faits / pari.',
  removable: 'last',
  cleanDeal,
  validateDeal,
  validateNew,
  scoreDeal,
  mapDeal,
  isPending,
  ending,
  describeDeal,
  cellNote,
  dealView,
  statsView,
  rulesView,
};
