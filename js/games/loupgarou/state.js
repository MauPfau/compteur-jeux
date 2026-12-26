// Loup-Garou : état d'une partie, toujours recalculé depuis les actions du meneur. Rien ne meurt et rien ne change
// sans une action : les conséquences sont proposées par night.js et day.js, puis enregistrées par le meneur.
import { ROLES, WOLF_CARDS } from './roles.js';

/**
 * @typedef {{id: string, role: string|null, first: string|null, alive: boolean, wolf: boolean, infected: boolean, charmed: boolean,
 *   voteless: boolean, fresh: boolean, elderHit: boolean, powerless: boolean, model: string|null,
 *   death: {night: number, when: 'night'|'day', cause: string, text?: string}|null, note: string}} Player
 *   `first` : rôle du tour de table ; `wolf` : joue avec les loups ; `fresh` : rôle pris en cours de partie, à appeler la nuit
 *   suivante ; `elderHit` : première vie de l'Ancien utilisée ; `model` : modèle de l'Enfant Sauvage ;
 *   `powerless` : avait déjà perdu son pouvoir avec l'Ancien quand les loups l'ont infecté
 */

export const player = (state, id) => state.players.find((p) => p.id === id);
export const living = (state) => state.players.filter((p) => p.alive);

/** Voisins vivants : `left` est le suivant dans l'ordre de la table (sens des aiguilles d'une montre), `right` le précédent. */
export function neighbours({ players }, id) {
  const from = players.findIndex((p) => p.id === id);
  const look = (way) => {
    for (let k = 1; k < players.length; k++) {
      const p = players[(from + way * k + players.length * k) % players.length];
      if (p.alive) return p.id;
    }
    return null;
  };
  return { left: look(1), right: look(-1) };
}

const isVillager = (p) => !p.wolf && ['village', 'ambigu'].includes(ROLES[p.role]?.side);
/** Infectés, ces solitaires ne sont plus que de simples loups. */
const LOST_WHEN_INFECTED = ['flute', 'sectaire'];

/** Ce joueur peut-il se servir de ce pouvoir ? Le Comédien a, pour une nuit et le jour qui suit, celui de sa carte. */
export function hasPower(state, id, role) {
  const p = player(state, id);
  if (!p?.alive) return false;
  if (p.role !== role && !(p.role === 'comedien' && state.actorPower === role)) return false;
  if (p.infected && LOST_WHEN_INFECTED.includes(role)) return false;
  return !(state.powersLost && (isVillager(p) || p.powerless));
}
export const holders = (state, role) => state.players.filter((p) => hasPower(state, p.id, role)).map((p) => p.id);

/** Victime désignée par les loups cette nuit : la Petite Fille s'ils l'ont surprise. null si l'étape n'a pas de victime. */
export function wolfVictim(state) {
  const step = state.tonight.loups;
  if (!step || step.skipped) return null;
  return (step.caught && holders(state, 'petitefille')[0]) || step.targets?.[0] || null;
}

/** Y a-t-il un loup parmi ce joueur et ses deux voisins vivants ? */
export function foxAnswer(state, id) {
  const { left, right } = neighbours(state, id);
  return [id, left, right].some((x) => x !== null && player(state, x)?.wolf);
}

const canSurvive = (state, id) => hasPower(state, id, 'ancien') && !player(state, id).elderHit;

/**
 * Attaques de cette nuit et ce qui en sauve, dans l'ordre où elles arrivent.
 * @returns {{deaths: {playerId: string, cause: string}[], saved: {playerId: string, why: 'protege'|'gueri'|'ancien'|'infecte'}[]}}
 */
