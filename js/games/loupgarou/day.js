// Loup-Garou : le jour (vote, morts en chaîne, rappels) et la fin de partie. L'app propose, le meneur décide.
import { nameList } from '../../results.js';
import { ROLES, TEAMS } from './roles.js';
import { hasPower, holders, living, player } from './state.js';
import { bearGrowls, withLovers } from './night.js';

export { TEAMS };

/** Effet proposé quand le vote désigne ce joueur. */
export function suggestVote(state, playerId) {
  if (hasPower(state, playerId, 'idiot') && !player(state, playerId).voteless) return { kind: 'vote', result: 'spared', playerId };
  return { kind: 'vote', result: 'out', playerId, deaths: withLovers(state, [{ playerId, cause: 'vote' }]) };
}

/** Égalité : le Capitaine tranche, sinon le Bouc Émissaire meurt. */
export const suggestTie = (state) => ({
  captain: player(state, state.captain)?.alive ? state.captain : null,
  scapegoat: holders(state, 'bouc')[0] ?? null,
});

/** Servante qui peut prendre la carte de ce joueur, ou null. */
export const servantFor = (state, playerId) => holders(state, 'servante')
  .find((id) => id !== playerId && !state.lovers.includes(id)) ?? null;

export const canVoteTwice = (state) => state.voted && !state.judgeUsed && holders(state, 'juge').length > 0;

/** Ce qui reste à régler après une mort, dans l'ordre. */
export function followUps(state) {
  const { captain, scapegoat } = state;
  return [
    ...state.toShoot.map((playerId) => ({ kind: 'hunter', playerId })),
    ...(captain && !player(state, captain)?.alive ? [{ kind: 'captain' }] : []),
    ...(scapegoat ? [{ kind: 'scapegoat', playerId: scapegoat }] : []),
  ];
}

/** Ce que le meneur doit avoir en tête aujourd'hui. */
export function reminders(state, name = (id) => id) {
  const alive = living(state);
  const { voters, night } = state;
  const chosen = voters && voters.night + 1 === night ? alive.filter((p) => voters.ids.includes(p.id)) : null;
  const silent = alive.filter((p) => p.voteless);
  const captain = player(state, state.captain);
  return [
    night > 0 && bearGrowls(state) && 'L\'ours grogne : fais-le savoir au village.',
    night === 0 && holders(state, 'ange').length > 0 && 'Avec l\'Ange, la partie commence par un vote, avant la première nuit.',
    chosen && chosen.length < alive.length && (chosen.length
      ? `Seuls votent aujourd'hui : ${nameList(chosen.map((p) => name(p.id)))}.` : 'Personne ne vote aujourd\'hui.'),
    silent.length > 0 && `Sans droit de vote : ${nameList(silent.map((p) => name(p.id)))}.`,
    captain?.alive && `Capitaine : ${name(captain.id)}, sa voix compte double.`,
    state.powersLost && 'L\'Ancien est mort à cause du village : les villageois n\'ont plus de pouvoir.',
  ].filter(Boolean);
}

// Camps et victoire

/** Équipe d'un joueur sans tenir compte d'un amour. */
export function campOf(state, id) {
  const p = player(state, id);
  if (p.infected) return 'loups';
  if (p.role === 'loupblanc') return 'blanc';
  if (p.role === 'flute' || p.role === 'sectaire') return p.role;
  if (p.role === 'ange') {
    const early = state.night === 0 || (state.night === 1 && state.phase === 'night');
    return early || wonAsAngel(p) ? 'ange' : 'village';
  }
  return p.wolf ? 'loups' : 'village';
}

/** Mort au premier vote, ou avant la fin de la première nuit. */
const wonAsAngel = ({ role, infected, death }) => role === 'ange' && !infected && !!death
  && ((death.night === 0 && death.cause === 'vote') || (death.night === 1 && death.when === 'night'));

/** Couple de deux équipes différentes : il gagne seul. */
const isMixedCouple = (state) => {
  const [a, b] = state.lovers;
  return !!a && !!b && campOf(state, a) !== campOf(state, b);
};

export const teamOf = (state, id) => (state.lovers.includes(id) && isMixedCouple(state) ? 'amoureux' : campOf(state, id));
/** Toute l'équipe, morts compris. */
export const winnersOf = (state, team) => state.players.filter((p) => p.role && teamOf(state, p.id) === team).map((p) => p.id);

function winningTeam(state, skipAngel) {
  const alive = living(state);
  const only = (test) => alive.every(test);
  if (!skipAngel && state.players.some(wonAsAngel)) return 'ange';
  if (!alive.length) return 'personne';
  if (alive.length === 2 && isMixedCouple(state) && only((p) => state.lovers.includes(p.id))) return 'amoureux';
  const piper = alive.find((p) => campOf(state, p.id) === 'flute');
  if (piper && only((p) => p === piper || p.charmed)) return 'flute';
  const cultist = alive.find((p) => campOf(state, p.id) === 'sectaire');
  if (cultist && state.group.length) {
    const side = (p) => state.group.includes(p.id);
    if (only((p) => side(p) === side(cultist))) return 'sectaire';
  }
  if (alive.length === 1 && campOf(state, alive[0].id) === 'blanc') return 'blanc';
  if (only((p) => campOf(state, p.id) === 'loups')) return 'loups';
  return alive.some((p) => p.wolf) ? null : 'village';
}

/** Victoire possible, ou null. Rien pendant la nuit, ni tant qu'une mort a encore des suites. `skipAngel` : le meneur a écarté celle de l'Ange. */
export function suggestEnd(state, skipAngel = false) {
  if (state.phase !== 'day' || followUps(state).length) return null;
  const team = winningTeam(state, skipAngel);
  return team && { team, winnerIds: winnersOf(state, team) };
}

export function finishWith(store, gameId, team, winnerIds) {
  store.addDeal(gameId, { kind: 'end', team, winnerIds });
  store.finishGame(gameId);
}

/** Rouvre la partie et retire sa fin : elle reprend où elle en était. */
export function reopen(store, gameId) {
  store.reopenGame(gameId);
  const last = store.game(gameId).deals.at(-1);
  if (last?.kind === 'end') store.deleteDeal(gameId, last.id);
}

/** Nouvelle partie avec les mêmes joueurs et les mêmes cartes. */
export const replay = (store, { playerIds, options }) => store.createGame([...playerIds], { deck: { ...options.deck } });

/** Liste des cartes en jeu, sans dire qui a quoi. */
export const deckText = (deck) => Object.entries(ROLES).filter(([role]) => deck[role])
  .map(([role, { name }]) => (deck[role] > 1 ? `${name} ×${deck[role]}` : name)).join(', ');
