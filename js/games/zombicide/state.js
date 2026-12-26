// Zombicide : réglages, entrées et état d'une campagne. Chaque bilan de mission, correction ou arrivée est une
// « donne » ; les fiches des survivants sont toujours recalculées depuis ces entrées, sans affichage ici.
import { plural } from '../../ui.js';
import { nameList } from '../../results.js';
import { BOXES, CAMPAIGNS, MILESTONES, MISSIONS, SURVIVORS } from './data.js';

export const CAMPAIGN_DEFAULTS = {
  hendrix: { boxes: ['hendrix', 'seven'], keepGear: true },
  base: { boxes: ['base'], keepGear: false }, // le jeu de base ne garde rien d'une mission à l'autre
};
export const DEFAULTS = { campaign: 'hendrix', ...CAMPAIGN_DEFAULTS.hendrix, team: [], typedSurvivor: '' };
export const MAX_TEAM = 6;
export const MAX_TEXT = 40;
const MAX_EXTRA = 20;
const MAX_XP = 99;
const MAX_BONUS = 20;

/**
 * @typedef {{id: string, survivor: string, playerId: string|null}} Member un survivant de la campagne ; son `id` est propre à la campagne
 * @typedef {{memberId: string, state: null|'up'|'ko'|'dead'|'absent', orange: boolean, red: boolean, extra: number,
 *   rewards: ({kind: 'skill', name: string}|{kind: 'bonus'})[], gear: {name: string, kept: boolean|null}[]|null,
 *   feats: string[], replacement: Member|null}} Report
 *   `state` et `kept` nuls : pas encore répondu ; `gear` nul : matériel non suivi
 */
export const STATES = { up: 'Debout', ko: 'K.-O.', dead: 'Mort', absent: 'N\'a pas joué' };

const isRecord = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const list = (x) => (Array.isArray(x) ? x : []);
const trim = (x) => (typeof x === 'string' ? x.trim() : x);
const texts = (x) => list(x).map(trim).filter((t) => t !== '');
const fold = (text) => text.trim().toLocaleLowerCase('fr');
const isText = (x) => typeof x === 'string' && x.trim() !== '' && x.length <= MAX_TEXT;
const isCount = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const isBool = (x) => typeof x === 'boolean';
const unique = (values) => new Set(values).size === values.length;

// Survivants

const isMember = (m) => isRecord(m) && /^m\d{1,4}$/.test(m.id) && isText(m.survivor) && (m.playerId === null || typeof m.playerId === 'string');
const cleanMember = (m) => ({ id: m?.id, survivor: trim(m?.survivor), playerId: m?.playerId ?? null });
const mapMember = (m, mapId) => (isRecord(m) ? { ...m, playerId: m.playerId == null ? null : mapId(m.playerId) } : m);

/** Identifiant du prochain survivant : m1, m2… */
export function nextMemberId(members) {
  const ids = new Set(members.map((m) => m.id));
  let n = members.length + 1;
  while (ids.has(`m${n}`)) n++;
  return `m${n}`;
}

/** L'équipe avec un survivant de plus, tenu par le joueur qui en a le moins. */
export function withSurvivor(team, survivor, playerIds) {
  const count = (id) => team.filter((m) => m.playerId === id).length;
  const playerId = [...playerIds].sort((a, b) => count(a) - count(b))[0] ?? null;
  return [...team, { id: nextMemberId(team), survivor, playerId }];
}

// Réglages

/** `typedSurvivor` : nom tapé sans toucher « Ajouter » ; il rejoint l'équipe et n'est pas enregistré tel quel. */
export function cleanOptions({ campaign, boxes, keepGear, team: members, typedSurvivor }, playerIds, mapId = (id) => id) {
  const team = list(members).map((m) => cleanMember(mapMember(m, mapId)))
    .map((m) => ({ ...m, playerId: playerIds.includes(m.playerId) ? m.playerId : null }));
  const typed = typeof typedSurvivor === 'string' ? typedSurvivor.trim() : '';
  return {
    campaign,
    boxes: Object.keys(BOXES).filter((box) => list(boxes).includes(box)),
    keepGear,
    team: typed ? withSurvivor(team, typed, playerIds) : team,
  };
}