export function nightVictims(state) {
  const { tonight } = state;
  const done = (id) => (tonight[id] && !tonight[id].skipped ? tonight[id] : {});
  const deaths = [];
  const saved = [];
  const die = (playerId, cause) => {
    if (player(state, playerId)?.alive && !deaths.some((d) => d.playerId === playerId)) deaths.push({ playerId, cause });
  };
  const attack = (id, cause, { infected = false, exposed = false } = {}) => {
    if (!id) return;
    let why = null;
    if (infected) why = canSurvive(state, id) ? 'ancien' : 'infecte';
    else if (state.protectedId === id && !exposed) why = 'protege';
    else if (done('sorciere').heal === id) why = 'gueri';
    else if (canSurvive(state, id)) why = 'ancien';
    if (why) saved.push({ playerId: id, why });
    else die(id, cause);
  };
  const victim = wolfVictim(state);
  attack(victim, 'loups', { infected: done('infect').choice === 'oui', exposed: !!done('loups').caught && hasPower(state, victim, 'petitefille') });
  attack(done('grandloup').targets?.[0], 'grandloup');
  die(done('loupblanc').targets?.[0], 'blanc');
  die(done('sorciere').poison, 'sorciere');
  die(state.rust, 'rouille');
  return { deaths, saved: saved.filter(({ playerId }) => !deaths.some((d) => d.playerId === playerId)) };
}

// Effets des actions

const without = (list, id) => list.filter((x) => x !== id);

/** `silent` : joueur dont la carte est prise par la Servante ; sa mort ne déclenche rien. */
function applyDeaths(state, deaths = [], silent = null) {
  const dead = [];
  const fallen = [];
  for (const { playerId, cause, text } of deaths) {
    const p = player(state, playerId);
    if (!p?.alive) continue;
    if (playerId !== silent) {
      if (hasPower(state, playerId, 'chasseur')) state.toShoot.push(playerId);
      if (p.role === 'ancien' && ['vote', 'sorciere', 'chasseur'].includes(cause)) state.powersLost = true;
      if (hasPower(state, playerId, 'chevalier') && ['loups', 'grandloup'].includes(cause)) dead.push(playerId);
    }
    if (p.wolf || p.role === 'enfant' || p.role === 'chienloup') state.wolfDied = true;
    if (cause === 'egalite') state.scapegoat = playerId;
    fallen.push(playerId);
    p.alive = false;
    p.death = { night: state.night, when: state.phase === 'night' ? 'night' : 'day', cause, ...(text && { text }) };
  }
  // Une fois tous les morts connus : le loup touché par l'épée est un vivant, et l'Enfant Sauvage perd son modèle.
  for (const knight of dead) {
    const start = state.players.findIndex((p) => p.id === knight);
    const around = [...state.players.slice(start + 1), ...state.players.slice(0, start)];
    state.rust = around.find((p) => p.alive && p.wolf)?.id ?? null;
  }
  for (const p of living(state)) {
    if (p.role === 'enfant' && fallen.includes(p.model)) p.wolf = true; // à ce moment-là seulement : le meneur peut corriger ensuite
  }
}

/** Nouveau rôle en cours de partie, avec un pouvoir neuf. */
function takeRole(state, p, role) {
  p.role = role;
  p.wolf = WOLF_CARDS.includes(role) || p.infected;
  p.fresh = true;
  p.elderHit = false;
  p.model = null;
  if (role === 'sorciere') state.potions = { heal: true, poison: true };
  if (role === 'infect') state.infectUsed = false;
  if (role === 'renard') state.foxLost = false;
  if (role === 'juge') Object.assign(state, { judgeUsed: false, judgeSign: '' });
}

