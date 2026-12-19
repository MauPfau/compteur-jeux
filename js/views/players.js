// Gestion des joueurs : ajouter, renommer, supprimer (seulement s'il n'a joué aucune partie).
import { h, header, toast, confirmDialog, fill } from '../ui.js';

export function playersView({ store }) {
  const root = h('section', { class: 'page' });
  let editing = null;

  function draw() {
    const players = store.players();
    fill(root, 
      header('Joueurs'),
      h('form', {
        class: 'row add-row',
        onsubmit: (e) => {
          e.preventDefault();
          const input = root.querySelector('#add-player');
          try { store.addPlayer(input.value); input.value = ''; draw(); } catch (err) { toast(err.message, 'error'); }
        },
      },
      h('label', { class: 'sr-only', for: 'add-player' }, 'Nom du joueur'),
      h('input', { id: 'add-player', type: 'text', placeholder: 'Nom du joueur', maxlength: 30, autocomplete: 'off' }),
      h('button', { class: 'btn primary', type: 'submit' }, 'Ajouter')),
      players.length === 0
        ? h('p', { class: 'empty' }, 'Aucun joueur enregistré.')
        : h('ul', { class: 'list' }, players.map((p) => h('li', {},
          editing === p.id
            ? h('form', {
              class: 'list-item row',
              onsubmit: (e) => {
                e.preventDefault();
                try { store.renamePlayer(p.id, e.target.elements.name.value); editing = null; draw(); } catch (err) { toast(err.message, 'error'); }
              },
            },
            h('label', { class: 'sr-only', for: `rn-${p.id}` }, `Nouveau nom pour ${p.name}`),
            h('input', { id: `rn-${p.id}`, name: 'name', type: 'text', value: p.name, maxlength: 30, autofocus: true }),
            h('button', { class: 'btn primary', type: 'submit' }, 'OK'),
            h('button', { class: 'btn ghost', type: 'button', onclick: () => { editing = null; draw(); } }, 'Annuler'))
            : h('div', { class: 'list-item' },
              h('span', { class: 'grow item-title' }, p.name),
              h('button', { class: 'btn ghost small', onclick: () => { editing = p.id; draw(); root.querySelector(`#rn-${CSS.escape(p.id)}`)?.focus(); } }, 'Renommer'),
              store.canDeletePlayer(p.id) && h('button', {
                class: 'btn ghost small danger-text',
                onclick: async () => {
                  if (await confirmDialog(`Supprimer ${p.name} ?`, { ok: 'Supprimer', danger: true })) {
                    try { store.deletePlayer(p.id); } catch (err) { toast(err.message, 'error'); } draw();
                  }
                },
              }, 'Supprimer')),
        ))),
      players.length > 0 && h('p', { class: 'hint' }, 'Un joueur qui a déjà joué une partie ne peut pas être supprimé, seulement renommé.'),
    );
  }

  draw();
  return root;
}