export function validateOptions({ campaign, boxes, keepGear, team }) {
  if (!Object.hasOwn(CAMPAIGNS, campaign)) return 'Choisis une campagne.';
  if (!Array.isArray(boxes) || !isBool(keepGear) || !Array.isArray(team) || !team.every(isMember)) return 'Réglages mal formés.';
  if (!team.length || team.length > MAX_TEAM) return `Choisis 1 à ${MAX_TEAM} survivants.`;
  if (!unique(team.map((m) => m.id)) || !unique(team.map((m) => fold(m.survivor)))) return 'Un survivant est choisi deux fois.';
  return null;
}

/** L'équipe de départ et la campagne sont figées dès la première entrée : tout le reste en découle. */
export function validateChange(next, game) {
  if (!game.deals.length) return null;
  const frozen = ({ campaign, team }) => JSON.stringify([campaign, team.map((m) => [m.id, m.survivor])]);
  return frozen(next) === frozen(game.options) ? null : 'La campagne et l\'équipe de départ ne changent plus après le premier bilan.';
}

export const describeOptions = ({ campaign }) => CAMPAIGNS[campaign];

// Entrées

function cleanReport(r) {
  const report = {
    memberId: r?.memberId, state: r?.state ?? null, orange: r?.orange, red: r?.red, extra: r?.extra,
    rewards: list(r?.rewards).map((x) => (x?.kind === 'skill' ? { kind: 'skill', name: trim(x.name) } : { kind: x?.kind })).filter((x) => x.name !== ''),
    gear: r?.gear === null ? null : list(r?.gear).map((x) => ({ name: trim(x?.name), kept: x?.kept ?? null })).filter((x) => x.name !== ''),
    feats: texts(r?.feats),
    replacement: r?.state === 'dead' && r.replacement ? cleanMember(r.replacement) : null,
  };
  if (report.state === 'absent') return { ...report, orange: false, red: false, extra: 0, rewards: [], gear: [], feats: [] };
  if (report.state === 'ko' || report.state === 'dead') report.gear = [];
  return report;
}

const FIXABLE = ['xp', 'skills', 'bonus', 'gear', 'feats', 'alive'];

export function cleanDeal(input) {
  const { kind } = input;
  if (kind === 'mission') {
    const { mission, won, penny, done } = input;
    return { kind, mission, won, penny: penny ?? null, done, reports: list(input.reports).map(cleanReport) };
  }
  if (kind === 'fix') {
    const changes = FIXABLE.filter((key) => input[key] !== undefined)
      .map((key) => [key, ['skills', 'gear', 'feats'].includes(key) ? texts(input[key]) : input[key]]);
    return { kind, memberId: input.memberId, ...Object.fromEntries(changes) };
  }
  if (kind === 'join') return { kind, member: cleanMember(input.member), replaces: input.replaces ?? null };
  return { kind, won: input.won };
}

/** Remplace les joueurs (import). */
export function mapDeal(deal, mapId) {
  if (deal.kind === 'join') return { ...deal, member: mapMember(deal.member, mapId) };
  if (deal.kind !== 'mission') return deal;
  return { ...deal, reports: list(deal.reports).map((r) => (r?.replacement ? { ...r, replacement: mapMember(r.replacement, mapId) } : r)) };
}

/** Le bilan est commencé, mais pas encore validé. */
export const isPending = (deal) => deal.kind === 'mission' && !deal.done;

