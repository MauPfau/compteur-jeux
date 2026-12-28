// Statistiques sur toutes les parties enregistrées : en général, ou par joueur.
import { h, header, fill, signed, tone, stat, orDash } from '../../ui.js';
import { isSeated } from '../../results.js';
import { CONTRACTS } from './scoring.js';
import { SEATS } from './positions.js';
import { playerStats } from './stats.js';
import { generalView } from './generalview.js';

const TABS = [['general', 'Général'], ['joueurs', 'Par joueur']];
let lastTab = 'general'; // l'onglet reste ouvert quand on revient sur la page

export function statsView({ store }) {
  const all = playerStats(store.getState()).filter((s) => s.gamesPlayed > 0);
  const games = store.games();
  const named = games.filter((g) => !isSeated(SEATS, g.playerIds));
  if (games.length === 0) {
    return h('section', { class: 'page' }, header('Statistiques'),
      h('p', { class: 'empty' }, 'Les statistiques apparaîtront après la première partie.'));
  }
  const tabs = h('div', { class: 'tabs', role: 'tablist' }, TABS.map(([key, label]) => h('button', {
    type: 'button', role: 'tab', onclick: () => { lastTab = key; draw(); },
  }, label)));
  const content = h('div', { role: 'tabpanel' });
  function draw() {
    TABS.forEach(([key], i) => tabs.children[i].setAttribute('aria-selected', String(key === lastTab)));
    if (lastTab === 'general') fill(content, generalView(store));
    else fill(content, all.length ? playersView(all, named.length) : noPlayers());
  }
  draw();
  return h('section', { class: 'page' }, header('Statistiques'), tabs, content);
}

const noPlayers = () => h('p', { class: 'empty' }, 'Les parties jouées par positions ne comptent pas ici.');

const playersView = (all, nGames) => [
  h('p', { class: 'hint' }, `Sur ${nGames} partie${nGames > 1 ? 's' : ''}. Joueurs classés par score cumulé : touche un nom pour voir le détail.`),
  all.map((s, i) => h('details', { class: 'card', open: i === 0 },
    h('summary', {},
      h('span', { class: 'item-title' }, s.name),
      h('span', { class: tone(s.totalScore) }, signed(s.totalScore))),

    h('h3', {}, 'Parties'),
    h('div', { class: 'stat-grid' },
      stat('Parties jouées', s.gamesPlayed),
      stat('Parties gagnées', `${s.gamesWon} / ${s.gamesFinished}`),
      stat('Score cumulé', signed(s.totalScore), tone(s.totalScore)),
      stat('Donnes jouées', s.dealsPlayed)),

    h('h3', {}, 'Prises'),
    h('div', { class: 'stat-grid' },
      stat('Prises', s.takes),
      stat('Réussies', s.takePct === null ? '—' : `${s.takesWon} (${s.takePct} %)`)),
    s.takes > 0 && h('table', { class: 'contract-table' },
      h('caption', { class: 'sr-only' }, `Prises de ${s.name} par contrat`),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Contrat'), h('th', { scope: 'col' }, 'Prises'), h('th', { scope: 'col' }, 'Réussies'))),
      h('tbody', {}, Object.entries(CONTRACTS).map(([k, c]) => h('tr', {},
        h('th', { scope: 'row' }, c.label),
        h('td', {}, s.byContract[k].count),
        h('td', {}, s.byContract[k].won))))),

    h('h3', {}, 'Records'),
    h('div', { class: 'stat-grid' },
      stat('Meilleure donne', orDash(s.bestDeal), tone(s.bestDeal ?? 0)),
      stat('Pire donne', orDash(s.worstDeal), tone(s.worstDeal ?? 0)),
      stat('Plus gros score de partie', orDash(s.bestGame), tone(s.bestGame ?? 0))),

    h('h3', {}, 'Primes'),
    h('div', { class: 'stat-grid' },
      stat('Petits au bout menés', s.petitsAuBout),
      stat('Poignées montrées', s.poignees),
      stat('Chelems réussis', s.chelems)))),
];
