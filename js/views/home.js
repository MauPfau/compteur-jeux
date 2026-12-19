// Accueil : partie en cours, nouvelle partie, historique.
import { h, header, fmtDate, signed, tone } from '../ui.js';
import { computeGame } from '../stats.js';

export function homeView({ store, go }) {
  const current = store.currentGame();
  const games = store.games();
  const name = (id) => store.playerName(id);

  const currentCard = current && (() => {
    const { ranking } = computeGame(current);
    return h('a', { class: 'card current', href: `#/partie/${current.id}` },
      h('div', { class: 'card-head' },
        h('span', { class: 'badge live' }, 'En cours'),
        h('span', { class: 'muted' }, `${current.deals.length} donne${current.deals.length > 1 ? 's' : ''}`)),
      h('ol', { class: 'mini-rank' },
        ranking.map((r) => h('li', {},
          h('span', {}, name(r.id)),
          h('strong', { class: tone(r.total) }, signed(r.total))))),
      h('span', { class: 'btn primary block' }, 'Reprendre la partie'));
  })();

  const history = games.filter((g) => g !== current);

  return h('section', { class: 'page' },
    header('Compteur de Tarot'),
    currentCard,
    h('a', { class: `btn ${current ? '' : 'primary'} block big`, href: '#/nouvelle' }, '+ Nouvelle partie'),
    h('h2', {}, 'Historique'),
    history.length === 0
      ? h('p', { class: 'empty' }, games.length ? 'Aucune autre partie.' : 'Aucune partie pour l\'instant. Lance la première !')
      : h('ul', { class: 'list' }, history.map((g) => {
        const { ranking } = computeGame(g);
        const winners = g.deals.length ? ranking.filter((r) => r.rank === 1).map((r) => name(r.id)) : [];
        return h('li', {},
          h('a', {
            class: 'list-item', href: `#/partie/${g.id}`,
            onclick: (e) => {
              if (g.finishedAt) return;
              e.preventDefault();
              store.setCurrentGame(g.id);
              go(`#/partie/${g.id}`);
            },
          },
            h('div', { class: 'grow' },
              h('div', { class: 'item-title' }, g.playerIds.map(name).join(', ')),
              h('div', { class: 'muted small' },
                `${fmtDate(g.createdAt)} · ${g.deals.length} donne${g.deals.length > 1 ? 's' : ''}`)),
            g.finishedAt
              ? h('span', { class: 'winner' }, winners.length ? `1er : ${winners.join(', ')}` : 'Terminée')
              : h('span', { class: 'badge' }, 'Non terminée')));
      })),
  );
}
