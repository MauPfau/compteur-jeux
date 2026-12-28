// Nouvelle partie : choisir les joueurs (l'ordre de sélection = l'ordre autour de la table).
import { h, header, toast, fill, plural, parseWhole } from '../ui.js';
import { nameList, sideNamer, sidesOf } from '../results.js';
import { keepFocus, targetField } from './dealform.js';

export function newGameView({ type, store, go, link }) {
  const { min, max } = type.players;
  const selected = [];
  let seated = false; // les positions du jeu à la place des joueurs (type.seats)
  const playing = () => (seated ? type.seats.players.map((p) => p.id) : selected);
  const hasTarget = type.targetScore !== null;
  const { gameWord = 'partie' } = type;
  let nameText = ''; // nom tapé, pas encore ajouté
  let targetText = String(type.targetScore ?? '');
  let options = { ...type.options?.defaults }; // réglages propres au jeu
  const root = h('section', { class: 'page' });

  function toggle(id) {
    const i = selected.indexOf(id);
    if (i >= 0) selected.splice(i, 1);
    else if (selected.length < max) selected.push(id);
    else toast(`${max} joueurs au maximum.`);
    draw();
  }

  function addPlayer(e) {
    e.preventDefault();
    const input = root.querySelector('#new-player');
    try {
      const p = store.addPlayer(input.value);
      if (selected.length < max) selected.push(p.id);
      nameText = '';
      draw();
      root.querySelector('#new-player').focus();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function start() {
    try {
      const g = store.createGame(playing(), { ...options, ...(hasTarget && { target: parseWhole(targetText) }) });
      go(link(`/partie/${g.id}`));
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /** « Équipes : Anne et Chloé contre Benoît et David. » */
  function teams() {
    if (!type.sides || selected.length < min) return null;
    const name = sideNamer(type, selected, store.playerName);
    return h('p', { class: 'item-title', role: 'status' }, `Équipes : ${sidesOf(type, selected).map((s) => name(s.id)).join(' contre ')}.`);
  }

  /** Choix des joueurs enregistrés, et ajout d'un nouveau. */
  const pickers = (players) => [
    h('p', { class: 'hint' }, type.players.hint),
    players.length === 0 && h('p', { class: 'empty' }, 'Ajoute d\'abord les joueurs ci-dessous.'),
    h('div', { class: 'chips', role: 'group', 'aria-label': 'Joueurs' },
      players.map((p) => {
        const pos = selected.indexOf(p.id);
        return h('button', {
          type: 'button', class: `chip ${pos >= 0 ? 'on' : ''}`, 'aria-pressed': pos >= 0 ? 'true' : 'false',
          onclick: () => toggle(p.id),
        }, h('span', { class: `chip-num ${pos >= 0 ? '' : 'none'}` }, pos >= 0 && pos + 1), p.name);
      })),
    teams(),
    h('form', { class: 'row add-row', onsubmit: addPlayer },
      h('label', { class: 'sr-only', for: 'new-player' }, 'Nom du nouveau joueur'),
      h('input', { id: 'new-player', type: 'text', placeholder: 'Nouveau joueur', maxlength: 30, autocomplete: 'off', enterkeyhint: 'done', value: nameText, oninput: (e) => { nameText = e.target.value; } }),
      h('button', { class: 'btn', type: 'submit' }, 'Ajouter')),
  ];

  const draw = () => keepFocus(root, () => {
    const players = store.players();
    const n = playing().length;
    fill(root, 
      header(`Nouvelle ${gameWord}`, { back: link('/') }),
      type.seats && h('div', { class: 'field' },
        h('label', { class: 'check-line flush' },
          h('input', { type: 'checkbox', checked: seated, 'data-key': 'seats', onchange: (e) => { seated = e.target.checked; draw(); } }),
          h('span', { class: 'item-title' }, type.seats.label)),
        h('p', { class: 'hint' }, `${nameList(type.seats.players.map((p) => p.name))}. ${type.seats.hint}`)),
      !seated && pickers(players),
      hasTarget && targetField(targetText, (text) => { targetText = text; }),
      type.options?.view(options, (next, { redraw = true } = {}) => { options = next; if (redraw) draw(); },
        playing().map((id) => ({ id, name: store.playerName(id) }))),
      h('div', { class: 'sticky-action' },
        h('button', { class: 'btn primary block big', disabled: n < min || n > max, onclick: start },
          n < min ? `Choisis encore ${plural(min - n, 'joueur')}` : `Commencer à ${plural(n, 'joueur')}`)),
    );
  });

  draw();
  return root;
}
