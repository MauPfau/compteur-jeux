// Calcul des points de la Coinche (règlement de la Fédération Française de Belote, avec annonces).
import { fmt } from '../../ui.js';

export const CAPOT = 'capot';
/** Contrats possibles : 80 à 240 par 10, ou capot (qui vaut 250). */
export const CONTRACTS = [...Array.from({ length: 17 }, (_, i) => 80 + 10 * i), CAPOT];

export const LEVELS = [[1, 'Normal'], [2, 'Coinché'], [4, 'Surcoinché']];

/** Points d'une donne, dix de der compris. */
export const TOTAL = 162;

export const ANNOUNCES = [
  { points: 20, label: 'Tierce' },
  { points: 50, label: 'Cinquante' },
  { points: 100, label: 'Cent ou carré' },
  { points: 150, label: 'Carré de 9' },
  { points: 200, label: 'Carré de Valets' },
];
/** Quatre carrés chez les deux mêmes partenaires : Valets, 9 et deux à 100. */
export const MAX_ANNOUNCES = 550;

const BELOTE = 20;
const CAPOT_TRICKS = 252;
const CAPOT_CONTRACT = 250;
const SIDES = ['t1', 't2'];
const other = (side) => (side === 't1' ? 't2' : 't1');

/** Équipes : 1er et 3e joueurs contre 2e et 4e, dans l'ordre de la table. */
export const sides = ([a, b, c, d]) => [{ id: 't1', playerIds: [a, c] }, { id: 't2', playerIds: [b, d] }];

export const sideOf = (playerId, playerIds) => SIDES[playerIds.indexOf(playerId) % 2];

/**
 * Ne garde que les champs connus d'une donne.
 * `points` : points des preneurs ; null si un capot est demandé ou réalisé.
 * `announces` : l'équipe dont les annonces comptent, et leur total.
 */
export function cleanDeal(input) {
  const contract = input.contract ?? null;
  const capot = input.capot === true;
  return {
    takerId: input.takerId ?? null,
    contract,
    level: input.level ?? 1,
    points: capot || contract === CAPOT ? null : input.points ?? null,
    capot,
    belote: input.belote ?? null,
    announces: input.announces ? { side: input.announces.side, points: input.announces.points } : null,
  };
}

/** Remplace les identifiants des joueurs (import dans un téléphone qui les connaît déjà). */
export const mapDeal = (deal, mapId) => ({ ...deal, takerId: mapId(deal.takerId) });

const isAnnounceTotal = (n) => Number.isInteger(n) && n % 10 === 0 && n >= 20 && n !== 30 && n <= MAX_ANNOUNCES;

/** Problèmes d'une donne (liste vide si tout va bien). */
export function validateDeal(deal, playerIds) {
  const errors = [];
  if (!playerIds.includes(deal.takerId)) errors.push('Choisis le preneur.');
  if (!CONTRACTS.includes(deal.contract)) errors.push('Choisis le contrat.');
  if (!LEVELS.some(([n]) => n === deal.level)) errors.push('Choisis normal, coinché ou surcoinché.');
  if (!deal.capot && deal.contract !== CAPOT) {
    if (deal.points === null) errors.push('Indique les points.');
    else if (!Number.isInteger(deal.points) || deal.points < 0 || deal.points > TOTAL) errors.push(`Les points vont de 0 à ${TOTAL}.`);
  }
  if (deal.belote !== null && !SIDES.includes(deal.belote)) errors.push('Belote : équipe inconnue.');
  if (deal.announces) {
    if (!SIDES.includes(deal.announces.side)) errors.push('Équipe des annonces inconnue.');
    else if (!isAnnounceTotal(deal.announces.points)) errors.push('Indique les annonces de l\'équipe, ou choisis « Aucune ».');
  }
  return errors;
}

/** Arrondi à la dizaine la plus proche : 84 → 80, 85 → 90. */
const round10 = (n) => Math.round(n / 10) * 10;

/**
 * Points de chaque équipe.
 * @returns {{scores: {t1: number, t2: number}, made: boolean, takers: string, reached: number|null, against: number}}
 *   `reached` : total des preneurs comparé au contrat (null pour un capot demandé) ; `against` : total de la défense
 */
export function scoreDeal(deal, playerIds) {
  const errors = validateDeal(deal, playerIds);
  if (errors.length) throw new Error(errors.join(' '));
  const takers = sideOf(deal.takerId, playerIds);
  const defense = other(takers);
  const belote = (side) => (deal.belote === side ? BELOTE : 0);
  const announces = (side) => (deal.announces?.side === side ? deal.announces.points : 0);
  const all = deal.announces?.points ?? 0;

  const asked = deal.contract === CAPOT ? CAPOT_CONTRACT : deal.contract;
  const tricks = deal.capot ? CAPOT_TRICKS : deal.points ?? 0;
  const left = deal.capot ? 0 : TOTAL - tricks;
  const own = tricks + belote(takers) + announces(takers);
  const against = left + belote(defense) + announces(defense);
  const made = deal.capot || (deal.contract !== CAPOT && own >= asked && own > against);

  const scores = {};
  if (!made) {
    scores[takers] = belote(takers);
    scores[defense] = (160 + belote(defense) + all + asked) * deal.level;
  } else if (deal.level > 1) {
    scores[takers] = ((deal.capot ? 250 : 160) + belote(takers) + all + asked) * deal.level;
    scores[defense] = belote(defense);
  } else {
    // Capot : les annonces de la défense reviennent aux preneurs.
    scores[takers] = round10(tricks + belote(takers) + (deal.capot ? all : announces(takers)) + asked);
    scores[defense] = round10(left + belote(defense) + (deal.capot ? 0 : announces(defense)));
  }
  return { scores: { t1: scores.t1, t2: scores.t2 }, made, takers, reached: deal.contract === CAPOT ? null : own, against };
}

/** Score visé atteint : l'équipe la plus haute gagne ; à égalité, une donne de plus. */
export function ending(game, totals, name) {
  const target = game.options?.target;
  if (!target || Math.max(totals.t1, totals.t2) < target) return null;
  if (totals.t1 === totals.t2) {
    return { message: `Égalité à ${fmt(totals.t1)} points. Jouez une donne de plus pour vous départager.`, canAdd: true };
  }
  const best = totals.t1 > totals.t2 ? 't1' : 't2';
  return { message: `${name(best)} gagnent avec ${fmt(totals[best])} points, contre ${fmt(totals[other(best)])}.`, canAdd: true };
}
