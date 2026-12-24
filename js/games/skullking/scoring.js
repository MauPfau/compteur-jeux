// Calcul des points du Skull King (barème classique du livret de Grandpa Beck's Games).
import { nameList } from '../../results.js';
import { fmt, plural } from '../../ui.js';

/** Nombre de manches d'une partie, hors départage. */
export const ROUNDS = 10;

/** Bonus d'un joueur sur une manche. `rascal` est sa mise (0, 10 ou 20). */
export const NO_BONUS = { fourteens: 0, black14: false, mermaids: 0, pirates: 0, king: false, rascal: 0 };

const RASCAL_BETS = [0, 10, 20];

/** Cartes à capturer dans une manche : valeur de chacune, nombre dans le jeu, nom pour les messages. */
export const CAPTURES = {
  fourteens: { points: 10, max: 3, label: '14 de couleur' },
  black14: { points: 20, max: 1, label: '14 noir' },
  mermaids: { points: 20, max: 2, label: 'Sirènes prises par un Pirate' },
  pirates: { points: 30, max: 6, label: 'Pirates pris par le Skull King' },
  king: { points: 40, max: 1, label: 'Skull King pris par une Sirène' },
};

const LOOT_POINTS = 20;
export const LOOT_CARDS = 2;

/** Cartes distribuées à la manche n° `round` : à 8 joueurs, le paquet s'arrête à 8 cartes. */
export const cardsFor = (round, nPlayers) => Math.min(round, maxCards(nPlayers));
const maxCards = (nPlayers) => (nPlayers === 8 ? 8 : ROUNDS);

const list = (x) => (Array.isArray(x) ? x : []);

/** Ne garde que les champs connus d'une manche. */
export function cleanDeal(input) {
  return {
    cards: input.cards,
    entries: list(input.entries).map((e) => ({
      playerId: e?.playerId,
      bid: e?.bid ?? null,
      tricks: e?.tricks ?? null,
      bonus: Object.fromEntries(Object.keys(NO_BONUS).map((k) => [k, e?.bonus?.[k] ?? NO_BONUS[k]])),
    })),
    alliances: list(input.alliances).map((pair) => list(pair).slice()),
  };
}

/** Remplace les identifiants des joueurs (import dans un téléphone qui les connaît déjà). */
export function mapDeal(deal, mapId) {
  const { entries, alliances } = cleanDeal(deal);
  return {
    ...deal,
    entries: entries.map((e) => ({ ...e, playerId: mapId(e.playerId) })),
    alliances: alliances.map((pair) => pair.map(mapId)),
  };
}

/** Seuls les paris sont saisis : la manche attend ses résultats. */
export const isPending = (deal) => deal.entries.every((e) => e.tricks === null);

const isCount = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const captured = (bonus) => Object.keys(CAPTURES).some((k) => Number(bonus[k]) > 0);
const totalTricks = (deal) => deal.entries.reduce((sum, e) => sum + e.tricks, 0);

/** Problèmes d'une manche (liste vide si tout va bien). */
export function validateDeal(deal, playerIds) {
  const { cards, entries, alliances } = deal;
  const max = maxCards(playerIds.length);
  if (!isCount(cards, max) || cards < 1) return [`Le nombre de cartes va de 1 à ${max}.`];
  const complete = entries.length === playerIds.length && playerIds.every((id) => entries.some((e) => e.playerId === id));
  if (!complete || entries.some((e) => e.bid === null)) return ['Indique le pari de chaque joueur.'];
  if (entries.some((e) => !isCount(e.bid, cards))) return [`Un pari va de 0 à ${cards}.`];
  if (isPending(deal)) {
    const early = alliances.length || entries.some((e) => captured(e.bonus) || e.bonus.rascal);
    return early ? ['Les bonus se saisissent avec les plis.'] : [];
  }
  if (entries.some((e) => e.tricks === null)) return ['Indique les plis de chaque joueur.'];
  if (entries.some((e) => !isCount(e.tricks, cards))) return [`Un joueur fait de 0 à ${plural(cards, 'pli')}.`];
  const tricks = totalTricks(deal);
  if (tricks > cards) return [`${plural(tricks, 'pli')} pour ${plural(cards, 'carte')} : il y en a trop.`];

  for (const [key, { max: most, label }] of Object.entries(CAPTURES)) {
    const counts = entries.map((e) => (typeof e.bonus[key] === typeof NO_BONUS[key] ? Number(e.bonus[key]) : NaN));
    if (counts.some((n) => !isCount(n, most)) || counts.reduce((a, b) => a + b, 0) > most) {
      return [`${label} : ${most} au plus dans une manche.`];
    }
  }
  if (entries.some((e) => !RASCAL_BETS.includes(e.bonus.rascal))) return ['La mise Rascal est de 0, 10 ou 20.'];
  if (entries.some((e) => e.tricks === 0 && captured(e.bonus))) return ['Un joueur sans pli ne peut pas avoir capturé de carte.'];
  if (alliances.length && playerIds.length === 2) return ['Les cartes Butin ne se jouent pas à 2 joueurs.'];
  if (alliances.length > LOOT_CARDS) return [`Il n'y a que ${LOOT_CARDS} cartes Butin.`];
  if (alliances.some((pair) => pair.length !== 2 || pair[0] === pair[1] || pair.some((id) => !playerIds.includes(id)))) {
    return ['Une alliance de Butin unit deux joueurs différents.'];
  }
  return [];
}

