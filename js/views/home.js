// Accueil d'un jeu : partie en cours, nouvelle partie, historique (avec un mode « Trier » pour
// sélectionner et supprimer des parties).
import { h, header, banner, capital, fill, fmtDate, scoreText, plural, tone, confirmDialog, toast } from '../ui.js';
import { computeGame, missingSheets, sideNamer, sidesOf } from '../results.js';
import { progress } from './sheet.js';

// Gardé hors de la vue : une mise à jour venue d'une autre page redessine l'accueil
// sans faire perdre la sélection en cours.
let sorting = false;
let selected = new Set();
// Quitter l'accueil (changement d'adresse) termine le tri.
globalThis.addEventListener?.('hashchange', () => { sorting = false; selected = new Set(); });

const allDeals = (game) => game.deals.length;

/** Texte de confirmation avant de supprimer des parties. */
export function deleteGamesMessage(games, dealWord = 'donne', { gameWord = 'partie', countDeals = allDeals } = {}) {
  const deals = games.reduce((n, g) => n + countDeals(g), 0);
  const what = games.length === 1 ? `cette ${gameWord}` : `ces ${plural(games.length, gameWord)}`;
  return `Supprimer ${what}${deals ? ` (${plural(deals, dealWord)})` : ''} ? `
    + `Les statistiques seront recalculées sans ${games.length === 1 ? 'elle' : 'elles'}. Impossible d'annuler, `
    + 'sauf en réimportant une sauvegarde faite avant.';
}

/** Supprime la partie après confirmation, puis revient à l'accueil du jeu. */
export async function removeGame({ type, store, go, link }, game) {
  if (!await confirmDialog(deleteGamesMessage([game], type.dealWord, type), { ok: 'Supprimer', danger: true })) return;
  try {
    store.deleteGame(game.id);
    toast(`${capital(type.gameWord ?? 'partie')} supprimée.`);
  } catch (err) {
    toast(err.message, 'error');
  }
  go(link('/'));
}

