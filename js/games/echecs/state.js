// Échecs : réglages, actions et état d'une partie. Le téléphone sert de pendule : chaque coup, pause, correction
// ou résultat est une « action », rangée comme une donne ; les temps sont toujours recalculés, sans affichage ici.
import { ofName, plural } from '../../ui.js';

export const DEFAULTS = { whiteId: null, minutes: 10, increment: 0, separate: false, times: {} };
export const MAX_MINUTES = 180;
export const MAX_INCREMENT = 60;
export const LOW_MS = 20000; // au-dessous, le temps est en alerte et s'affiche au dixième
export const EXTRA_MS = 60000; // temps ajouté pour continuer une partie dont le temps est écoulé

/** Cadences proposées : [minutes par joueur, secondes ajoutées par coup]. */
export const PRESETS = [
  ['Bullet', [[1, 0], [1, 1], [2, 1]]],
  ['Blitz', [[3, 2], [5, 0], [5, 3]]],
  ['Rapide', [[10, 0], [10, 5], [15, 10]]],
  ['Lente', [[30, 0], [30, 20]]],
];

const WINS = { mate: 'par mat', resign: 'par abandon', time: 'au temps' };
const DRAWS = { agreement: 'accord', stalemate: 'pat', time: 'temps écoulé, mat impossible', other: 'autre raison' };

/** Champs gardés pour chaque sorte d'action. */
const FIELDS = { move: ['playerId', 'spent'], think: ['playerId', 'spent'], adjust: ['playerId', 'n'], result: ['winnerId', 'how'] };
const fieldsOf = (kind) => (Object.hasOwn(FIELDS, kind) ? FIELDS[kind] : []);

// Réglages

/** Temps d'un joueur : le sien, ou celui de la partie. */
export function timeOf({ minutes, increment, separate, times }, id) {
  const own = separate ? times[id] : null;
  return own ? { minutes: own.minutes, increment: own.increment } : { minutes, increment };
}

/** « 3 min + 2 s » ; espaces insécables, pour ne jamais séparer un nombre de son unité. */
export const cadence = ({ minutes, increment }) => `${minutes}\u00a0min${increment ? ` + ${increment}\u00a0s` : ''}`;

export function cleanOptions(options, playerIds, mapId = (id) => id) {
  const { minutes, increment } = options;
  const separate = options.separate === true;
  const whiteId = mapId(options.whiteId);
  const mapped = { ...options, separate, times: Object.fromEntries(Object.entries(options.times ?? {}).map(([id, time]) => [mapId(id), time])) };
  return {
    whiteId: playerIds.includes(whiteId) ? whiteId : playerIds[0],
    minutes,
    increment,
    separate,
    times: separate ? Object.fromEntries(playerIds.map((id) => [id, timeOf(mapped, id)])) : {},
  };
}

const within = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

function timeProblem({ minutes, increment }) {
  if (!within(minutes, 1, MAX_MINUTES)) return `Le temps va de 1 à ${MAX_MINUTES} minutes par joueur.`;
  if (!within(increment, 0, MAX_INCREMENT)) return `Les secondes par coup vont de 0 à ${MAX_INCREMENT}.`;
  return null;
}

export function validateOptions(options) {
  const { whiteId, times } = options;
  if (whiteId !== null && typeof whiteId !== 'string') return 'Réglages mal formés.';
  if (!times || typeof times !== 'object' || Object.values(times).some((time) => !time || typeof time !== 'object')) return 'Réglages mal formés.';
  // Avec des temps différents, celui de la partie n'est pas affiché : seul celui de chacun compte.
  const shown = options.separate && Object.keys(times).length ? Object.values(times) : [options];
  return shown.map(timeProblem).find(Boolean) ?? null;
}

export function validateChange(next, game) {
  const now = gameState(game);
  const then = gameState({ ...game, options: next });
  if (now.started && then.whiteId !== now.whiteId) return 'Les couleurs ne changent plus une fois la partie commencée.';
  if (game.playerIds.some((id) => then.remaining[id] <= 0)) return 'Avec cette cadence, un joueur n\'aurait plus de temps.';
  return null;
}

/** « 3 min + 2 s », ou « 3 min + 2 s contre 10 min » (Blancs d'abord) si les temps diffèrent. */
export function describeOptions(options, game) {
  if (!options.separate || !game) return options.separate ? 'Temps différents' : cadence(options);
  const { whiteId, blackId } = gameState({ ...game, options });
  return [whiteId, blackId].map((id) => cadence(timeOf(options, id))).join(' contre ');
}

// Actions

export const cleanDeal = (input) => ({ kind: input.kind, ...Object.fromEntries(fieldsOf(input.kind).map((key) => [key, input[key]])) });

export function mapDeal(deal, mapId) {
  const next = { ...deal };
  for (const key of ['playerId', 'winnerId']) if (key in deal) next[key] = mapId(deal[key]);
  return next;
}