/** Nouvelle manche saisie dans une page périmée : son nombre de cartes ne correspond plus à son numéro. */
export function validateNew(deal, game) {
  const round = game.deals.length + 1;
  const cards = cardsFor(round, game.playerIds.length);
  return deal.cards === cards ? null
    : `La manche ${round} se joue avec ${plural(cards, 'carte')} : la partie a changé dans une autre page. Reviens à la partie pour la saisir.`;
}

/** Moins de plis que de cartes : possible (Kraken, Baleine blanche), mais à vérifier. */
export function tricksWarning(deal) {
  if (deal.entries.length === 2 || isPending(deal)) return null; // à 2, le fantôme Barbe Grise fait aussi des plis
  const tricks = totalTricks(deal);
  return tricks < deal.cards
    ? `${plural(tricks, 'pli')} pour ${plural(deal.cards, 'carte')} : normal seulement si le Kraken ou la Baleine blanche a annulé un pli.`
    : null;
}

/** Points de chaque joueur. `bonus` : part des bonus (Rascal et Butin compris) dans le score. */
export function scoreDeal(deal, playerIds) {
  const errors = validateDeal(deal, playerIds);
  if (errors.length) throw new Error(errors.join(' '));
  if (isPending(deal)) throw new Error('La manche attend ses résultats.');
  const made = Object.fromEntries(deal.entries.map((e) => [e.playerId, e.bid === e.tricks]));
  const scores = {};
  const bonus = {};
  for (const { playerId: id, bid, tricks, bonus: extra } of deal.entries) {
    let base;
    if (bid === 0) base = (made[id] ? 10 : -10) * deal.cards;
    else base = made[id] ? 20 * tricks : -10 * Math.abs(bid - tricks);
    let more = made[id] ? extra.rascal : -extra.rascal;
    if (made[id]) {
      for (const [key, { points }] of Object.entries(CAPTURES)) more += points * Number(extra[key]);
      more += LOOT_POINTS * deal.alliances.filter((pair) => pair.includes(id) && pair.every((x) => made[x])).length;
    }
    bonus[id] = more;
    scores[id] = base + more;
  }
  return { scores, made, bonus };
}

/** Fin après la manche 10 ; une égalité en tête se départage avec des manches en plus. */
export function ending(game, totals, name) {
  const played = game.deals.length;
  if (played < ROUNDS) return null;
  const best = Math.max(...game.playerIds.map((id) => totals[id]));
  const leaders = game.playerIds.filter((id) => totals[id] === best);
  if (leaders.length === 1) {
    return { message: `Les ${played} manches sont jouées. ${name(leaders[0])} gagne avec ${fmt(best)} points.`, canAdd: false };
  }
  return {
    message: `Égalité entre ${nameList(leaders.map(name))} après ${played} manches. `
      + `Jouez une manche de plus avec ${cardsFor(played + 1, game.playerIds.length)} cartes pour les départager.`,
    canAdd: true,
  };
}

/**
 * Manche décrite par le formulaire. Tant qu'il manque des plis, seuls les paris comptent.
 * Les captures d'un pari raté sont retirées ; la mise Rascal reste, elle est perdue.
 * @param {{cards: number, bids: object, tricks: object, bonus: object, alliances: string[][]}} form valeurs par joueur
 */
export function dealFromForm(form, playerIds) {
  const played = playerIds.every((id) => form.tricks[id] != null);
  const bonusOf = (id) => {
    const extra = form.bonus[id] ?? NO_BONUS;
    if (!played) return { ...NO_BONUS };
    return form.tricks[id] === form.bids[id] && form.tricks[id] > 0
      ? { ...extra }
      : { ...NO_BONUS, rascal: extra.rascal };
  };
  return {
    cards: form.cards,
    entries: playerIds.map((id) => ({
      playerId: id, bid: form.bids[id] ?? null, tricks: played ? form.tricks[id] : null, bonus: bonusOf(id),
    })),
    alliances: played ? form.alliances.filter((pair) => pair.length === 2) : [],
  };
}
