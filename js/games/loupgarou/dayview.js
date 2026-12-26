// Écran du jour : d'abord les suites d'une mort, puis la victoire possible, les rappels et le vote.
import { h } from '../../ui.js';
import { fold } from '../../views/dealform.js';
import { nameList } from '../../results.js';
import { TEAMS, canVoteTwice, followUps, reminders, servantFor, suggestEnd, suggestTie, suggestVote } from './day.js';
import { withLovers } from './night.js';
import { ROLES } from './roles.js';
import { holders, living, player } from './state.js';
import { deathsText } from './texts.js';
import { openCaptain, openEnd, openPlayers, playerGrid, playerRows, toggle } from './tools.js';

// Victoires proposées que le meneur a écartées, par partie : elles ne sont pas redemandées à chaque action.
const dismissed = new Map();
const dismissedIn = (gameId) => dismissed.get(gameId) ?? new Set();

/** Liste des joueurs dépliée au départ ; repliée, elle le reste les jours suivants. */
const opened = new Set(['players']);

const check = (label, checked, onChange, key) => h('label', { class: 'check-line flush' },
  h('input', { type: 'checkbox', checked, 'data-key': key, onchange: (e) => onChange(e.target.checked) }), h('span', {}, label));
const button = (text, onclick, cls = '', key = null) => h('button', { type: 'button', class: `btn block ${cls}`, 'data-key': key, onclick }, text);

const deathsLine = (deaths, name) => `${deaths.length > 1 ? 'Morts' : 'Mort'} : ${deathsText(deaths, name)}.`;

/** Une mort a une suite : le tir du Chasseur, un nouveau Capitaine, ou les votants du lendemain. */
function followView({ state, name, act, ui, redraw }, follow) {
  const picked = ui.picked ?? [];
  const grid = (max) => playerGrid({ state, name, picked, onPick: (id) => { ui.picked = toggle(picked, id, max); redraw(); } });
  const one = () => (picked.length ? null : 'Choisis un joueur.');
  if (follow.kind === 'hunter') {
    const deaths = picked.length ? withLovers(state, [{ playerId: picked[0], cause: 'chasseur' }]) : [];
    return {
      body: [
        h('h2', { class: 'lg-title' }, 'Le Chasseur tire'),
        h('p', { class: 'hint' }, `${name(follow.playerId)} vient de mourir et peut éliminer un joueur.`),
        grid(1),
      ],
      note: deaths.length > 0 && h('p', {}, deathsLine(deaths, name)),
      extra: { label: 'Ne tire pas', onclick: () => act({ kind: 'death', by: follow.playerId }) },
      next: { label: 'Valider le tir', problem: one, onclick: () => act({ kind: 'death', by: follow.playerId, deaths }) },
    };
  }
  if (follow.kind === 'captain') {
    return {
      body: [
        h('h2', { class: 'lg-title' }, 'Nouveau Capitaine'),
        h('p', { class: 'hint' }, `${name(state.captain)} désigne la personne qui prend la suite.`),
        grid(1),
      ],
      extra: { label: 'Plus de Capitaine', onclick: () => act({ kind: 'captain' }) },
      next: { label: 'Valider', problem: one, onclick: () => act({ kind: 'captain', playerId: picked[0] }) },
    };
  }
  const all = living(state).map((p) => p.id);
  return {
    body: [
      h('h2', { class: 'lg-title' }, 'Qui votera demain ?'),
      h('p', { class: 'hint' }, `Le Bouc Émissaire (${name(follow.playerId)}) choisit qui aura le droit de voter demain.`),
      grid(all.length),
    ],
    extra: { label: 'Tout le monde', onclick: () => act({ kind: 'voters', playerIds: all }) },
    next: { label: 'Valider', problem: one, onclick: () => act({ kind: 'voters', playerIds: picked }) },
  };
}