export function validateDeal(deal, playerIds) {
  const { kind } = deal;
  if (!Object.hasOwn(FIELDS, kind)) return ['Action inconnue.'];
  if (kind === 'result') {
    if (deal.winnerId !== null && !playerIds.includes(deal.winnerId)) return ['Indique qui a gagné.'];
    return Object.hasOwn(deal.winnerId === null ? DRAWS : WINS, deal.how) ? [] : ['Indique comment la partie s\'est finie.'];
  }
  if (!playerIds.includes(deal.playerId)) return ['Joueur inconnu dans cette action.'];
  if (kind === 'adjust') return Number.isSafeInteger(deal.n) && deal.n !== 0 ? [] : ['Correction de temps mal formée.'];
  return Number.isSafeInteger(deal.spent) && deal.spent >= 0 ? [] : ['Temps de réflexion mal formé.'];
}

/** Une autre page a pu jouer, ou changer les temps, entre-temps. */
export function validateNew(deal, game) {
  const { turnId, remaining } = gameState(game);
  if (deal.kind === 'adjust') return remaining[deal.playerId] + deal.n > 0 ? null : 'Il doit rester du temps à ce joueur.';
  if (deal.kind === 'result') return null;
  if (deal.playerId !== turnId) return 'Ce n\'est pas à ce joueur de jouer.';
  if (deal.kind === 'move' && deal.spent >= remaining[turnId]) return 'Le temps de ce joueur est écoulé.';
  return null;
}

// État

/**
 * @returns {{whiteId: string, blackId: string, turnId: string, started: boolean, moves: Record<string, number>,
 *   remaining: Record<string, number>, flagId: string|null, result: {winnerId: string|null, how: string}|null}}
 *   `remaining` : millisecondes, réflexion en cours non comprise ; `flagId` : joueur dont le temps est écoulé ;
 *   `result` : null tant que la partie n'est pas terminée (une partie rouverte reprend normalement)
 */
export function gameState({ playerIds, options, deals, finishedAt }) {
  const whiteId = playerIds.includes(options.whiteId) ? options.whiteId : playerIds[0];
  const blackId = playerIds.find((id) => id !== whiteId);
  const moves = { [playerIds[0]]: 0, [playerIds[1]]: 0 };
  const remaining = Object.fromEntries(playerIds.map((id) => [id, timeOf(options, id).minutes * 60000]));
  let played = 0;
  let started = false;
  let result = null;
  for (const d of deals) {
    if (d.kind === 'result') result = { winnerId: d.winnerId, how: d.how };
    else if (d.kind === 'adjust') remaining[d.playerId] += d.n;
    else {
      started = true;
      remaining[d.playerId] -= d.spent;
      if (d.kind === 'move') {
        remaining[d.playerId] += timeOf(options, d.playerId).increment * 1000;
        moves[d.playerId]++;
        played++;
      }
    }
  }
  const turnId = played % 2 ? blackId : whiteId;
  return { whiteId, blackId, turnId, started, moves, remaining, flagId: remaining[turnId] <= 0 ? turnId : null, result: finishedAt ? result : null };
}

/** Pas de points : un gagnant devant l'autre, ou les deux à égalité. */
export function compute(game) {
  const { result } = gameState(game);
  const totals = Object.fromEntries(game.playerIds.map((id) => [id, 0]));
  const rank = (id) => (result?.winnerId && result.winnerId !== id ? 2 : 1);
  const ranking = game.playerIds.map((id) => ({ id, total: 0, rank: rank(id) })).sort((a, b) => a.rank - b.rank);
  return { deals: game.deals.map((deal) => ({ deal, result: {} })), totals, cumulative: [totals], ranking };
}

// Textes

const pad = (n) => String(n).padStart(2, '0');

/** « 9:59 », « 1:02:03 », et « 0:19,9 » quand le temps est bas. Arrondi vers le haut : zéro ne s'affiche qu'à zéro. */
export function clockText(ms) {
  const left = Math.max(0, ms);
  const low = left < LOW_MS;
  const tenths = low ? Math.ceil(left / 100) : Math.ceil(left / 1000) * 10;
  const seconds = Math.floor(tenths / 10);
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return `${h ? `${h}:${pad(m)}` : m}:${pad(s)}${low ? `,${tenths % 10}` : ''}`;
}

/** « Léa gagne par mat », « Partie nulle : pat », ou null si aucun résultat n'est noté. */
export function outcome(game, name) {
  const { result } = gameState(game);
  if (!result) return null;
  return result.winnerId === null ? `Partie nulle : ${DRAWS[result.how]}` : `${name(result.winnerId)} gagne ${WINS[result.how]}`;
}

/** Nombre de coups au sens des échecs : un coup, ce sont les Blancs puis les Noirs. */
export const countMoves = ({ moves }) => Math.max(...Object.values(moves));

export function liveText(game, name) {
  const { whiteId, blackId, remaining } = gameState(game);
  return [whiteId, blackId].map((id) => `${name(id)} ${clockText(remaining[id])}`).join(' · ');
}

export function homeText(game, name) {
  const state = gameState(game);
  const { result } = state;
  const status = () => {
    if (!game.finishedAt) return 'Non terminée';
    if (!result) return 'Terminée';
    return result.winnerId === null ? 'Nulle' : `Victoire ${ofName(name(result.winnerId))}`;
  };
  return {
    title: `${name(state.whiteId)} – ${name(state.blackId)}`,
    detail: `${describeOptions(game.options, game)} · ${plural(countMoves(state), 'coup')}`,
    status: status(),
  };
}