function reportErrors(r, done, knownPlayer) {
  const errors = [];
  if (typeof r.memberId !== 'string' || !(r.state === null || Object.hasOwn(STATES, r.state))) errors.push('Survivant mal formé.');
  if (!isBool(r.orange) || !isBool(r.red) || (r.red && !r.orange)) errors.push('Le niveau Rouge passe par Orange.');
  if (!isCount(r.extra, MAX_EXTRA)) errors.push(`L'expérience en plus va de 0 à ${MAX_EXTRA}.`);
  if (!r.rewards.every((x) => x.kind === 'bonus' || (x.kind === 'skill' && isText(x.name)))) errors.push('Récompense inconnue.');
  if (r.gear && !r.gear.every((x) => isText(x.name) && (x.kept === null || isBool(x.kept)))) errors.push('Matériel mal formé.');
  if (!r.feats.every(isText)) errors.push(`Un haut fait a ${MAX_TEXT} caractères au plus.`);
  if (r.replacement && !(isMember(r.replacement) && knownPlayer(r.replacement.playerId))) errors.push('Remplaçant mal formé.');
  if (done && r.state === null) errors.push('Il manque l\'état d\'un survivant.');
  if (done && r.gear?.some((x) => x.kept === null)) errors.push('Il reste du matériel à valider.');
  return errors;
}

export function validateDeal(deal, playerIds, options = DEFAULTS) {
  const knownPlayer = (id) => id === null || playerIds.includes(id);
  if (deal.kind === 'mission') {
    const errors = [];
    if (!MISSIONS[options.campaign].some((m) => m.id === deal.mission)) errors.push('Cette mission n\'est pas dans la campagne.');
    if (!isBool(deal.won) || !isBool(deal.done)) errors.push('Bilan mal formé.');
    if (options.campaign === 'hendrix' ? !isBool(deal.penny) : deal.penny !== null) errors.push('Indique si Penny est en vie.');
    if (!deal.reports.length || !unique(deal.reports.map((r) => r.memberId))) errors.push('Chaque survivant a un seul bilan.');
    const newcomers = deal.reports.map((r) => r.replacement).filter(Boolean);
    if (!unique(newcomers.map((m) => m.id))) errors.push('Un remplaçant est choisi deux fois.');
    return [...errors, ...new Set(deal.reports.flatMap((r) => reportErrors(r, deal.done, knownPlayer)))];
  }
  if (deal.kind === 'fix') {
    const ok = typeof deal.memberId === 'string' && Object.keys(deal).length > 2
      && (deal.xp === undefined || isCount(deal.xp, MAX_XP)) && (deal.bonus === undefined || isCount(deal.bonus, MAX_BONUS))
      && [deal.skills, deal.gear, deal.feats].every((x) => x === undefined || x.every(isText))
      && (deal.alive === undefined || isBool(deal.alive));
    return ok ? [] : ['Correction mal formée.'];
  }
  if (deal.kind === 'join') return isMember(deal.member) && knownPlayer(deal.member.playerId) ? [] : ['Survivant mal formé.'];
  if (deal.kind === 'end') return isBool(deal.won) ? [] : ['Indique si la campagne est gagnée.'];
  return ['Entrée inconnue.'];
}

/** Survivants morts dont personne n'a encore pris la suite. */
export function replaceable(game) {
  const followed = new Set(game.deals.flatMap((d) => {
    if (d.kind === 'join') return [d.replaces];
    return d.kind === 'mission' && d.done ? d.reports.filter((r) => r.replacement).map((r) => r.memberId) : [];
  }));
  return campaignState(game).members.filter((m) => !m.alive && !followed.has(m.id));
}

