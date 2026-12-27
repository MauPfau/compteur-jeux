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
  emblem: '<path fill-rule="evenodd" d="M12 2C6.8 2 3 5.7 3 10.5c0 3 1.5 5.3 3.7 6.7V20a2 2 0 0 0 2 2h6.6a2 2 0 0 0 2-2v-2.8c2.2-1.4 3.7-3.7 3.7-6.7C21 5.7 17.2 2 12 2zM8.3 9a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zm7.4 0a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zM12 14l1.3 2.6h-2.6z"/>',
  storageKey: 'compteur-skullking',
  about: {
    text: 'Note les paris, puis les plis et les bonus, et calcule les points des 10 manches.',
    points: [
      'Bonus : 14, Sirènes, Pirates, Skull King, Butin, Rascal',
      'Contrôle du nombre de plis',
      'Statistiques des paris tenus',
    ],
  },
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