function voteView({ state, name, act, ui, redraw }) {
  const second = canVoteTwice(state);
  const set = (change) => { Object.assign(ui, change); redraw(); };
  const { picked, tie } = ui;
  const { captain, scapegoat } = suggestTie(state);
  const title = h('h2', { class: 'lg-title' }, second ? 'Second vote' : 'Vote du village');

  if (tie) {
    const option = (value, text) => h('button', {
      type: 'button', class: 'lg-pick', 'aria-pressed': ui.outcome === value ? 'true' : 'false', 'data-key': `tie-${value}`, onclick: () => set({ outcome: value }),
    }, text);
    const deaths = ui.outcome === 'bouc' ? withLovers(state, [{ playerId: scapegoat, cause: 'egalite' }]) : [];
    return {
      body: [
        title, h('p', { class: 'hint' }, 'Égalité : que se passe-t-il ?'),
        captain && button(`Le Capitaine (${name(captain)}) tranche`, () => set({ tie: false, tiebreak: true, outcome: null }), 'primary', 'tie-captain'),
        h('div', { class: 'lg-grid' }, scapegoat && option('bouc', `Le Bouc Émissaire (${name(scapegoat)}) meurt`), option('personne', 'Personne ne meurt')),
      ],
      note: deaths.length > 1 && h('p', {}, deathsLine(deaths, name)),
      back: { label: 'Retour', onclick: () => set({ tie: false, outcome: null }) },
      next: {
        label: 'Valider', problem: () => (ui.outcome ? null : 'Choisis ce qui se passe.'),
        onclick: () => act({ kind: 'vote', result: 'tie', deaths, second }),
      },
    };
  }

  const suggestion = picked && suggestVote(state, picked);
  const spared = suggestion?.result === 'spared';
  const deaths = suggestion && (suggestion.deaths ?? withLovers(state, [{ playerId: picked, cause: 'vote' }]));
  const out = suggestion && (!spared || ui.force);
  const maid = out && servantFor(state, picked);
  return {
    body: [
      title,
      h('p', { class: 'hint' }, ui.tiebreak ? 'Touche la personne que le Capitaine élimine.' : 'Touche la personne désignée par le vote.'),
      playerGrid({ state, name, picked: picked ? [picked] : [], onPick: (id) => set({ picked: picked === id ? null : id, servant: false, force: false }) }),
      !picked && h('div', { class: 'lg-grid' },
        h('button', { type: 'button', class: 'btn', 'data-key': 'tie', onclick: () => set({ tie: true }) }, 'Égalité'),
        h('button', { type: 'button', class: 'btn', 'data-key': 'none', onclick: () => act({ kind: 'vote', result: 'none', second }) }, 'Personne')),
    ],
    note: suggestion && [
      spared && [
        h('p', {}, `${name(picked)} est l'Idiot du Village : le vote l'épargne, mais lui retire son droit de vote.`),
        check('L\'éliminer quand même', !!ui.force, (on) => set({ force: on, servant: false }), 'force'),
      ],
      out && h('p', {}, deathsLine(deaths, name)),
      maid && check(`La Servante (${name(maid)}) prend sa carte : ${ROLES[player(state, picked).role].name}`, !!ui.servant, (on) => set({ servant: on }), 'servant'),
    ],
    back: { label: 'Retour', onclick: () => set({ voting: false, picked: null, tiebreak: false }) },
    next: {
      label: 'Valider', problem: () => (picked ? null : 'Choisis un joueur, « Égalité » ou « Personne ».'),
      onclick: () => act(out ? { kind: 'vote', result: 'out', playerId: picked, deaths, servant: !!maid && ui.servant, second } : { ...suggestion, second }),
    },
  };
}

export function dayView(screen) {
  const { game, state, name, act, ui, redraw } = screen;
  const [follow] = followUps(state);
  if (follow) return followView(screen, follow);
  if (ui.voting) return voteView(screen);

  const past = dismissedIn(game.id);
  const end = suggestEnd(state, past.has('ange'));
  const askEnd = end && !past.has(end.team);
  const lastNight = state.players.filter((p) => p.death?.when === 'night' && p.death.night === state.night);
  const notes = reminders(state, name);
  const second = canVoteTwice(state);
  const vote = () => { ui.voting = true; redraw(); };
  // Avant la première nuit, on ne vote que si l'Ange est en jeu
  const voteDue = !state.voted && (state.night > 0 || holders(state, 'ange').length > 0);
  return {
    body: [
      askEnd && h('div', { class: 'card lg-end', role: 'status' },
        h('p', { class: 'item-title' }, end.team === 'personne' ? 'Plus aucun survivant : personne ne gagne ?' : `Victoire : ${TEAMS[end.team]} ?`),
        end.winnerIds.length > 0 && h('p', { class: 'muted' }, nameList(end.winnerIds.map(name))),
        h('div', { class: 'row end' },
          h('button', { type: 'button', class: 'btn small', onclick: () => { dismissed.set(game.id, new Set([...past, end.team])); redraw(); } }, 'Continuer'),
          h('button', { type: 'button', class: 'btn small primary', onclick: () => openEnd(screen, end) }, 'Terminer…'))),
      state.night > 0 && h('p', { class: 'lg-names' }, lastNight.length
        ? `Cette nuit : ${deathsText(lastNight.map((p) => ({ playerId: p.id, ...p.death })), name)}`
        : 'Cette nuit : aucun mort'),
      notes.length > 0 && h('ul', { class: 'lg-notes' }, notes.map((text) => h('li', {}, text))),
      h('div', { class: 'lg-stack lg-day' },
        button(!state.voted ? 'Éliminer par vote' : second ? 'Second vote (Juge Bègue)' : 'Voter encore', vote, voteDue ? 'primary big' : '', 'vote'),
        !state.captain && !state.captainLost && button('Élire le Capitaine', () => openCaptain(screen), '', 'captain')),
      fold(opened, 'players', 'Joueurs et personnages', playerRows(state, name, (p) => openPlayers(screen, p.id))),
    ],
    next: { label: `Nuit ${state.night + 1} ›`, quiet: voteDue, onclick: () => act({ kind: 'night' }) },
  };
}