/** Problème propre à une entrée ajoutée maintenant : une autre page a pu changer la campagne entre-temps. */
export function validateNew(deal, game) {
  const { members } = campaignState(game);
  const alive = members.filter((m) => m.alive);
  const newProblem = (newcomers) => {
    const names = [...members, ...newcomers].map((m) => fold(m.survivor));
    if (!unique(names)) return 'Ce survivant fait déjà partie de la campagne.';
    return unique([...members, ...newcomers].map((m) => m.id)) ? null : 'Ce survivant vient d\'être ajouté.';
  };
  if (deal.kind === 'mission') {
    const ids = deal.reports.map((r) => r.memberId);
    if (ids.length !== alive.length || !alive.every((m) => ids.includes(m.id))) return 'L\'équipe a changé : recommence ce bilan.';
    // Rapport pas encore rempli : son matériel est encore celui de la fiche, sauf si elle a été corrigée ailleurs.
    const stale = deal.reports.some((r) => r.state === null && r.gear
      && JSON.stringify(r.gear.map((x) => x.name)) !== JSON.stringify(alive.find((m) => m.id === r.memberId).gear));
    if (stale) return 'Une fiche a changé dans une autre page : reviens à la campagne et recommence ce bilan.';
    return newProblem(deal.reports.map((r) => r.replacement).filter(Boolean));
  }
  if (deal.kind === 'fix') {
    const member = members.find((m) => m.id === deal.memberId);
    if (!member) return 'Survivant introuvable.';
    return deal.alive && !member.alive && alive.length >= MAX_TEAM ? `L'équipe compte déjà ${MAX_TEAM} survivants.` : null;
  }
  if (deal.kind === 'join') {
    if (alive.length >= MAX_TEAM) return `L'équipe compte déjà ${MAX_TEAM} survivants.`;
    if (deal.replaces !== null && !replaceable(game).some((m) => m.id === deal.replaces)) return 'Ce survivant n\'est pas à remplacer.';
    return newProblem([deal.member]);
  }
  return null;
}

// État

/**
 * @typedef {Member & {alive: boolean, diedIn: string|null, xp: number, skills: string[], bonus: number, gear: string[], feats: string[], played: number}} MemberState
 * @returns {{members: MemberState[], missions: {id: string, deal: object}[], penny: boolean|null, result: 'won'|'lost'|null}}
 *   `missions` : les bilans validés, dans l'ordre ; `penny` : null sans Penny ; `result` : null tant que la campagne n'est pas terminée
 */
export function campaignState(game) {
  const members = [];
  const find = (id) => members.find((m) => m.id === id);
  const enter = ({ id, survivor, playerId }, before) => members.push({
    id, survivor, playerId, alive: true, diedIn: null, xp: 0, skills: [], bonus: 0, gear: [], feats: [...(before?.feats ?? [])], played: 0,
  });
  for (const m of game.options.team) enter(m);
  const missions = [];
  let penny = game.options.campaign === 'hendrix' ? true : null;
  let result = null;

  function applyReport(r, mission) {
    const m = find(r.memberId);
    if (!m || r.state === 'absent') return;
    m.played++;
    m.xp += Number(r.orange) + Number(r.red) + r.extra;
    for (const reward of r.rewards) {
      if (reward.kind === 'bonus') m.bonus++;
      else if (!m.skills.includes(reward.name)) m.skills.push(reward.name);
    }
    m.feats.push(...r.feats);
    m.gear = r.state === 'up' ? (r.gear ?? []).filter((x) => x.kept).map((x) => x.name) : [];
    if (r.state !== 'dead') return;
    m.alive = false;
    m.diedIn = mission;
    if (r.replacement) enter(r.replacement, m);
  }

  for (const d of game.deals) {
    if (d.kind === 'mission') {
      if (!d.done) continue;
      missions.push({ id: d.mission, deal: d });
      penny = d.penny;
      for (const r of d.reports) applyReport(r, d.mission);
    } else if (d.kind === 'fix') {
      const m = find(d.memberId);
      if (!m) continue;
      for (const key of FIXABLE) if (d[key] !== undefined) m[key] = Array.isArray(d[key]) ? [...d[key]] : d[key];
      if (d.alive) m.diedIn = null;
    } else if (d.kind === 'join') {
      enter(d.member, find(d.replaces));
    } else if (d.kind === 'end') {
      result = d.won ? 'won' : 'lost';
    }
  }
  return { members, missions, penny, result: game.finishedAt ? result : null };
}

/** Récompenses gagnées et pas encore choisies. */
export const rewardsDue = ({ xp, skills, bonus }) => Math.max(0, MILESTONES.filter((n) => n <= xp).length - skills.length - bonus);

