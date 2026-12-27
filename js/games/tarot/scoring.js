// Moteur de calcul du Tarot, barème officiel FFT. Fonctions pures, sans accès au DOM.

export const CONTRACTS = {
  prise: { label: 'Prise', mult: 1 },
  garde: { label: 'Garde', mult: 2 },
  garde_sans: { label: 'Garde sans', mult: 4 },
  garde_contre: { label: 'Garde contre', mult: 6 },
};

// Points à atteindre par l'attaque selon le nombre de bouts (0 à 3).
export const THRESHOLDS = [56, 51, 41, 36];

export const POIGNEES = {
  simple: { label: 'Simple', value: 20 },
  double: { label: 'Double', value: 30 },
  triple: { label: 'Triple', value: 40 },
};

// Nombre d'atouts à montrer pour chaque poignée, selon le nombre de joueurs.
export const POIGNEE_CARDS = {
  3: { simple: 13, double: 15, triple: 18 },
  4: { simple: 10, double: 13, triple: 15 },
  5: { simple: 8, double: 10, triple: 13 },
};

export const TOTAL_POINTS = 91;
export const PETIT_AU_BOUT = 10;
export const BASE = 25;

const SIDES = ['attack', 'defense'];

/**
 * Vérifie une donne. Renvoie la liste des problèmes (vide si tout va bien).
 * @param {object} deal voir scoreDeal
 * @param {string[]} playerIds joueurs de la partie, dans l'ordre de la table
 */
export function validateDeal(deal, playerIds) {
  const errors = [];
  const n = playerIds.length;
  if (n < 3 || n > 5) errors.push('Une partie se joue à 3, 4 ou 5 joueurs.');
  if (!playerIds.includes(deal.takerId)) errors.push('Choisis le preneur.');
  if (!CONTRACTS[deal.contract]) errors.push('Choisis le contrat.');
  if (deal.dealerId != null && !playerIds.includes(deal.dealerId)) errors.push('Le donneur doit être un joueur de la partie.');
  if (n === 5 && deal.partnerId != null && !playerIds.includes(deal.partnerId)) {
    errors.push('Le partenaire doit être un joueur de la partie.');
  }
  if (n === 5 && deal.partnerId === undefined) errors.push('Choisis le partenaire (ou « seul »).');
  if (!Number.isInteger(deal.bouts) || deal.bouts < 0 || deal.bouts > 3) {
    errors.push('Le nombre de bouts va de 0 à 3.');
  }
  const p = deal.points;
  if (typeof p !== 'number' || Number.isNaN(p) || p < 0 || p > TOTAL_POINTS) {
    errors.push('Les points vont de 0 à 91.');
  } else if (!Number.isInteger(p * 2)) {
    errors.push('Les points se comptent au demi-point près.');
  }
  if (deal.pointsFor && !SIDES.includes(deal.pointsFor)) errors.push('Camp des points inconnu.');
  if (deal.petitAuBout != null && !SIDES.includes(deal.petitAuBout)) errors.push('Petit au bout : camp inconnu.');
  if (deal.petitAuBoutBy != null && !playerIds.includes(deal.petitAuBoutBy)) {
    errors.push('Petit au bout : joueur inconnu.');
  }
  for (const pg of deal.poignees || []) {
    const whoOk = pg.playerId != null ? playerIds.includes(pg.playerId) : SIDES.includes(pg.side);
    if (!whoOk || !POIGNEES[pg.size]) errors.push('Poignée mal renseignée.');
  }
  const ch = deal.chelem || {};
  if (ch.result != null && ch.result !== 'none' && !SIDES.includes(ch.result)) errors.push('Chelem : résultat inconnu.');
  if (!errors.length) {
    const pab = petitAuBoutSide(deal, playerIds);
    if (pab === 'attack' && deal.bouts === 0) {
      errors.push('Petit au bout mené par l\'attaque : elle a donc au moins 1 bout (le Petit).');
    }
    if (pab === 'defense' && deal.bouts === 3) {
      errors.push('Petit au bout mené par la défense : l\'attaque ne peut pas avoir les 3 bouts.');
    }
  }
  return errors;
}

/**
 * Avertissements (non bloquants) sur une saisie peu vraisemblable.
 * Un chelem laisse au plus 4 points à l'autre camp (l'Excuse). Exceptions : en Garde contre le chien
 * compte pour la défense ; dans les autres contrats l'écart (ou le chien en Garde sans) reste à
 * l'attaque, soit jusqu'à 6 cartes de plus (27 points au plus).
 */
export function dealWarnings(deal) {
  const warnings = [];
  const pts = attackPointsOf(deal);
  const ch = deal.chelem || {};
  if (ch.result === 'attack' && deal.contract !== 'garde_contre' && pts < TOTAL_POINTS - 4) {
    warnings.push(`Chelem de l'attaque avec seulement ${String(pts).replace('.', ',')} points : vérifie la saisie.`);
  }
  const attackFloor = deal.contract === 'garde_contre' ? 4 : 4 + 27;
  if (ch.result === 'defense' && pts > attackFloor) {
    warnings.push(`Chelem de la défense alors que l'attaque a ${String(pts).replace('.', ',')} points : vérifie la saisie.`);
  }
  return warnings;
}

