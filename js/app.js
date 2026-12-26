// Point d'entrée : affiche la vue qui correspond à l'adresse, avec les données du jeu ouvert.
import { createStore, memoryStorage } from './store.js';
import { GAMES } from './games.js';
import { parseRoute } from './routes.js';
import { h, toast, fill, emblemUrl } from './ui.js';
import { choiceView } from './views/choice.js';
import { homeView } from './views/home.js';
import { newGameView } from './views/newgame.js';
import { playersView } from './views/players.js';
import { gameView } from './views/game.js';
import { settingsView } from './views/settings.js';
import { backupView } from './views/backup.js';

function openStorage() {
  try {
    const t = '__test__';
    localStorage.setItem(t, t);
    localStorage.removeItem(t);
    return { storage: localStorage, persistent: true };
  } catch {
    return { storage: memoryStorage(), persistent: false };
  }
}

const { storage, persistent } = openStorage();

// Un magasin de données par jeu, ouvert à la première demande.
const stores = new Map();
function storeOf(type) {
  if (!stores.has(type.id)) stores.set(type.id, createStore(type, storage));
  return stores.get(type.id);
}

const app = document.getElementById('app');

// Pages d'un jeu (après #/<jeu>). Chaque entrée rend la vue à afficher pour ce type de jeu.
const routes = [
  [/^\/$/, () => homeView],
  [/^\/nouvelle$/, () => newGameView],
  [/^\/joueurs$/, () => playersView],
  [/^\/partie\/([\w-]+)$/, (type) => type.gameView ?? gameView],
  [/^\/partie\/([\w-]+)\/donne(?:\/([\w-]+))?$/, (type) => type.dealView],
  [/^\/partie\/([\w-]+)\/reglages$/, () => settingsView],
  [/^\/stats$/, (type) => type.statsView],
  [/^\/regles$/, (type) => type.rulesView],
  [/^\/sauvegarde$/, () => backupView],
];

const NAV = [
  ['/', 'Parties', 'M4 5h16v14H4z M8 9h8 M8 13h5'],
  ['/joueurs', 'Joueurs', 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 19c0-3 3-5 6-5s6 2 6 5 M16 11a2.5 2.5 0 1 0 0-5 M17 14c2 .5 4 2 4 5'],
  ['/stats', 'Stats', 'M5 19V11 M12 19V5 M19 19v-6'],
  ['/regles', 'Règles', 'M6 4h9l3 3v13H6z M9 10h6 M9 14h6'],
  ['/sauvegarde', 'Sauvegarde', 'M12 4v11 M7 10l5 5 5-5 M5 20h14'],
];

function navBar(path, link) {
  const section = '/' + path.split('/')[1];
  const active = section === '/partie' || section === '/nouvelle' ? '/' : section;
  return h('nav', { class: 'tabbar', 'aria-label': 'Navigation principale' },
    NAV.map(([page, label, d]) => h('a', { href: link(page), class: page === active ? 'active' : '', 'aria-current': page === active ? 'page' : false },
      h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d })),
      h('span', {}, label))));
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

const currentRoute = () => parseRoute(location.hash, GAMES.map((g) => g.id));

function gamePage(type, path) {
  const link = (p) => `#/${type.id}${p === '/' ? '' : p}`;
  const ctx = { type, store: storeOf(type), go, render, link };
  let content = null;
  for (const [re, viewOf] of routes) {
    const m = path.match(re);
    if (!m) continue;
    try {
      content = viewOf(type)(ctx, ...m.slice(1));
    } catch (e) {
      console.error(e);
      content = h('section', { class: 'page' }, h('p', { class: 'empty' }, `Erreur : ${e.message}`), h('a', { class: 'btn', href: link('/') }, 'Accueil'));
    }
    break;
  }
  // Une page peut demander tout l'écran (classe no-nav).
  const bare = isEntryPath(path) || content?.classList.contains('no-nav');
  return { content: content || notFound(link('/')), nav: !bare && navBar(path, link) };
}

// Pendant la saisie d'une donne ou des réglages : pas d'onglets, et pas de mise à jour qui effacerait la saisie.
const isEntryPath = (path) => /^\/partie\/[^/]+\/(donne|reglages)/.test(path);

/** Habille l'app aux couleurs du jeu ouvert, barre d'état du téléphone comprise. */
function dress(type) {
  const page = document.documentElement;
  if (type) {
    page.dataset.game = type.id;
    page.style.setProperty('--emblem', emblemUrl(type));
  } else {
    delete page.dataset.game;
    page.style.removeProperty('--emblem');
  }
  const color = getComputedStyle(page).getPropertyValue(type ? '--game' : '--bg').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => { meta.content = color; });
}
const openType = (route) => (route.page === 'game' ? GAMES.find((g) => g.id === route.gameId) : null);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => dress(openType(currentRoute())));

function render({ keepScroll = false } = {}) {
  const y = window.scrollY;
  const route = currentRoute();
  if (route.page === 'redirect') {
    location.replace(route.to);
    return;
  }
  let content;
  let nav = false;
  const type = openType(route);
  dress(type);
  if (type) ({ content, nav } = gamePage(type, route.path));
  else content = route.page === 'choice' ? choiceView({ games: GAMES, storeOf }) : notFound('#/');
  fill(app, content, nav);
  app.classList.toggle('with-nav', !!nav);
  if (keepScroll) {
    window.scrollTo(0, y);
  } else {
    window.scrollTo(0, 0);
    document.querySelector('[autofocus]')?.focus();
  }
}

function notFound(home) {
  return h('section', { class: 'page' },
    h('p', { class: 'empty' }, 'Cette page n\'existe pas.'),
    h('a', { class: 'btn primary', href: home }, 'Retour à l\'accueil'));
}

window.addEventListener('hashchange', () => render());

// Une autre page de l'app (onglet, app installée) a modifié les données : on se met à jour,
// sauf pendant une saisie pour ne pas effacer ce qui est en cours.
window.addEventListener('storage', (e) => {
  const type = GAMES.find((g) => g.storageKey === e.key);
  if (!type || !storeOf(type).sync()) return;
  const route = currentRoute();
  const shown = route.page === 'choice' || (route.page === 'game' && route.gameId === type.id && !isEntryPath(route.path));
  if (shown) render({ keepScroll: true });
});
render();

if (!persistent) {
  toast('Le navigateur refuse l\'enregistrement : les scores seront perdus en fermant la page.', 'error');
}

// App installable et hors ligne : le service worker met tous les fichiers en cache.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service worker non installé :', e));
  });
}
