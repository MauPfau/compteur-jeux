// Loup-Garou : réglages et actions du meneur. Les contrôles portent sur la forme seulement, jamais sur les règles du jeu :
// une règle maison doit passer, et une vieille sauvegarde doit toujours s'importer.
import { plural } from '../../ui.js';
import { ROLES, STEP, TEAMS, WOLF_CARDS } from './roles.js';

export const DEFAULTS = { deck: {} };
export const MAX_NOTE = 200;
export const MAX_TEXT = 60;

/** Raisons d'une mort, écrites sans accord au masculin ou au féminin. */
export const CAUSES = {
  loups: 'victime des loups',
  grandloup: 'victime du Grand-Méchant-Loup',
  blanc: 'victime du Loup-Garou Blanc',
  sorciere: 'poison de la Sorcière',
  rouille: 'épée rouillée',
  vote: 'vote du village',
  egalite: 'égalité au vote',
  chasseur: 'tir du Chasseur',
  chagrin: 'chagrin',
  autre: 'autre raison',
};

const isRecord = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

// Réglages : les cartes en jeu

export const deckSize = (deck) => Object.values(deck).reduce((sum, n) => sum + n, 0);
/** Cartes à prévoir : une par joueur, et deux de plus au centre avec le Voleur. */
export const cardsNeeded = (deck, playerCount) => playerCount + (deck.voleur ? 2 : 0);

export const cleanOptions = ({ deck }) => ({
  deck: isRecord(deck) ? Object.fromEntries(Object.keys(ROLES).filter((role) => deck[role]).map((role) => [role, deck[role]])) : deck,
});

export function deckProblem(deck, playerCount) {
  for (const [role, n] of Object.entries(deck)) {
    if (n > ROLES[role].max) return `Trop de cartes « ${ROLES[role].name} » : ${ROLES[role].max} au plus.`;
  }
  if (deck.soeur && deck.soeur !== 2) return 'Les Deux Sœurs se jouent à 2 cartes.';
  if (deck.frere && deck.frere !== 3) return 'Les Trois Frères se jouent à 3 cartes.';
  const size = deckSize(deck);
  const needed = cardsNeeded(deck, playerCount);
  if (size === needed) return null;
  return `Il faut ${needed} cartes pour ${playerCount} joueurs${deck.voleur ? ', dont 2 au centre pour le Voleur' : ''} : il y en a ${size}.`;
}

/** @param {string[]} [playerIds] absents à la lecture des données : un refus mettrait alors toutes les parties de côté */
export function validateOptions({ deck }, playerIds) {
  if (!isRecord(deck) || Object.values(deck).some((n) => !Number.isInteger(n) || n < 0)) return 'Cartes en jeu mal formées.';
  return playerIds ? deckProblem(deck, playerIds.length) : null;
}

export function validateChange({ deck }, game) {
  const same = Object.keys(ROLES).every((role) => (deck[role] ?? 0) === (game.options.deck[role] ?? 0));
  return same || !game.deals.length ? null : 'Les cartes ne changent plus une fois le tour de table commencé.';
}

export const wolfCount = (deck) => WOLF_CARDS.reduce((sum, role) => sum + (deck[role] ?? 0), 0);
export const describeOptions = ({ deck }) => `${plural(deckSize(deck), 'carte')} · ${plural(wolfCount(deck), 'loup')}`;

// Actions

/** Champs de chaque sorte d'action, avec leur nature. */
const FIELDS = {
  role: { playerId: 'player', role: 'role' },
  setup: { actor: 'roles', group: 'players' },
  night: {},
  step: { step: 'step', skipped: 'flag', targets: 'players', choice: 'choice', heal: 'player', poison: 'player', caught: 'flag', text: 'text' },
  dawn: { deaths: 'deaths' },
  vote: { result: 'result', playerId: 'player', deaths: 'deaths', servant: 'flag', second: 'flag' },
  death: { by: 'player', deaths: 'deaths' },
  captain: { playerId: 'player' },
  voters: { playerIds: 'players' },
  fix: { playerId: 'player', role: 'role', wolf: 'flag', alive: 'flag', charmed: 'flag', voteless: 'flag', lovers: 'players', heal: 'flag', poison: 'flag' },
  note: { playerId: 'player', text: 'note' },
  end: { team: 'team', winnerIds: 'players' },
};
const REQUIRED = { role: ['playerId', 'role'], step: ['step'], vote: ['result'], note: ['playerId'], end: ['team'] };
const fieldsOf = (kind) => (Object.hasOwn(FIELDS, kind) ? Object.entries(FIELDS[kind]) : []);
const isEmpty = (value) => value == null || value === false || value === '' || (Array.isArray(value) && !value.length);

