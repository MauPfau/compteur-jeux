// Écrans de nuit : une étape à la fois, puis le bilan du matin.
import { h, ofName } from '../../ui.js';
import { nameList } from '../../results.js';
import { CAUSES, MAX_TEXT } from './actions.js';
import {
  MAY_SKIP_TARGET, NONE, blocked, callees, draftProblem, foxAnswer, mustSteal, nextStep, nightPlan, nightVictims, proposeDawn, seerAnswer,
  targetCount, toAction, withLovers, wolfVictim,
} from './night.js';
import { picto, roleLabel } from './pictos.js';
import { STEP } from './roles.js';
import { hasPower, holders, player } from './state.js';
import { guarded, playerGrid, toggle } from './tools.js';

const emptyDraft = () => ({ targets: [], choice: null, heal: null, poison: null, caught: false, text: '' });

/** Boutons de réponse : [valeur, texte, raison de le déconseiller]. */
const choices = (options, current, onPick) => h('div', { class: 'lg-grid' }, options.map(([value, text, reason]) => guarded(
  h('button', { type: 'button', class: 'lg-pick', 'aria-pressed': value === current ? 'true' : 'false', 'data-key': `choice-${value}` }, text),
  value === current ? null : reason, () => onPick(value))));

const answer = (text) => h('p', { class: 'lg-answer', role: 'status' }, text);

/** Victimes que la Sorcière peut encore sauver. */
function curable(state) {
  const { deaths, saved } = nightVictims(state);
  return [...deaths.filter((d) => ['loups', 'grandloup'].includes(d.cause)), ...saved.filter((s) => s.why === 'ancien')]
    .map((x) => x.playerId).filter((id) => !player(state, id).infected);
}

/** Réponse à montrer au joueur appelé, une fois son choix fait. */
function reply(state, stepId, [target]) {
  if (!target) return null;
  if (stepId === 'voyante') return roleLabel(seerAnswer(state, target));
  if (stepId === 'renard') return foxAnswer(state, target) ? 'Oui, au moins un loup' : 'Non, aucun loup';
  return null;
}

/** Ce qu'une étape demande, sous la consigne. */
function stepBody(screen, stepId, draft, set) {
  const { state, name, ui, redraw } = screen;
  const pick = (choice) => set({ choice });
  const max = targetCount(state, stepId);
  const grid = max > 0 && playerGrid({
    state, name, picked: draft.targets, reasonOf: (id) => blocked(state, stepId, id), onPick: (id) => set({ targets: toggle(draft.targets, id, max) }),
  });
  switch (stepId) {
    case 'voleur': return choices([
      ...[...new Set(state.center)].map((role) => [role, roleLabel(role)]),
      [NONE, 'Garder sa carte', mustSteal(state) && 'Les deux cartes sont des loups : il doit en prendre une.'],
    ], draft.choice, pick);
    case 'comedien': return choices([...state.actor.map((role) => [role, roleLabel(role)]), [NONE, 'Aucune']], draft.choice, pick);
    case 'chienloup': return choices([['village', 'Avec le village'], ['loups', 'Avec les loups']], draft.choice, pick);
    case 'juge': return h('input', {
      type: 'text', maxlength: MAX_TEXT, autocomplete: 'off', placeholder: 'Son signe', 'aria-label': 'Son signe', value: draft.text, 'data-key': 'sign',
      oninput: (e) => { draft.text = e.target.value; },
    });
    case 'loups': return [
      grid,
      holders(state, 'petitefille').length > 0 && h('label', { class: 'check-line flush' },
        h('input', { type: 'checkbox', checked: draft.caught, 'data-key': 'caught', onchange: (e) => set({ caught: e.target.checked }) }),
        h('span', {}, 'Petite Fille surprise : elle meurt à la place')),
    ];
    case 'infect': {
      const victim = wolfVictim(state);
      const elder = victim && hasPower(state, victim, 'ancien') && !player(state, victim).elderHit;
      return [
        victim && answer(`Victime : ${name(victim)}`),
        choices([['non', 'Tuer'], ['oui', 'Infecter']], draft.choice, pick),
        elder && h('p', { class: 'hint' }, 'C\'est l\'Ancien, à sa première attaque : l\'infection ne prendra pas.'),
      ];
    }
    case 'sorciere': {
      const { heal, poison } = state.potions;
      const victims = curable(state);
      return [
        answer(victims.length ? `Victime${victims.length > 1 ? 's' : ''} des loups : ${nameList(victims.map(name))}` : 'Aucune victime à sauver'),
        victims.length > 0 && choices(victims.map((id) => [id, `Sauver ${name(id)}`, !heal && 'Potion de guérison déjà utilisée.']),
          draft.heal, (id) => set({ heal: draft.heal === id ? null : id })),
        ui.poisoning || draft.poison
          ? [
            h('p', { class: 'fold-label' }, 'Qui empoisonne-t-elle ?'),
            playerGrid({ state, name, picked: draft.poison ? [draft.poison] : [], onPick: (id) => set({ poison: draft.poison === id ? null : id }) }),
          ]
          : h('div', { class: 'lg-grid' }, guarded(h('button', { type: 'button', class: 'lg-pick', 'data-key': 'poison' }, 'Empoisonner…'),
            poison ? null : 'Potion de mort déjà utilisée.', () => { ui.poisoning = true; redraw(); })),
        h('p', { class: 'hint' }, 'Rien de choisi : elle n\'utilise pas de potion.'),
      ];
    }
    default: return [
      grid,
      MAY_SKIP_TARGET.includes(stepId) && h('p', { class: 'hint' }, 'Personne de choisi : pas de victime de plus.'),
    ];
  }
}

