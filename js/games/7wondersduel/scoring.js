// Résultat d'une partie de 7 Wonders Duel (jeu de base, Panthéon et Agora).
// Une partie a une seule « feuille », commune aux deux joueurs : comment elle s'est terminée,
// puis le vainqueur (suprématie) ou ce que chacun a compté (aux points).

/** Réglages au départ : le jeu de base. */
export const DEFAULTS = { pantheon: false, agora: false };

export const EXPANSIONS = { pantheon: 'Panthéon', agora: 'Agora' };

/** Fins de partie possibles. */
export const ENDS = {
  points: 'Aux points',
  military: 'Suprématie militaire',
  science: 'Suprématie scientifique',
  politics: 'Suprématie politique',
};

export const MAX_POINTS = 199;
export const MILITARY_POINTS = [2, 5, 10];

const COINS_PER_POINT = 3;
const TEMPLE_POINTS = [0, 5, 12, 21];
export const MAX_TEMPLES = TEMPLE_POINTS.length - 1;

/** Message si les réglages d'une partie ne conviennent pas, sinon null. */
export const validateOptions = (options) => (
  Object.keys(EXPANSIONS).some((key) => typeof options[key] !== 'boolean') ? 'Réglage inconnu.' : null);

/** « Panthéon · Agora ». */
export const describeOptions = (options) => (
  Object.keys(EXPANSIONS).filter((key) => options[key]).map((key) => EXPANSIONS[key]).join(' · ') || 'Jeu de base');

/** Fins possibles avec ces extensions : la suprématie politique demande Agora. */
export const endsFor = ({ agora }) => Object.keys(ENDS).filter((end) => end !== 'politics' || agora);

/** Lignes utiles. Les Grands Temples de Panthéon remplacent les guildes. */
export const rows = ({ pantheon, agora }) => [
  { key: 'blue', label: 'Bleu' },
  { key: 'green', label: 'Vert' },
  { key: 'yellow', label: 'Jaune' },
  pantheon ? { key: 'temples', label: 'Grands Temples' } : { key: 'guilds', label: 'Guildes' },
  { key: 'wonders', label: 'Merveilles' },
  { key: 'progress', label: 'Progrès' },
  { key: 'coins', label: 'Pièces' },
  { key: 'military', label: 'Militaire' },
  pantheon && { key: 'divinities', label: 'Divinités' },
  agora && { key: 'senate', label: 'Sénat' },
].filter(Boolean);

/** Nombres saisis pour chaque joueur : toutes les lignes, sauf le militaire qui n'appartient qu'à l'un des deux. */
const NUMBERS = Object.fromEntries([...rows({ pantheon: true, agora: true }), ...rows(DEFAULTS)]
  .filter(({ key }) => key !== 'military').map(({ key, label }) => [key, label]));

const cleanSheet = (input) => ({
  playerId: input?.playerId,
  ...Object.fromEntries(Object.keys(NUMBERS).map((key) => [key, input?.[key] ?? 0])),
});

/** Ne garde que les champs utiles : une suprématie n'a pas de points, une fin aux points n'a pas de vainqueur désigné. */
export const cleanDeal = ({ end, winnerId, sheets, military }) => (end === 'points'
  ? {
    end,
    winnerId: null,
    sheets: Array.isArray(sheets) ? sheets.map(cleanSheet) : [],
    military: { playerId: military?.playerId ?? null, points: military?.points ?? 0 },
  }
  : { end, winnerId: winnerId ?? null, sheets: null, military: null });

/** Feuille vierge, aux points. */
export const emptyDeal = (playerIds) => cleanDeal({ end: 'points', sheets: playerIds.map((playerId) => ({ playerId })) });

