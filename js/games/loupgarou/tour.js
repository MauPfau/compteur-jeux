// Tour de table : après la distribution, le meneur note la carte de chacun, puis règle les cas particuliers.
import { h } from '../../ui.js';
import { roleLabel } from './pictos.js';
import { ROLES } from './roles.js';
import { nextSeat, remaining, remainingCount } from './state.js';
import { playerGrid, toggle } from './tools.js';

export function tourView({ game, state, name, act, gate }) {
  const id = nextSeat(game);
  const seat = state.players.findIndex((p) => p.id === id) + 1;
  return {
    body: [
      h('p', { class: 'muted lg-who' }, `Joueur ${seat} sur ${state.players.length}`),
      h('h2', { class: 'lg-title' }, name(id)),
      h('p', { class: 'hint' }, 'Regarde sa carte, puis touche-la ici.'),
      h('div', { class: 'lg-grid' }, remaining(game).map((role) => {
        const n = remainingCount(game, role);
        return h('button', {
          type: 'button', class: 'lg-pick', 'data-key': `role-${role}`,
          onclick: () => {
            if (gate.open()) act({ kind: 'role', playerId: id, role }); // sinon : second appui d'un double appui
          },
        }, roleLabel(role), n > 1 && h('small', {}, ` ×${n}`));
      })),
    ],
  };
}

/** Pouvoirs que le Comédien peut emprunter : ceux du village, hors des cartes en jeu. */
export const actorCards = (deck) => Object.keys(ROLES).filter((role) => ROLES[role].side === 'village'
  && !['villageois', 'villageois2', 'soeur', 'frere'].includes(role) && !deck[role]);
const ACTOR_CARDS = 3;

export function setupView({ game, state, name, act, ui, redraw }) {
  const { deck } = game.options;
  const cards = actorCards(deck);
  const wanted = Math.min(ACTOR_CARDS, cards.length);
  ui.actor ??= [];
  ui.group ??= [];
  const problem = () => {
    if (deck.comedien && ui.actor.length < wanted) return `Choisis ${wanted} cartes pour le Comédien.`;
    if (deck.sectaire && (!ui.group.length || ui.group.length === state.players.length)) return 'Partage les joueurs en deux groupes.';
    return null;
  };
  return {
    body: [
      h('h2', { class: 'lg-title' }, 'Avant de commencer'),
      !!deck.comedien && [
        h('h3', {}, 'Cartes du Comédien'),
        h('p', { class: 'hint' }, `Choisis ${wanted} pouvoirs parmi les cartes qui ne sont pas en jeu.`),
        h('div', { class: 'lg-grid' }, cards.map((role) => h('button', {
          type: 'button', class: 'lg-pick', 'aria-pressed': ui.actor.includes(role) ? 'true' : 'false', 'data-key': `actor-${role}`,
          onclick: () => { ui.actor = toggle(ui.actor, role, wanted); redraw(); },
        }, roleLabel(role)))),
      ],
      !!deck.sectaire && [
        h('h3', {}, 'Groupes de l\'Abominable Sectaire'),
        h('p', { class: 'hint' }, 'Touche les joueurs du premier groupe : les autres forment le second. Le critère doit se voir (lunettes, barbe, âge…).'),
        playerGrid({ state, name, picked: ui.group, label: 'Premier groupe', onPick: (id) => { ui.group = toggle(ui.group, id); redraw(); } }),
      ],
    ],
    next: { label: 'Suivant', problem, onclick: () => act({ kind: 'setup', actor: ui.actor, group: ui.group }) },
  };
}
