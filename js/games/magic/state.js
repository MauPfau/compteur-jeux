// Magic : réglages, actions et état d'une partie. Chaque changement (vie, poison, élimination…) est une
// « action », rangée comme une donne ; l'état est toujours recalculé depuis les actions, sans affichage ici.
import { ofName, signed } from '../../ui.js';

export const START = { commander: 40, classic: 20 };
export const DEFAULTS = { mode: 'commander', life: START.commander, decks: {}, partners: {} };
export const MAX_LIFE = 999;
export const MAX_DECK = 30;
const MAX_CHANGE = 999;
const LETHAL_POISON = 10;
const LETHAL_DAMAGE = 21;

const MODES = { commander: 'Commander', classic: 'Classique' };

/** Champs gardés pour chaque sorte d'action. */
const FIELDS = {
  life: ['playerId', 'n'],
  poison: ['playerId', 'n'],
  damage: ['playerId', 'fromId', 'slot', 'n'],
  cast: ['playerId', 'slot', 'n'],
  out: ['playerId'],
  back: ['playerId'],
  winner: ['winnerIds'],
};
const fieldsOf = (kind) => (Object.hasOwn(FIELDS, kind) ? FIELDS[kind] : []);
const counts = (kind) => fieldsOf(kind).includes('n');

// Réglages

export function cleanOptions({ mode, life, decks, partners }, playerIds, mapId = (id) => id) {
  const perPlayer = (values, keep) => Object.fromEntries(Object.entries(values)
    .map(([id, value]) => [mapId(id), value])
    .filter(([id, value]) => playerIds.includes(id) && keep(value)));
  const trimmed = Object.fromEntries(Object.entries(decks).map(([id, deck]) => [id, typeof deck === 'string' ? deck.trim() : deck]));
  return {
    mode,
    life,
    decks: perPlayer(trimmed, (deck) => deck !== ''),
    partners: mode === 'commander' ? perPlayer(partners, (on) => on === true) : {},
  };
}

const isRecord = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export function validateOptions({ mode, life, decks, partners }) {
  if (!Object.hasOwn(MODES, mode)) return 'Choisis Commander ou Classique.';
  if (!Number.isInteger(life) || life < 1 || life > MAX_LIFE) return `Les points de vie de départ vont de 1 à ${MAX_LIFE}.`;
  if (!isRecord(decks) || !isRecord(partners)) return 'Réglages mal formés.';
  if (Object.values(decks).some((deck) => typeof deck !== 'string' || deck.length > MAX_DECK)) {
    return `Un nom de deck a ${MAX_DECK} caractères au plus.`;
  }
  return null;
}

/** « 1 point de vie », « 40 points de vie » ; `show` met en forme le nombre. */
const lifeText = (n, show = String) => `${show(n)} point${Math.abs(n) > 1 ? 's' : ''} de vie`;

export const describeOptions = ({ mode, life }) => `${MODES[mode]} · ${lifeText(life)}`;

// Actions

export function cleanDeal(input) {
  const deal = { kind: input.kind };
  for (const key of fieldsOf(input.kind)) deal[key] = key === 'winnerIds' ? (Array.isArray(input.winnerIds) ? [...input.winnerIds] : []) : input[key];
  return deal;
}

export function mapDeal(deal, mapId) {
  const next = { ...deal };
  for (const key of ['playerId', 'fromId']) if (key in deal) next[key] = mapId(deal[key]);
  if (Array.isArray(deal.winnerIds)) next.winnerIds = deal.winnerIds.map(mapId);
  return next;
}

export function validateDeal(deal, playerIds, options = DEFAULTS) {
  const { kind } = deal;
  if (!Object.hasOwn(FIELDS, kind)) return ['Action inconnue.'];
  const errors = [];
  const known = (id) => playerIds.includes(id);
  if (kind === 'winner') {
    const ids = deal.winnerIds;
    if (!ids.length || new Set(ids).size !== ids.length || !ids.every(known)) errors.push('Indique qui a gagné.');
    return errors;
  }
  if (!known(deal.playerId) || ('fromId' in deal && !known(deal.fromId))) errors.push('Joueur inconnu dans cette action.');
  if (counts(kind) && (!Number.isInteger(deal.n) || deal.n === 0 || Math.abs(deal.n) > MAX_CHANGE)) {
    errors.push(`Un changement va de 1 à ${MAX_CHANGE}.`);
  }
  if ('slot' in deal) {
    const owner = deal.fromId ?? deal.playerId;
    if (options.mode !== 'commander') errors.push('Il n\'y a pas de commandant dans cette partie.');
    else if (deal.slot !== 0 && !(deal.slot === 1 && options.partners?.[owner])) errors.push('Commandant inconnu.');
  }
  return errors;
}

