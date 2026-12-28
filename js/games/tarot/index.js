// Le Tarot, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
import { CONTRACTS, scoreDeal, validateDeal } from './scoring.js';
import { dealView } from './deal.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';
import { DEFAULTS, cleanOptions, describeOptions, ending, optionsView, validateOptions } from './options.js';
import { markSheetView } from './marksheetview.js';
import { gameFactsView } from './gamefactsview.js';
import { SEATS } from './positions.js';

/** Ne garde que les champs connus d'une donne (et retire les valeurs inutiles). */
function cleanDeal(input) {
  const d = {
    takerId: input.takerId,
    contract: input.contract,
    bouts: input.bouts,
    points: input.points,
    pointsFor: input.pointsFor === 'defense' ? 'defense' : 'attack',
    petitAuBoutBy: input.petitAuBoutBy ?? null,
    poignees: (input.poignees || []).map((p) => ({ playerId: p.playerId, size: p.size })),
    chelem: {
      announced: !!input.chelem?.announced,
      result: input.chelem?.result === 'attack' || input.chelem?.result === 'defense' ? input.chelem.result : 'none',
    },
  };
  if (input.partnerId !== undefined) d.partnerId = input.partnerId;
  if (input.dealerId != null) d.dealerId = input.dealerId;
  return d;
}

/** Remplace les identifiants des joueurs (import dans un téléphone qui les connaît déjà). */
const mapDeal = (d, mapId) => ({
  ...d,
  takerId: mapId(d.takerId),
  partnerId: d.partnerId === undefined ? undefined : mapId(d.partnerId),
  dealerId: d.dealerId == null ? undefined : mapId(d.dealerId),
  petitAuBoutBy: mapId(d.petitAuBoutBy),
  poignees: (d.poignees || []).map((p) => ({ ...p, playerId: mapId(p.playerId) })),
});

const describeDeal = (deal, result, name) => ({
  title: CONTRACTS[deal.contract]?.label ?? '?',
  detail: result ? `${result.won ? 'gagnée' : 'chutée'} de ${Math.abs(result.diff)}` : 'invalide',
  highlight: deal.takerId,
  note: deal.dealerId ? `Donneur : ${name(deal.dealerId)}` : null,
});

export const tarot = {
  id: 'tarot',
  name: 'Tarot',
  emblem: '<path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6l-6.3 3.6 1.5-7.1L1.8 9.2 9 8.4z"/>',
  storageKey: 'compteur-tarot',
  about: {
    text: 'Compte les points de chaque donne avec le barème de la Fédération Française de Tarot.',
    points: [
      'Contrats, bouts, petit au bout, poignées et chelem',
      'Feuille de marque officielle et courbe des scores',
      'Statistiques par joueur et par contrat',
    ],
  },
  dealWord: 'donne',
  players: {
    min: 3,
    max: 5,
    error: 'Choisis 3, 4 ou 5 joueurs.',
    hint: 'Touche les joueurs dans l\'ordre autour de la table (3 à 5 joueurs).',
  },
  seats: {
    label: 'Jouer par positions, sans noms',
    hint: 'À 4 joueurs. Ces parties ne comptent pas dans les statistiques par joueur.',
    players: SEATS,
  },
  targetScore: null,
  signedScores: true,
  highlightHint: 'Case colorée = preneur.',
  options: {
    defaults: DEFAULTS, validate: validateOptions, clean: cleanOptions, describe: describeOptions, view: optionsView,
  },
  ending,
  extraTab: { key: 'feuille', label: 'Feuille FFT', view: markSheetView },
  chartExtra: gameFactsView,
  cleanDeal,
  validateDeal,
  scoreDeal,
  mapDeal,
  describeDeal,
  dealView,
  statsView,
  rulesView,
};
