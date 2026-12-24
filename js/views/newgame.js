// Nouvelle partie : choisir les joueurs (l'ordre de sélection = l'ordre autour de la table).
import { h, header, toast, fill, plural, parseWhole } from '../ui.js';
import { sideNamer, sidesOf } from '../results.js';
import { keepFocus } from './dealform.js';

export function newGameView({ type, store, go, link }) {
  const { min, max } = type.players;
  const selected = [];
  const hasTarget = type.targetScore !== null;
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
      const g = store.createGame(selected, { ...options, ...(hasTarget && { target: parseWhole(targetText) }) });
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

  const draw = () => keepFocus(root, () => {
    const players = store.players();
    const n = selected.length;
    fill(root, 
      header('Nouvelle partie', { back: link('/') }),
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
      hasTarget && h('div', { class: 'field' },
        h('label', { class: 'label', for: 'target' }, 'Score visé'),
        h('input', {
          id: 'target', class: 'target', type: 'text', inputmode: 'numeric', autocomplete: 'off', value: targetText,
          oninput: (e) => { targetText = e.target.value; },
        })),
      type.options?.view(options, (next, { redraw = true } = {}) => { options = next; if (redraw) draw(); },
        selected.map((id) => ({ id, name: store.playerName(id) }))),
      h('div', { class: 'sticky-action' },
        h('button', { class: 'btn primary block big', disabled: n < min || n > max, onclick: start },
          n < min ? `Choisis encore ${plural(min - n, 'joueur')}` : `Commencer à ${n} joueurs`)),
    );
  });

  draw();
  return root;
}
