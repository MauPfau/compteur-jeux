// Le Tarot, décrit pour les écrans et les données communs (forme du type de jeu : voir js/games.js).
import { CONTRACTS, scoreDeal, validateDeal } from './scoring.js';
import { dealView } from './deal.js';
import { statsView } from './statsview.js';
import { rulesView } from './rules.js';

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
  return d;
}

/** Remplace les identifiants des joueurs (import dans un téléphone qui les connaît déjà). */
const mapDeal = (d, mapId) => ({
  ...d,
  takerId: mapId(d.takerId),
  partnerId: d.partnerId === undefined ? undefined : mapId(d.partnerId),
  petitAuBoutBy: mapId(d.petitAuBoutBy),
  poignees: (d.poignees || []).map((p) => ({ ...p, playerId: mapId(p.playerId) })),
});

const describeDeal = (deal, result) => ({
  title: CONTRACTS[deal.contract]?.label ?? '?',
  detail: result ? `${result.won ? 'gagnée' : 'chutée'} de ${Math.abs(result.diff)}` : 'invalide',
  highlight: deal.takerId,
});

export const tarot = {
  id: 'tarot',
  name: 'Tarot',
  storageKey: 'compteur-tarot',
  dealWord: 'donne',
  players: {
    min: 3,
    max: 5,
    error: 'Choisis 3, 4 ou 5 joueurs.',
    hint: 'Touche les joueurs dans l\'ordre autour de la table (3 à 5 joueurs).',
  },
  targetScore: null,
  signedScores: true,
  highlightHint: 'Case verte = preneur.',
  cleanDeal,
  validateDeal,
  scoreDeal,
  mapDeal,
  describeDeal,
  dealView,
  statsView,
  rulesView,
};
