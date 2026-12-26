// Loup-Garou : la nuit. Qui appeler, quels choix griser, quoi répondre, et le bilan à proposer au matin.
import { WOLF_CARDS, STEP, STEPS } from './roles.js';
import { foxAnswer, holders, living, neighbours, nightVictims, player, wolfVictim } from './state.js';

export { STEPS, foxAnswer, nightVictims, wolfVictim };

/** Étapes qui n'ont lieu qu'une fois : la première nuit, ou la nuit qui suit un changement de rôle. */
const ONCE = ['voleur', 'cupidon', 'juge', 'enfant', 'chienloup'];

/** Joueurs à réveiller pour cette étape. */
export function callees(state, stepId) {
  const { role } = STEP[stepId];
  const alive = living(state);
  if (stepId === 'loups') return alive.filter((p) => p.wolf).map((p) => p.id);
  if (stepId === 'amoureux') return alive.filter((p) => state.lovers.includes(p.id)).map((p) => p.id);
  if (stepId === 'charmes') return alive.filter((p) => p.charmed).map((p) => p.id);
  const ids = holders(state, role);
  if (!ONCE.includes(stepId)) return ids;
  return ids.filter((id) => {
    const p = player(state, id);
    if (p.role !== role) return true; // le Comédien vient de prendre ce pouvoir
    if (role === 'cupidon' && p.first === 'servante') return false;
    return state.night === 1 || p.fresh;
  });
}

function isCalled(state, stepId) {
  if (state.tonight[stepId]) return true;
  const count = callees(state, stepId).length;
  if (!count) return false;
  const { tonight, night } = state;
  switch (stepId) {
    case 'voleur': return state.center.length > 0;
    case 'comedien': return state.actor.length > 0;
    case 'renard': return !state.foxLost;
    case 'amoureux': return tonight.cupidon?.targets?.length === 2;
    case 'soeurs': case 'freres': return night % 2 === 1 && count > 1;
    case 'loupblanc': return night % 2 === 0;
    case 'infect': return !state.infectUsed && !(tonight.loups && !wolfVictim(state));
    case 'grandloup': return !state.wolfDied;
    case 'sorciere': return state.potions.heal || state.potions.poison;
    default: return true;
  }
}

/** Étapes de cette nuit, faites ou non. */
export const nightSteps = (state) => STEPS.map((step) => step.id).filter((id) => isCalled(state, id));
/** Prochaine étape, ou null : il reste à valider le bilan du matin. */
export const nextStep = (state) => nightSteps(state).find((id) => !state.tonight[id]) ?? null;

/** Étapes qu'une autre va faire apparaître : le réveil des amoureux, celui des charmés. */
const FOLLOWS = { amoureux: 'cupidon', charmes: 'flute' };
/**
 * Toute la nuit d'un coup d'œil, étapes à venir comprises ; `current` est la prochaine à faire, null au bilan du matin.
 * @returns {{id: string, status: 'done'|'skipped'|'current'|'todo'}[]}
 */
export function nightPlan(state) {
  const called = nightSteps(state);
  const current = nextStep(state);
  return STEPS.map((step) => step.id)
    .filter((id) => called.includes(id) || (called.includes(FOLLOWS[id]) && !state.tonight[FOLLOWS[id]]))
    .map((id) => {
      const deal = state.tonight[id];
      if (deal) return { id, status: deal.skipped ? 'skipped' : 'done' };
      return { id, status: id === current ? 'current' : 'todo' };
    });
}

/** Pourquoi ce joueur ne devrait pas être désigné, ou null. Le meneur peut passer outre. */
export function blocked(state, stepId, playerId) {
  const p = player(state, playerId);
  const self = callees(state, stepId).includes(playerId) && stepId !== 'loups';
  if (!p.alive) return 'Mort.';
  if (stepId === 'salvateur' && state.lastProtected === playerId) return 'Déjà protégé la nuit dernière.';
  if (['voyante', 'enfant', 'flute', 'loupblanc'].includes(stepId) && self) return 'C\'est lui.';
  if (['loups', 'grandloup'].includes(stepId) && p.wolf) return 'C\'est un loup.';
  if (stepId === 'grandloup' && wolfVictim(state) === playerId) return 'Déjà victime des loups.';
  if (stepId === 'loupblanc' && !p.wolf) return 'Ce n\'est pas un loup.';
  if (stepId === 'flute' && p.charmed) return 'Déjà charmé.';
  return null;
}

/** Carte à montrer à la Voyante : elle ne dit rien d'une infection ni d'un changement de camp. */
export const seerAnswer = (state, id) => player(state, id).role;

/** Faut-il grogner ce matin ? */
export const bearGrowls = (state) => holders(state, 'ours').some((id) => {
  const { left, right } = neighbours(state, id);
  return player(state, id).infected || [left, right].some((x) => x && player(state, x).wolf);
});

/** Ajoute l'amoureux de chaque mort. */
export function withLovers(state, deaths) {
  const { lovers } = state;
  if (!deaths.some((d) => lovers.includes(d.playerId))) return deaths;
  const heartbroken = lovers.filter((id) => player(state, id)?.alive && !deaths.some((d) => d.playerId === id));
  return [...deaths, ...heartbroken.map((playerId) => ({ playerId, cause: 'chagrin' }))];
}

/** Bilan proposé au matin : les morts, et ceux qui en ont réchappé avec leur raison. */
export function proposeDawn(state) {
  const { deaths, saved } = nightVictims(state);
  const all = withLovers(state, deaths);
  return { deaths: all, saved: saved.filter((s) => !all.some((d) => d.playerId === s.playerId)) };
}

// Saisie d'une étape

const NEEDS = { 1: 'Choisis un joueur.', 2: 'Choisis 2 joueurs.' };
/** Étapes où ne désigner personne est un choix normal. */
export const MAY_SKIP_TARGET = ['loupblanc', 'grandloup'];

/** Combien de joueurs il faut toucher : le Joueur de Flûte peut n'avoir plus qu'un joueur à charmer. */
export function targetCount(state, stepId) {
  const { max } = STEP[stepId];
  if (stepId !== 'flute') return max;
  return Math.min(max, living(state).filter((p) => !blocked(state, 'flute', p.id)).length);
}

/** Le Voleur doit prendre une carte si les deux sont des loups. */
export const mustSteal = (state) => state.center.length > 0 && state.center.every((role) => WOLF_CARDS.includes(role));

/**
 * @typedef {{targets: string[], choice: string|null, heal: string|null, poison: string|null, caught: boolean, text: string}} Draft
 * Ce qui manque pour valider l'étape, ou null.
 */
export function draftProblem(state, stepId, draft) {
  const n = targetCount(state, stepId);
  const picked = draft.targets?.length ?? 0;
  if (n && picked < n && !(MAY_SKIP_TARGET.includes(stepId) && !picked) && !(stepId === 'loups' && draft.caught)) return NEEDS[n];
  if (['chienloup', 'infect', 'comedien', 'voleur'].includes(stepId) && !draft.choice) return 'Choisis une réponse.';
  return null;
}

/** « Aucune carte », « garder la sienne » : un choix pour l'écran, rien à enregistrer. */
export const NONE = 'aucun';
export const toAction = (stepId, { choice, ...draft }) => ({ kind: 'step', step: stepId, ...draft, choice: choice === NONE ? null : choice });