/**
 * Camp qui a mené le petit au bout : 'attack', 'defense' ou null.
 * Accepte petitAuBoutBy (id du joueur) ou petitAuBout (camp).
 */
export function petitAuBoutSide(deal, playerIds) {
  if (deal.petitAuBoutBy != null) {
    return attackers(deal, playerIds).includes(deal.petitAuBoutBy) ? 'attack' : 'defense';
  }
  return deal.petitAuBout ?? null;
}

/** Points réalisés par l'attaque, quel que soit le camp saisi. */
export function attackPointsOf(deal) {
  return deal.pointsFor === 'defense' ? TOTAL_POINTS - deal.points : deal.points;
}

/**
 * Contrat rempli ou non, dès que les bouts et les points sont connus : { won, diff }, ou null si la saisie est incomplète.
 * Règlement FFT : le demi-point va au camp gagnant (40,5 pour 41 = chute de 1,
 * 41,5 pour 41 = gagné de 1) ; atteindre exactement le seuil suffit (« juste fait »).
 */
export function contractOutcome(deal) {
  const { bouts, points } = deal;
  if (THRESHOLDS[bouts] === undefined || !(points >= 0 && points <= TOTAL_POINTS) || !Number.isInteger(points * 2)) return null;
  const rawDiff = attackPointsOf(deal) - THRESHOLDS[bouts];
  return { won: rawDiff >= 0, diff: roundDiff(rawDiff) };
}

/**
 * Le camp de l'attaque : le preneur, plus son partenaire à 5 joueurs
 * (sauf s'il s'est appelé lui-même : partnerId null ou égal au preneur).
 */
export function attackers(deal, playerIds) {
  const team = [deal.takerId];
  if (playerIds.length === 5 && deal.partnerId != null && deal.partnerId !== deal.takerId) {
    team.push(deal.partnerId);
  }
  return team;
}

/**
 * Calcule une donne.
 * deal = {
 *   takerId, partnerId (à 5 : id du partenaire, ou null si le preneur joue seul),
 *   contract: 'prise'|'garde'|'garde_sans'|'garde_contre',
 *   bouts: 0..3, points: 0..91 (demi-points permis), pointsFor: 'attack'|'defense',
 *   petitAuBoutBy: id du joueur qui a mené le petit au dernier pli (ou petitAuBout: 'attack'|'defense'),
 *   poignees: [{ playerId (ou side: 'attack'|'defense'), size: 'simple'|'double'|'triple' }],
 *   chelem: { announced: boolean, result: 'none'|'attack'|'defense' },
 * }
 * Renvoie le détail et `scores` : points gagnés ou perdus par chaque joueur (somme nulle).
 */
export function scoreDeal(deal, playerIds) {
  const errors = validateDeal(deal, playerIds);
  if (errors.length) throw new Error(errors.join(' '));

  const n = playerIds.length;
  const mult = CONTRACTS[deal.contract].mult;
  const attackPoints = attackPointsOf(deal);
  const threshold = THRESHOLDS[deal.bouts];
  const { won, diff } = contractOutcome(deal);
  const sign = won ? 1 : -1;

  const contractPart = sign * (BASE + Math.abs(diff)) * mult;
  const pabSide = petitAuBoutSide(deal, playerIds);
  const petitAuBout =
    pabSide === 'attack' ? PETIT_AU_BOUT * mult :
    pabSide === 'defense' ? -PETIT_AU_BOUT * mult : 0;
  const poigneeTotal = (deal.poignees || []).reduce((s, pg) => s + POIGNEES[pg.size].value, 0);
  const poignees = sign * poigneeTotal;

  const ch = deal.chelem || {};
  let chelem = 0;
  if (ch.result === 'attack') chelem = ch.announced ? 400 : 200;
  else if (ch.announced) chelem = -200;
  if (ch.result === 'defense') chelem -= 200;

  // Valeur de la donne vue de l'attaque, pour un défenseur.
  const perDefender = contractPart + petitAuBout + poignees + chelem;

  const team = attackers(deal, playerIds);
  const scores = {};
  for (const id of playerIds) scores[id] = -perDefender;
  if (team.length === 2) {
    scores[deal.takerId] = 2 * perDefender;
    scores[team[1]] = perDefender;
  } else {
    scores[deal.takerId] = (n - 1) * perDefender;
  }
  // Évite les « -0 » dans l'affichage.
  for (const id of playerIds) scores[id] = scores[id] + 0;

  return {
    won, attackPoints, threshold, diff, mult,
    contractPart, petitAuBout, poignees, chelem, perDefender,
    attackers: team, scores,
  };
}

/** Arrondi de l'écart : le demi-point va au camp gagnant, donc l'écart s'arrondit vers le haut en valeur absolue. */
export function roundDiff(rawDiff) {
  return Math.sign(rawDiff) * Math.round(Math.abs(rawDiff));
}

/** Additionne les scores d'une liste de donnes déjà calculées. */
export function totals(playerIds, dealScores) {
  const t = Object.fromEntries(playerIds.map((id) => [id, 0]));
  for (const s of dealScores) for (const id of playerIds) t[id] += s[id] || 0;
  return t;
}
