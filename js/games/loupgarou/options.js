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
/** Ce qui distingue une carte de sa voisine au nom presque pareil. */
const NOTES = { villageois: 'sans pouvoir', villageois2: 'sans pouvoir, mais sa carte prouve à tous qu\'il est innocent' };

export function optionsView({ deck }, onChange, players, game) {
  if (game?.deals.length) {
    return field('Cartes en jeu', h('p', {}, deckText(deck)), h('p', { class: 'hint' }, 'Elles ne changent plus une fois le tour de table commencé.'));
  }
  const count = players.length;
  const size = deckSize(deck);
  const needed = cardsNeeded(deck, count);
  const set = (role, n) => onChange({ deck: { ...deck, [role]: n } });
  const room = Math.min(needed - size, ROLES.villageois.max - (deck.villageois ?? 0));

  const row = (role) => {
    const { name, max } = ROLES[role];
    const value = deck[role] ?? 0;
    return h('div', { class: 'counter-row' },
      h('span', {}, roleLabel(role), TOGETHER.includes(role) && h('small', { class: 'muted' }, ` par ${max}`),
        NOTES[role] && h('small', { class: 'muted lg-card-note' }, NOTES[role])),
      counter({
        value, max, label: name, key: `card-${role}`,
        onChange: (n) => set(role, TOGETHER.includes(role) ? (n > value ? max : 0) : n),
      }));
  };

  return [
    count === 0 && h('p', { class: 'hint' }, 'Choisis d\'abord les joueurs : l\'app dira combien de cartes il faut.'),
    count > 0 && h('div', { class: 'lg-count', role: 'status' },
      h('strong', {}, `${plural(size, 'carte')} sur ${needed} · ${plural(wolfCount(deck), 'loup')}`),
      !!deck.voleur && h('small', {}, 'dont 2 au centre pour le Voleur')),
    count > 0 && count < COMFORT && h('p', { class: 'hint' }, `Le jeu est prévu pour ${COMFORT} joueurs ou plus.`),
    SECTIONS.map(([side, title]) => field(title, Object.keys(ROLES).filter((role) => ROLES[role].side === side).map(row))),
    room > 0 && h('button', {
      type: 'button', class: 'btn block', 'data-key': 'fill-deck', onclick: () => set('villageois', (deck.villageois ?? 0) + room),
    }, `Compléter avec ${plural(room, 'carte')} Simple Villageois`),
    count > 0 && size >= needed && deckProblem(deck, count) && h('p', { class: 'neg' }, deckProblem(deck, count)),
  ];
}