/** Missions réussies au moins une fois. */
export const wonMissions = (game) => new Set(campaignState(game).missions.filter(({ deal }) => deal.won).map(({ id }) => id));

/** Première mission jamais réussie, ou null. */
export function nextMission(game) {
  const won = wonMissions(game);
  return MISSIONS[game.options.campaign].find((m) => !won.has(m.id))?.id ?? null;
}

/** La campagne semble finie : l'app le dit, les joueurs décident. */
export function suggestEnd(game) {
  const { members, missions, penny } = campaignState(game);
  const last = missions.at(-1)?.deal;
  if (penny === false) return { won: false, reason: 'Penny est morte.' };
  if (!members.some((m) => m.alive)) return { won: false, reason: 'Toute l\'équipe est morte.' };
  if (last && last.reports.every((r) => r.state === 'ko' || r.state === 'dead')) return { won: false, reason: 'Plus personne debout.' };
  if (game.options.campaign === 'hendrix' && wonMissions(game).has(MISSIONS.hendrix.at(-1).id)) return { won: true, reason: 'Dernière mission réussie.' };
  return null;
}

/** Survivants des boîtes choisies qui n'ont jamais fait partie de la campagne. `extra` : autres noms déjà pris. */
export function freeSurvivors(game, extra = []) {
  const taken = new Set([...campaignState(game).members.map((m) => m.survivor), ...extra].map(fold));
  return Object.fromEntries(game.options.boxes.map((box) => [box, SURVIVORS[box].filter((name) => !taken.has(fold(name)))]));
}

/** Pas de points ni de classement : les écrans communs passent par `homeText` et `liveText`. */
export function compute(game) {
  const totals = Object.fromEntries(game.playerIds.map((id) => [id, 0]));
  return { deals: game.deals.map((deal) => ({ deal, result: isPending(deal) ? null : {} })), totals, cumulative: [totals], ranking: [] };
}

export const countMissions = (game) => campaignState(game).missions.length;

// Textes

/** « M2 Digital Clues » */
export function missionName(id, { campaign }) {
  const mission = MISSIONS[campaign].find((m) => m.id === id);
  return mission ? `${mission.code} ${mission.name}` : '?';
}

export function homeText(game, name) {
  const { result } = campaignState(game);
  const finished = { won: 'Gagnée', lost: 'Perdue' }[result] ?? 'Terminée';
  return {
    title: CAMPAIGNS[game.options.campaign],
    detail: `${nameList(game.playerIds.map(name))} · ${plural(countMissions(game), 'mission')}`,
    status: game.finishedAt ? finished : 'Non terminée',
  };
}

export function liveText(game) {
  const next = nextMission(game);
  return `${CAMPAIGNS[game.options.campaign]} · ${next ? `prochaine : ${missionName(next, game.options)}` : 'missions terminées'}`;
}

/** Une entrée, en une ligne : pour l'historique et l'annulation. */
export function describeEntry(deal, game) {
  if (deal.kind === 'mission') {
    const outcome = deal.won ? 'réussie' : 'ratée';
    return `${missionName(deal.mission, game.options)} : ${deal.done ? outcome : 'bilan en cours'}`;
  }
  if (deal.kind === 'fix') return `${campaignState(game).members.find((m) => m.id === deal.memberId)?.survivor ?? '?'} : fiche corrigée`;
  if (deal.kind === 'join') return `${deal.member.survivor} rejoint l'équipe`;
  return deal.won ? 'Campagne gagnée' : 'Campagne perdue';
}

/** Correction d'une fiche : seulement les valeurs changées, ou null si rien n'a changé. */
export function fixFor(member, edited) {
  const changed = FIXABLE.filter((key) => JSON.stringify(member[key]) !== JSON.stringify(edited[key]));
  return changed.length ? { kind: 'fix', memberId: member.id, ...Object.fromEntries(changed.map((key) => [key, edited[key]])) } : null;
}