/** Une autre page a pu éliminer ou faire revenir ce joueur entre-temps. */
export function validateNew(deal, game) {
  if (deal.kind !== 'out' && deal.kind !== 'back') return null;
  const { out } = gameState(game).players.find((p) => p.id === deal.playerId);
  if (deal.kind === 'out' && out) return 'Ce joueur est déjà hors jeu.';
  if (deal.kind === 'back' && !out) return 'Ce joueur est déjà en jeu.';
  return null;
}

/** Deux changements qui portent sur la même chose, et peuvent donc n'en faire qu'un. */
export const sameTarget = (a, b) => counts(a.kind) && a.kind === b.kind
  && ['playerId', 'fromId', 'slot'].every((key) => a[key] === b[key]);

// État

/**
 * @typedef {{id: string, life: number, poison: number, casts: [number, number], damage: Record<string, [number, number]>, out: boolean}} PlayerState
 *   `casts` et `damage` : un nombre par commandant (le second ne sert qu'avec deux commandants)
 * @returns {{players: PlayerState[], alive: string[], outOrder: string[], winnerIds: string[]}}
 *   `outOrder` : du premier au dernier éliminé ; `winnerIds` : vide tant que la partie n'est pas terminée
 */
export function gameState(game) {
  const players = game.playerIds.map((id) => ({ id, life: game.options.life, poison: 0, casts: [0, 0], damage: {}, out: false }));
  const byId = new Map(players.map((p) => [p.id, p]));
  let outOrder = [];
  let winnerIds = [];
  for (const d of game.deals) {
    const p = byId.get(d.playerId);
    if (d.kind === 'life') p.life += d.n;
    else if (d.kind === 'poison') p.poison += d.n;
    else if (d.kind === 'cast') p.casts[d.slot] += d.n;
    else if (d.kind === 'damage') {
      p.damage[d.fromId] ??= [0, 0];
      p.damage[d.fromId][d.slot] += d.n;
      p.life -= d.n;
    } else if (d.kind === 'winner') {
      winnerIds = d.winnerIds;
    } else {
      p.out = d.kind === 'out';
      outOrder = outOrder.filter((id) => id !== p.id);
      if (p.out) outOrder.push(p.id);
    }
  }
  return { players, alive: players.filter((p) => !p.out).map((p) => p.id), outOrder, winnerIds: game.finishedAt ? winnerIds : [] };
}

/** Pourquoi ce joueur devrait être éliminé, ou null. L'app le signale, les joueurs décident. */
export function outReason(player, name) {
  if (player.life <= 0) return lifeText(player.life, signed);
  if (player.poison >= LETHAL_POISON) return `${player.poison} poisons`;
  for (const [fromId, hits] of Object.entries(player.damage)) {
    const most = Math.max(...hits);
    if (most >= LETHAL_DAMAGE) return `${most} blessures du commandant ${ofName(name(fromId))}`;
  }
  return null;
}

/** Classement : gagnants, joueurs présents par points de vie, puis du dernier au premier éliminé. */
export function compute(game) {
  const { players, outOrder, winnerIds } = gameState(game);
  const totals = Object.fromEntries(players.map((p) => [p.id, p.life]));
  const present = players.filter((p) => !p.out && !winnerIds.includes(p.id)).sort((a, b) => b.life - a.life);
  // Clé de rang : deux joueurs qui se suivent avec la même clé partagent leur rang.
  const ordered = [
    ...winnerIds.map((id) => [id, 'gagnant']),
    ...present.map((p) => [p.id, `vie ${p.life}`]),
    ...outOrder.filter((id) => !winnerIds.includes(id)).reverse().map((id) => [id, id]),
  ];
  const ranking = ordered.map(([id, key]) => ({ id, total: totals[id], rank: 1 + ordered.findIndex(([, k]) => k === key) }));
  return { deals: game.deals.map((deal) => ({ deal, result: {} })), totals, cumulative: [totals], ranking };
}

// Textes

export const liveText = (game, name) => gameState(game).players
  .map((p) => `${name(p.id)} ${p.out ? 'hors jeu' : signed(p.life).replace('+', '')}`).join(' · ');

/** Une action, en une ligne : pour le journal et l'annulation. */
export function describeAction(deal, name) {
  const s = Math.abs(deal.n) > 1 ? 's' : '';
  const n = signed(deal.n ?? 0);
  if (deal.kind === 'winner') return deal.winnerIds.length > 1 ? 'Match nul' : `Victoire ${ofName(name(deal.winnerIds[0]))}`;
  const who = name(deal.playerId);
  switch (deal.kind) {
    case 'life': return `${who} : ${lifeText(deal.n, signed)}`;
    case 'poison': return `${who} : ${n} poison${s}`;
    case 'damage': return `${who} : ${n} blessure${s} du ${deal.slot ? '2e ' : ''}commandant ${ofName(name(deal.fromId))}`;
    case 'cast': return `${who} : ${n} lancer${s} du ${deal.slot ? '2e ' : ''}commandant`;
    case 'out': return `${who} : hors jeu`;
    default: return `${who} : de retour en jeu`;
  }
}
