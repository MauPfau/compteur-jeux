// Réglages d'une partie d'échecs : couleurs et cadence, à la création et pendant la partie.
import { fill, h, ofName, parseWhole, toast } from '../../ui.js';
import { field, seg } from '../../views/dealform.js';
import { MAX_INCREMENT, MAX_MINUTES, PRESETS, cadence, gameState, timeOf } from './state.js';

const same = (a, b) => a.minutes === b.minutes && a.increment === b.increment;

export function optionsView(options, onChange, players, game) {
  // Une saisie de texte ne redessine pas l'écran : on garde ici la dernière valeur.
  let current = options;
  const update = (change, how) => {
    current = { ...current, ...change };
    onChange(current, how);
  };
  const ids = players.map((p) => p.id);
  const nameOf = (id) => players.find((p) => p.id === id).name;

  // Couleurs : le premier joueur touché a les Blancs, sauf choix contraire. Elles ne changent plus après le premier coup.
  function colours() {
    const whiteId = ids.includes(current.whiteId) ? current.whiteId : ids[0];
    const blackId = ids.find((id) => id !== whiteId);
    const draw = () => {
      const picked = ids[Math.floor(Math.random() * 2)];
      toast(`Tirage au sort : les Blancs sont à ${nameOf(picked)}.`);
      update({ whiteId: picked });
    };
    return field('Couleurs',
      h('ul', { class: 'ech-colours', role: 'status' },
        h('li', {}, h('span', { class: 'ech-disc white' }), h('span', {}, 'Blancs : ', h('strong', {}, nameOf(whiteId)))),
        h('li', {}, h('span', { class: 'ech-disc black' }), h('span', {}, 'Noirs : ', h('strong', {}, nameOf(blackId))))),
      h('div', { class: 'ech-pair' },
        h('button', { type: 'button', class: 'btn', 'data-key': 'swap', onclick: () => update({ whiteId: blackId }) }, 'Inverser'),
        h('button', { type: 'button', class: 'btn', 'data-key': 'draw', onclick: draw }, 'Tirer au sort')));
  }

  // Cadence. Les boutons proposés suivent ce qui est tapé dans les champs, sans redessiner.
  const presets = h('div', { class: 'ech-presets' });
  const shownTimes = () => (current.separate ? ids.map((id) => timeOf(current, id)) : [current]);
  const drawPresets = () => fill(presets, PRESETS.map(([label, list]) => {
    const times = list.map(([minutes, increment]) => ({ minutes, increment }));
    const shown = shownTimes();
    const on = times.findIndex((time) => shown.length > 0 && shown.every((s) => same(s, time)));
    return [h('p', { class: 'ech-family' }, label),
      seg(times.map((time, i) => [i, cadence(time)]), on, (i) => pick(times[i]), { cols: 3, label })];
  }));
  const pick = (time) => update({ ...time, times: current.separate ? Object.fromEntries(ids.map((id) => [id, time])) : {} });

  /** Minutes et secondes d'un joueur, ou des deux (`id` null). */
  function fields(id) {
    const suffix = id ?? 'tous';
    const time = () => (id ? timeOf(current, id) : { minutes: current.minutes, increment: current.increment });
    const set = (change) => {
      const next = { ...time(), ...change };
      update(id ? { times: { ...current.times, [id]: next } } : next, { redraw: false });
      drawPresets();
    };
    const input = (key, label, max) => h('div', {},
      h('label', { class: 'label', for: `${key}-${suffix}` }, label),
      h('input', {
        id: `${key}-${suffix}`, type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: String(max).length, 'data-key': `${key}-${suffix}`,
        'aria-label': id ? `${label} ${ofName(nameOf(id))}` : label,
        value: Number.isNaN(time()[key]) ? '' : String(time()[key]), oninput: (e) => set({ [key]: parseWhole(e.target.value) }),
      }));
    return h('div', { class: 'ech-time' },
      id && h('p', { class: 'item-title' }, nameOf(id)),
      h('div', { class: 'ech-pair' },
        input('minutes', 'Minutes', MAX_MINUTES),
        input('increment', 'Secondes par coup', MAX_INCREMENT)));
  }

  const separate = (on) => update({ separate: on, times: on ? Object.fromEntries(ids.map((id) => [id, timeOf(current, id)])) : {} });

  drawPresets();
  return [
    ids.length === 2 && !(game && gameState(game).started) && colours(),
    field('Cadence',
      presets,
      current.separate && ids.length < 2 ? h('p', { class: 'hint' }, 'Choisis les deux joueurs pour régler le temps de chacun.')
        : current.separate ? ids.map(fields) : fields(null),
      h('label', { class: 'check-line' },
        h('input', { type: 'checkbox', checked: current.separate, 'data-key': 'separate', onchange: (e) => separate(e.target.checked) }),
        h('span', {}, 'Temps différents pour chaque joueur')),
      h('p', { class: 'hint' }, 'Les secondes par coup s\'ajoutent au temps du joueur après chacun de ses coups. Mets 0 pour ne rien ajouter.')),
  ];
}