/** Effet immédiat d'une étape de nuit. Les victimes, elles, attendent le bilan du matin. */
const STEP_EFFECTS = {
  voleur(state, { choice }) {
    const thief = state.players.find((p) => p.alive && p.role === 'voleur');
    if (choice && thief) takeRole(state, thief, choice);
  },
  comedien(state, { choice }) {
    if (!choice) return;
    state.actorPower = choice;
    state.actor = without(state.actor, choice);
    takePower(state, choice);
  },
  cupidon(state, { targets = [] }) { if (targets.length === 2) state.lovers = targets; },
  juge(state, { text = '' }) { state.judgeSign = text; },
  enfant(state, { targets = [] }) {
    const child = state.players.find((p) => p.alive && p.role === 'enfant');
    if (child) child.model = targets[0] ?? null;
  },
  chienloup(state, { choice }) {
    const dog = state.players.find((p) => p.alive && p.role === 'chienloup');
    if (dog && choice) dog.wolf = choice === 'loups' || dog.infected;
  },
  salvateur(state, { targets = [] }) { state.protectedId = targets[0] ?? null; },
  renard(state, { targets = [] }) { if (targets[0] && !foxAnswer(state, targets[0])) state.foxLost = true; },
  infect(state, { choice }) {
    if (choice !== 'oui') return;
    state.infectUsed = true;
    const victim = player(state, wolfVictim(state));
    if (victim && !canSurvive(state, victim.id)) {
      Object.assign(victim, { powerless: state.powersLost && isVillager(victim), wolf: true, infected: true });
    }
  },
  sorciere(state, { heal, poison }) {
    if (heal) state.potions.heal = false;
    if (poison) state.potions.poison = false;
  },
  flute(state, { targets = [] }) { for (const id of targets) if (player(state, id)) player(state, id).charmed = true; },
};
/** Le Comédien se sert d'une carte neuve. */
function takePower(state, role) {
  if (role === 'sorciere') state.potions = { heal: true, poison: true };
  if (role === 'renard') state.foxLost = false;
}

const EFFECTS = {
  role(state, { playerId, role }) {
    const p = player(state, playerId);
    if (p && ROLES[role]) Object.assign(p, { role, first: role, wolf: WOLF_CARDS.includes(role) });
  },
  setup(state, { actor = [], group = [] }) { Object.assign(state, { actor: [...actor], group: [...group], ready: true }); },
  night(state) {
    Object.assign(state, {
      phase: 'night', night: state.night + 1, tonight: {}, voted: false, actorPower: null, lastProtected: state.protectedId, protectedId: null,
    });
  },
  step(state, deal) {
    state.tonight[deal.step] = deal;
    if (!deal.skipped) STEP_EFFECTS[deal.step]?.(state, deal);
  },
  dawn(state, { deaths }) {
    for (const { playerId, why } of nightVictims(state).saved) if (why === 'ancien') player(state, playerId).elderHit = true;
    state.rust = null;
    applyDeaths(state, deaths);
    for (const p of state.players) p.fresh = false;
    state.phase = 'day';
  },
  vote(state, { result, playerId, deaths, servant, second }) {
    state.voted = true;
    if (second) state.judgeUsed = true;
    const p = player(state, playerId);
    if (result === 'spared' && p) {
      p.voteless = true;
      if (state.captain === playerId) Object.assign(state, { captain: null, captainLost: true });
      return;
    }
    const maid = servant && p && state.players.find((x) => x.alive && x.role === 'servante' && x.id !== playerId);
    const role = p?.role;
    applyDeaths(state, deaths, maid ? playerId : null);
    if (!maid) return;
    takeRole(state, maid, role);
    Object.assign(maid, { charmed: false, voteless: false });
    if (state.captain === maid.id) state.captain = null;
  },
  death(state, { by, deaths }) {
    state.toShoot = without(state.toShoot, by);
    applyDeaths(state, deaths);
  },
  captain(state, { playerId = null }) { Object.assign(state, { captain: playerId, captainLost: !playerId }); },
  voters(state, { playerIds = [] }) { Object.assign(state, { voters: { night: state.night, ids: [...playerIds] }, scapegoat: null }); },
  fix(state, { playerId, role, wolf, alive, charmed, voteless, lovers, heal, poison }) {
    if (lovers) state.lovers = [...lovers];
    if (heal !== undefined) state.potions.heal = heal;
    if (poison !== undefined) state.potions.poison = poison;
    const p = player(state, playerId);
    if (!p) return;
    if (role && role !== p.role && ROLES[role]) {
      if (p.first === p.role) p.first = role; // erreur au tour de table
      Object.assign(p, { role, wolf: WOLF_CARDS.includes(role) || p.infected });
    }
    if (wolf !== undefined) Object.assign(p, { wolf, infected: wolf && p.infected });
    if (charmed !== undefined) p.charmed = charmed;
    if (voteless !== undefined) p.voteless = voteless;
    if (alive && !p.alive) {
      Object.assign(p, { alive: true, death: null });
      state.toShoot = without(state.toShoot, playerId);
      if (state.scapegoat === playerId) state.scapegoat = null;
    }
  },
  note(state, { playerId, text = '' }) { const p = player(state, playerId); if (p) p.note = text; },
  end(state, { team, winnerIds = [] }) { state.end = { team, winnerIds: [...winnerIds] }; },
};