/** Remplace les identifiants des joueurs (import dans un téléphone qui les connaît déjà). */
export const mapDeal = (deal, mapId) => ({
  ...deal,
  winnerId: mapId(deal.winnerId),
  sheets: Array.isArray(deal.sheets) ? deal.sheets.map((s) => ({ ...s, playerId: mapId(s?.playerId) })) : null,
  military: deal.military ? { ...deal.military, playerId: mapId(deal.military.playerId) } : null,
});

/** Problèmes d'une feuille (liste vide si tout va bien). */
export function validateDeal({ end, winnerId, sheets, military }, playerIds, options) {
  if (!endsFor(options).includes(end)) return ['Fin de partie inconnue.'];
  if (end !== 'points') return playerIds.includes(winnerId) ? [] : ['Indique qui a gagné.'];
  if (sheets.length !== playerIds.length || sheets.some((s, i) => s.playerId !== playerIds[i])) return ['Joueur inconnu.'];

  const errors = [];
  for (const [key, label] of Object.entries(NUMBERS)) {
    const max = key === 'temples' ? MAX_TEMPLES : MAX_POINTS;
    if (!sheets.every((s) => Number.isInteger(s[key]) && s[key] >= 0 && s[key] <= max)) errors.push(`${label} : de 0 à ${max}.`);
  }
  if (sheets.reduce((n, s) => n + s.temples, 0) > MAX_TEMPLES) errors.push(`${MAX_TEMPLES} Grands Temples au plus à vous deux.`);
  const nobody = military.playerId === null && military.points === 0;
  if (!nobody && !(playerIds.includes(military.playerId) && MILITARY_POINTS.includes(military.points))) {
    errors.push('Militaire : 2, 5 ou 10 points pour celui qui avance.');
  }
  const blank = nobody && sheets.every((s) => Object.keys(NUMBERS).every((key) => s[key] === 0));
  if (blank) errors.push('Saisis les points de chacun.');
  return errors;
}

/** Une partie n'a qu'un résultat, même si une page est restée ouverte. */
export const validateNew = (deal, game) => (game.deals.length ? 'Le résultat est déjà enregistré.' : null);

/** Points de chaque ligne utile d'un joueur, et leur total. Un champ illisible (NaN) rend le total illisible. */
export function sheetPoints(sheet, military, options) {
  const values = {
    ...sheet,
    temples: TEMPLE_POINTS[sheet.temples] ?? NaN,
    coins: Math.floor(sheet.coins / COINS_PER_POINT),
    military: military.playerId === sheet.playerId ? military.points : 0,
  };
  const parts = Object.fromEntries(rows(options).map(({ key }) => [key, values[key]]));
  return { parts, total: Object.values(parts).reduce((a, b) => a + b, 0) };
}

/**
 * Résultat d'une partie (forme de computeGame, js/results.js). `parts` : points par ligne de chaque joueur,
 * absent pour une suprématie. À égalité, le plus de points bleus l'emporte, sinon la victoire est partagée.
 */
export function compute({ playerIds, options, deals }) {
  const [deal] = deals;
  const totals = Object.fromEntries(playerIds.map((id) => [id, 0]));
  const keys = Object.fromEntries(playerIds.map((id) => [id, [0, 0]])); // ce qui classe : d'abord, puis à égalité
  const result = {};
  if (deal?.end === 'points') {
    result.parts = {};
    for (const sheet of deal.sheets) {
      const { parts, total } = sheetPoints(sheet, deal.military, options);
      result.parts[sheet.playerId] = parts;
      totals[sheet.playerId] = total;
      keys[sheet.playerId] = [total, sheet.blue];
    }
  } else if (deal) {
    keys[deal.winnerId] = [1, 0];
  }
  const compare = (a, b) => keys[b][0] - keys[a][0] || keys[b][1] - keys[a][1];
  const sorted = [...playerIds].sort(compare);
  return {
    deals: deal ? [{ deal, result }] : [],
    totals,
    cumulative: [totals],
    ranking: sorted.map((id) => ({ id, total: totals[id], rank: 1 + sorted.filter((o) => compare(o, id) < 0).length })),
  };
}
