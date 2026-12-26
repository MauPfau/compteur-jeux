// Cartes en jeu, choisies à la création : un compteur par personnage, et le compte à atteindre toujours visible.
import { h, plural } from '../../ui.js';
import { counter, field } from '../../views/dealform.js';
import { cardsNeeded, deckProblem, deckSize, wolfCount } from './actions.js';
import { deckText } from './day.js';
import { roleLabel } from './pictos.js';
import { ROLES } from './roles.js';

const SECTIONS = [['loups', 'Loups'], ['village', 'Village'], ['ambigu', 'Ambigus'], ['solitaire', 'Solitaires']];
const COMFORT = 8; // le livret prévoit au moins 8 joueurs
/** Ces cartes se jouent toutes ensemble. */
const TOGETHER = ['soeur', 'frere'];
/** Personnages dont le pouvoir est affiché, d'un dessin à l'autre. */
const shown = new Set();

/** Le nom d'un personnage : le toucher montre ou cache son pouvoir, juste en dessous. */
function nameButton(role) {
  const power = h('p', { id: `power-${role}`, class: 'muted lg-power', hidden: !shown.has(role) }, ROLES[role].short);
  const button = h('button', {
    type: 'button', class: 'lg-card-name', 'data-key': `name-${role}`, 'aria-controls': power.id, 'aria-expanded': String(shown.has(role)),
    onclick: () => {
      if (!shown.delete(role)) shown.add(role);
      power.hidden = !shown.has(role);
      button.setAttribute('aria-expanded', String(shown.has(role)));
    },
  }, roleLabel(role), TOGETHER.includes(role) && h('small', { class: 'muted' }, ` par ${ROLES[role].max}`));
  return [button, power];
}

export function optionsView({ deck }, onChange, players, game) {
  if (game?.deals.length) {
    return field('Cartes en jeu', h('p', {}, deckText(deck)), h('p', { class: 'hint' }, 'Elles ne changent plus une fois le tour de table commencé.'));
  }
  const count = players.length;
  const size = deckSize(deck);
  const needed = cardsNeeded(deck, count);
  if (!count && !size) shown.clear(); // nouvel écran : tout est replié
  const set = (role, n) => onChange({ deck: { ...deck, [role]: n } });
  const room = Math.min(needed - size, ROLES.villageois.max - (deck.villageois ?? 0));

  const row = (role) => {
    const { name, max } = ROLES[role];
    const value = deck[role] ?? 0;
    const [button, power] = nameButton(role);
    return [h('div', { class: 'counter-row' }, button,
      counter({
        value, max, label: name, key: `card-${role}`,
        onChange: (n) => set(role, TOGETHER.includes(role) ? (n > value ? max : 0) : n),
      })), power];
  };

  return [
    count === 0 && h('p', { class: 'hint' }, 'Choisis d\'abord les joueurs : l\'app dira combien de cartes il faut.'),
    count > 0 && h('div', { class: 'lg-count', role: 'status' },
      h('strong', {}, `${plural(size, 'carte')} sur ${needed} · ${plural(wolfCount(deck), 'loup')}`),
      !!deck.voleur && h('small', {}, 'dont 2 au centre pour le Voleur')),
    count > 0 && count < COMFORT && h('p', { class: 'hint' }, `Le jeu est prévu pour ${COMFORT} joueurs ou plus.`),
    h('p', { class: 'hint' }, 'Touche un nom pour voir son pouvoir.'),
    SECTIONS.map(([side, title]) => field(title, Object.keys(ROLES).filter((role) => ROLES[role].side === side).map(row))),
    room > 0 && h('button', {
      type: 'button', class: 'btn block', 'data-key': 'fill-deck', onclick: () => set('villageois', (deck.villageois ?? 0) + room),
    }, `Compléter avec ${plural(room, 'carte')} Simple Villageois`),
    count > 0 && size >= needed && deckProblem(deck, count) && h('p', { class: 'neg' }, deckProblem(deck, count)),
  ];
}
