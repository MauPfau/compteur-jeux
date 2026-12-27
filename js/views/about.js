// Fiche d'un jeu, ouverte depuis sa tuile : ce que fait l'app, pas les règles.
import { h, plural } from '../ui.js';

/** « 3 à 5 joueurs », « 2 joueurs ». */
export const playersText = ({ min, max }) => (min === max ? plural(max, 'joueur') : `${min} à ${plural(max, 'joueur')}`);

export const kindText = (about) => (about.companion ? 'App companion' : 'Compteur de points');

/** Ouvre la fiche dans la page `root` : elle disparaît avec elle. Un appui en dehors la ferme. */
export function openAbout(root, type) {
  const { about, players } = type;
  const dlg = h('dialog', { class: 'dialog about', 'data-game': type.id, 'aria-labelledby': 'about-name' },
    h('h2', { id: 'about-name' }, type.name),
    h('p', { class: 'about-kind' }, `${kindText(about)} · ${playersText(players)}`),
    h('p', {}, about.text),
    h('ul', {}, about.points.map((point) => h('li', {}, point))),
    h('div', { class: 'row end' },
      h('button', { type: 'button', class: 'btn ghost', onclick: () => dlg.close() }, 'Fermer'),
      h('a', { class: 'btn primary', href: `#/${type.id}` }, 'Ouvrir')));
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => {
    const r = dlg.getBoundingClientRect();
    if (e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dlg.close();
  });
  root.append(dlg);
  dlg.showModal();
}