/** Cartes que personne n'a reçues au tour de table, une par exemplaire, dans l'ordre des personnages. */
function undealt(deck, players) {
  const left = { ...deck };
  for (const { first } of players) if (first) left[first] = (left[first] ?? 0) - 1;
  return Object.keys(ROLES).flatMap((role) => Array(Math.max(0, left[role] ?? 0)).fill(role));
}

/** État après toutes les actions. Une action qui cite un joueur ou un rôle inconnu est sans effet. */
export function gameState(game) {
  const { deck } = game.options;
  const state = {
    phase: 'roles', night: 0,
    players: game.playerIds.map((id) => ({
      id, role: null, first: null, alive: true, wolf: false, infected: false, charmed: false, voteless: false, fresh: false,
      elderHit: false, powerless: false, model: null, death: null, note: '',
    })),
    center: [], actor: [], actorPower: null, group: [], ready: false,
    captain: null, captainLost: false, lovers: [], potions: { heal: true, poison: true },
    infectUsed: false, foxLost: false, judgeSign: '', judgeUsed: false,
    protectedId: null, lastProtected: null, wolfDied: false, powersLost: false, voters: null, rust: null,
    tonight: {}, voted: false, toShoot: [], scapegoat: null, end: null,
  };
  for (const deal of game.deals) {
    if (Object.hasOwn(EFFECTS, deal.kind)) EFFECTS[deal.kind](state, deal);
    if (state.night === 0) {
      const waiting = !state.ready && (deck.comedien || deck.sectaire);
      if (state.players.some((p) => !p.role)) state.phase = 'roles';
      else state.phase = waiting ? 'setup' : 'day';
    }
  }
  if (deck.voleur && state.phase !== 'roles') state.center = undealt(deck, state.players);
  return state;
}

/** Cartes encore à donner au tour de table, sans doublon. */
export const remaining = (game) => [...new Set(undealt(game.options.deck, gameState(game).players))];
/** Combien il en reste de chaque sorte. */
export function remainingCount(game, role) {
  return undealt(game.options.deck, gameState(game).players).filter((r) => r === role).length;
}
/** Joueur dont il faut noter le rôle, ou null quand le tour est fini. */
export const nextSeat = (game) => gameState(game).players.find((p) => !p.role)?.id ?? null;

/** Classement : les gagnants, puis les autres. Il n'y a pas de points. */
export function compute(game) {
  const totals = Object.fromEntries(game.playerIds.map((id) => [id, 0]));
  const winnerIds = game.finishedAt ? gameState(game).end?.winnerIds ?? [] : [];
  const ranking = [...game.playerIds]
    .sort((a, b) => winnerIds.includes(b) - winnerIds.includes(a))
    .map((id) => ({ id, total: 0, rank: !winnerIds.length || winnerIds.includes(id) ? 1 : 2 }));
  return { deals: game.deals.map((deal) => ({ deal, result: {} })), totals, cumulative: [totals], ranking };
}