export function homeView({ type, store, go, link }) {
  const root = h('section', { class: 'page' });
  const { gameWord = 'partie' } = type;
  const namer = (g) => sideNamer(type, g.playerIds, store.playerName);

  function stopSorting() {
    sorting = false;
    selected = new Set();
  }

  async function removeSelected(history) {
    const games = history.filter((g) => selected.has(g.id));
    if (!games.length) return;
    if (!await confirmDialog(deleteGamesMessage(games, type.dealWord, type), { ok: 'Supprimer', danger: true })) return;
    try {
      const n = store.deleteGames(games.map((g) => g.id));
      toast(n === 1 ? `${capital(gameWord)} supprimée.` : `${plural(n, gameWord)} supprimées.`);
    } catch (err) {
      toast(err.message, 'error');
    }
    stopSorting();
    draw();
  }

  function gameSummary(g) {
    const own = type.homeText?.(g, store.playerName);
    if (own) {
      return h('div', { class: 'grow' },
        h('div', { class: 'item-title' }, own.title),
        h('div', { class: 'muted small' }, `${fmtDate(g.createdAt)} · ${own.detail}`));
    }
    return h('div', { class: 'grow' },
      h('div', { class: 'item-title' }, sidesOf(type, g.playerIds).map((s) => namer(g)(s.id)).join(', ')),
      h('div', { class: 'muted small' }, `${fmtDate(g.createdAt)} · ${plural(g.deals.length, type.dealWord)}`));
  }

  function gameStatus(g) {
    if (type.homeText) return h('span', { class: g.finishedAt ? 'winner' : 'badge' }, type.homeText(g, store.playerName).status);
    if (!g.finishedAt) return h('span', { class: 'badge' }, 'Non terminée');
    const { ranking } = computeGame(type, g);
    const winners = g.deals.length ? ranking.filter((r) => r.rank === 1).map((r) => namer(g)(r.id)) : [];
    return h('span', { class: 'winner' }, winners.length ? `1er : ${winners.join(', ')}` : 'Terminée');
  }

  const historyLink = (g) => h('a', {
    class: 'list-item', href: link(`/partie/${g.id}`),
    onclick: (e) => {
      if (g.finishedAt) return;
      e.preventDefault();
      store.setCurrentGame(g.id);
      go(link(`/partie/${g.id}`));
    },
  }, gameSummary(g), gameStatus(g));

  const historyCheck = (g) => h('label', { class: `list-item pick ${selected.has(g.id) ? 'on' : ''}` },
    h('input', {
      type: 'checkbox', checked: selected.has(g.id),
      onchange: (e) => {
        if (e.target.checked) selected.add(g.id); else selected.delete(g.id);
        e.target.closest('label').classList.toggle('on', e.target.checked);
        updateBar();
      },
    }),
    gameSummary(g), gameStatus(g));

  let bar = null;
  let lastHistory = [];
  const allPicked = () => lastHistory.length > 0 && selected.size === lastHistory.length;

  /** Met à jour les boutons du bas après une coche, sans redessiner la liste. */
  function updateBar() {
    if (!bar) return;
    const [toggle, remove] = bar.children;
    toggle.textContent = allPicked() ? 'Tout décocher' : 'Tout cocher';
    remove.textContent = selected.size ? `Supprimer (${selected.size})` : 'Supprimer';
    remove.disabled = selected.size === 0;
  }

  function draw() {
    const current = store.currentGame();
    const games = store.games();
    const history = games.filter((g) => g !== current);
    // Oublie les parties supprimées entre-temps (autre page de l'app).
    selected = new Set([...selected].filter((id) => history.some((g) => g.id === id)));
    if (!history.length) stopSorting();

    const currentCard = current && !sorting && (() => {
      const own = type.homeText?.(current, store.playerName);
      if (own) {
        return h('a', { class: 'card current', href: link(`/partie/${current.id}`) },
          h('div', { class: 'card-head' }, h('span', { class: 'badge live' }, 'En cours'), h('span', { class: 'item-title' }, own.title)),
          h('p', {}, own.detail),
          h('span', { class: 'btn primary block' }, `Reprendre la ${gameWord}`));
      }
      const { ranking } = computeGame(type, current);
      const filling = missingSheets(type, current).length > 0; // le classement n'a pas encore de sens
      return h('a', { class: 'card current', href: link(`/partie/${current.id}`) },
        h('div', { class: 'card-head' },
          h('span', { class: 'badge live' }, 'En cours'),
          h('span', { class: 'muted' }, filling ? progress(type, current) : plural(current.deals.length, type.dealWord))),
        !filling && h('ol', { class: 'mini-rank' },
          ranking.map((r) => h('li', { class: r.rank === 1 ? 'first' : '' },
            h('span', {}, namer(current)(r.id)),
            h('strong', { class: tone(r.total) }, scoreText(type, r.total))))),
        h('span', { class: 'btn primary block' }, `Reprendre la ${gameWord}`));
    })();

    bar = h('div', { class: 'sticky-action row' },
      h('button', {
        type: 'button', class: 'btn',
        onclick: () => {
          selected = allPicked() ? new Set() : new Set(history.map((g) => g.id));
          draw();
          bar.firstChild.focus();
        },
      }),
      h('button', { type: 'button', class: 'btn danger grow', onclick: () => removeSelected(history) }));
    lastHistory = history;
    updateBar();

    fill(root,
      header(type.name, { back: '#/', backLabel: 'Choisir un autre jeu' }),
      banner([games.length ? plural(games.length, gameWord) : `Aucune ${gameWord}`], currentCard),
      !sorting && h('a', { class: `btn ${current ? '' : 'primary'} block big`, href: link('/nouvelle') }, `+ Nouvelle ${gameWord}`),
      h('div', { class: 'section-head' },
        h('h2', {}, 'Historique'),
        history.length > 0 && h('button', {
          type: 'button', class: 'btn small ghost',
          onclick: () => {
            if (sorting) stopSorting(); else sorting = true;
            draw();
            root.querySelector('.section-head button')?.focus();
          },
        }, sorting ? 'Terminer' : 'Trier')),
      sorting && h('p', { class: 'hint' }, `Coche les ${gameWord}s à supprimer.`),
      history.length === 0
        ? h('p', { class: 'empty' }, games.length ? `Aucune autre ${gameWord}.` : `Aucune ${gameWord} pour l'instant. Lance la première !`)
        : h('ul', { class: 'list' }, history.map((g) => h('li', {}, sorting ? historyCheck(g) : historyLink(g)))),
      sorting && bar,
    );
  }

  draw();
  return root;
}
