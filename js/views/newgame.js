// Nouvelle partie : choisir les joueurs (l'ordre de sélection = l'ordre autour de la table).
import { h, header, toast, fill, plural } from '../ui.js';

export function newGameView({ type, store, go, link }) {
  const { min, max } = type.players;
  const selected = [];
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
      input.value = '';
      draw();
      root.querySelector('#new-player').focus();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function start() {
    try {
      const g = store.createGame(selected);
      go(link(`/partie/${g.id}`));
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function draw() {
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
          }, pos >= 0 && h('span', { class: 'chip-num' }, pos + 1), p.name);
        })),
      h('form', { class: 'row add-row', onsubmit: addPlayer },
        h('label', { class: 'sr-only', for: 'new-player' }, 'Nom du nouveau joueur'),
        h('input', { id: 'new-player', type: 'text', placeholder: 'Nouveau joueur', maxlength: 30, autocomplete: 'off', enterkeyhint: 'done' }),
        h('button', { class: 'btn', type: 'submit' }, 'Ajouter')),
      h('div', { class: 'sticky-action' },
        h('button', { class: 'btn primary block big', disabled: n < min || n > max, onclick: start },
          n < min ? `Choisis encore ${plural(min - n, 'joueur')}` : `Commencer à ${n} joueurs`)),
    );
  }

  draw();
  return root;
}