const cleanDeath = (death) => ({ playerId: death?.playerId, cause: death?.cause, ...(death?.text && { text: death.text }) });

/** Ne garde que les champs connus. Un champ vide n'est pas écrit, sauf dans une correction, où « faux » veut dire quelque chose. */
export function cleanDeal(input) {
  const deal = { kind: input.kind };
  for (const [key, type] of fieldsOf(input.kind)) {
    const value = input[key];
    if (input.kind === 'fix' ? value == null : isEmpty(value)) continue;
    if (type === 'deaths') deal[key] = Array.isArray(value) ? value.map(cleanDeath) : value;
    else deal[key] = Array.isArray(value) ? [...value] : value;
  }
  return deal;
}

export function mapDeal(deal, mapId) {
  const next = { ...deal };
  for (const [key, type] of fieldsOf(deal.kind)) {
    if (!(key in deal)) continue;
    if (type === 'player') next[key] = mapId(deal[key]);
    else if (type === 'players' && Array.isArray(deal[key])) next[key] = deal[key].map(mapId);
    else if (type === 'deaths' && Array.isArray(deal[key])) next[key] = deal[key].map((d) => ({ ...d, playerId: mapId(d?.playerId) }));
  }
  return next;
}

const known = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);
const isText = (value, max) => typeof value === 'string' && value.length <= max;
const RESULTS = ['out', 'spared', 'tie', 'none'];
const ANSWERS = ['oui', 'non', 'loups', 'village'];

/** Problème d'un champ, ou null. */
function fieldProblem(type, value, isPlayer) {
  const PLAYER = 'Joueur inconnu dans cette action.';
  switch (type) {
    case 'player': return isPlayer(value) ? null : PLAYER;
    case 'players': return Array.isArray(value) && value.every(isPlayer) && new Set(value).size === value.length ? null : PLAYER;
    case 'role': return known(ROLES, value) ? null : 'Personnage inconnu.';
    case 'roles': return Array.isArray(value) && value.length <= 3 && value.every((r) => known(ROLES, r) && !WOLF_CARDS.includes(r))
      ? null : 'Le Comédien reçoit 3 cartes au plus, jamais des loups.';
    case 'step': return known(STEP, value) ? null : 'Étape inconnue.';
    case 'team': return known(TEAMS, value) ? null : 'Camp inconnu.';
    case 'result': return RESULTS.includes(value) ? null : 'Résultat du vote inconnu.';
    case 'choice': return ANSWERS.includes(value) || known(ROLES, value) ? null : 'Choix inconnu.';
    case 'flag': return typeof value === 'boolean' ? null : 'Action mal formée.';
    case 'text': return isText(value, MAX_TEXT) ? null : `Ce texte a ${MAX_TEXT} caractères au plus.`;
    case 'note': return isText(value, MAX_NOTE) ? null : `Une note a ${MAX_NOTE} caractères au plus.`;
    default: // morts
      if (!Array.isArray(value)) return 'Action mal formée.';
      if (!value.every((d) => isPlayer(d.playerId))) return PLAYER;
      if (!value.every((d) => known(CAUSES, d.cause))) return 'Raison de mort inconnue.';
      return value.every((d) => d.text === undefined || isText(d.text, MAX_TEXT)) ? null : `Une raison a ${MAX_TEXT} caractères au plus.`;
  }
}

export function validateDeal(deal, playerIds) {
  if (!Object.hasOwn(FIELDS, deal.kind)) return ['Action inconnue.'];
  if ((REQUIRED[deal.kind] ?? []).some((key) => !(key in deal))) return ['Action incomplète.'];
  const isPlayer = (id) => playerIds.includes(id);
  return fieldsOf(deal.kind).filter(([key]) => key in deal)
    .map(([key, type]) => fieldProblem(type, deal[key], isPlayer)).filter(Boolean);
}