const stepPicto = (id) => picto(id ? STEP[id].role ?? id : 'matin');
/** Noms courts : toute la nuit doit tenir en deux ou trois lignes. */
const TAGS = {
  juge: 'Juge', soeurs: 'Sœurs', freres: 'Frères', enfant: 'Enfant', loupblanc: 'Loup Blanc', infect: 'Infect', grandloup: 'Grand Loup', flute: 'Flûte',
};
const SPOKEN = { done: 'fait', skipped: 'étape passée', current: 'en cours', todo: 'à venir' };

const MARKS = { done: '✓', skipped: '✕' };

/** Le chemin de la nuit : où on en est et ce qui reste ; une étape terminée ne garde que son picto, pour tenir en peu de lignes. */
function nightPath(state) {
  const plan = nightPlan(state);
  const morning = plan.some((s) => s.status === 'current') ? 'todo' : 'current';
  return h('ol', { class: 'lg-path', 'aria-label': 'Étapes de la nuit' }, [...plan, { id: null, status: morning }].map(({ id, status }) => {
    const label = id ? TAGS[id] ?? STEP[id].label : 'Matin';
    const mark = MARKS[status];
    return h('li', { class: status, 'aria-current': status === 'current' ? 'step' : null },
      h('span', {}, stepPicto(id), mark ? h('span', { 'aria-hidden': 'true' }, mark) : label),
      h('span', { class: 'sr-only' }, `${mark ? label : ''}, ${SPOKEN[status]}`));
  }));
}

export function nightView(screen) {
  const { state, name, act, ui, redraw } = screen;
  const stepId = nextStep(state);
  const step = STEP[stepId];
  const draft = ui.draft ??= emptyDraft();
  const set = (change) => { Object.assign(draft, change); redraw(); };
  const said = reply(state, stepId, draft.targets);
  return {
    body: [
      nightPath(state),
      h('h2', { class: 'lg-title' }, stepPicto(stepId), step.title),
      h('p', { class: 'lg-names' }, nameList(callees(state, stepId).map(name))),
      h('p', { class: 'hint' }, step.ask),
      stepBody(screen, stepId, draft, set),
    ],
    note: said && h('p', { class: 'lg-said' }, said),
    extra: { label: 'Passer', onclick: () => act({ kind: 'step', step: stepId, skipped: true }) },
    next: {
      label: 'Suivant ›',
      problem: () => draftProblem(state, stepId, draft),
      onclick: () => act(toAction(stepId, { ...draft, text: draft.text.trim() })),
    },
  };
}

const ESCAPES = {
  protege: 'sous la protection du Salvateur', gueri: 'sauvetage par la Sorcière', ancien: 'l\'Ancien survit à la première attaque',
  infecte: 'infection : joue désormais avec les loups, en secret',
};

export function dawnView(screen) {
  const { state, name, act, ui, redraw } = screen;
  const proposal = proposeDawn(state);
  // Une correction faite depuis cet écran peut changer la proposition : on repart alors de la nouvelle
  const key = JSON.stringify(proposal.deaths);
  if (ui.proposed !== key) Object.assign(ui, { proposed: key, deaths: proposal.deaths });
  ui.cause ??= 'autre';
  const isDead = (id) => ui.deaths.some((d) => d.playerId === id);
  const add = (id) => {
    // Seulement le chagrin de ce mort-là : une mort retirée à la main ne revient pas
    if (!isDead(id)) ui.deaths = [...ui.deaths, ...withLovers(state, [{ playerId: id, cause: ui.cause }]).filter((d) => !isDead(d.playerId))];
    ui.adding = false;
    redraw();
  };
  return {
    body: [
      nightPath(state),
      h('h2', { class: 'lg-title' }, stepPicto(null), 'Bilan du matin'),
      ui.deaths.length === 0 && answer('Personne n\'est mort cette nuit.'),
      h('ul', { class: 'lg-table' }, ui.deaths.map((d) => h('li', { class: 'lg-line' },
        h('span', {}, h('span', { class: 'item-title' }, name(d.playerId)), h('small', { class: 'muted' }, CAUSES[d.cause])),
        h('button', {
          type: 'button', class: 'btn small', 'aria-label': `Retirer la mort ${ofName(name(d.playerId))}`,
          onclick: () => { ui.deaths = ui.deaths.filter((x) => x !== d); redraw(); },
        }, 'Retirer')))),
      proposal.saved.filter((s) => !isDead(s.playerId)).map((s) => h('p', { class: 'hint' }, `${name(s.playerId)} en réchappe : ${ESCAPES[s.why]}.`)),
      ui.adding
        ? [
          h('label', { class: 'fold-label', for: 'lg-cause' }, 'Raison'),
          h('select', { id: 'lg-cause', class: 'lg-select', 'data-key': 'cause', onchange: (e) => { ui.cause = e.target.value; } },
            Object.entries(CAUSES).filter(([cause]) => !['vote', 'egalite'].includes(cause))
              .map(([cause, text]) => h('option', { value: cause, selected: cause === ui.cause }, text))),
          playerGrid({ state, name, picked: ui.deaths.map((d) => d.playerId), onPick: add }),
        ]
        : h('button', { type: 'button', class: 'btn block', 'data-key': 'add', onclick: () => { ui.adding = true; redraw(); } }, 'Ajouter une mort'),
    ],
    next: { label: 'Valider le matin', onclick: () => act({ kind: 'dawn', deaths: ui.deaths }) },
  };
}
