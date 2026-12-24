// Point d'entrée : crée le magasin de données et affiche la vue qui correspond à l'adresse (#/...).
import { createStore, memoryStorage } from './store.js';
import { tarot } from './games/tarot/index.js';
import { h, toast, fill } from './ui.js';
import { homeView } from './views/home.js';
import { newGameView } from './views/newgame.js';
import { playersView } from './views/players.js';
import { gameView } from './views/game.js';
import { dealView } from './views/deal.js';
import { statsView } from './views/stats.js';
import { rulesView } from './views/rules.js';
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
const store = createStore(tarot, storage);
const app = document.getElementById('app');

const routes = [
  [/^\/$/, homeView],
  [/^\/nouvelle$/, newGameView],
  [/^\/joueurs$/, playersView],
  [/^\/partie\/([\w-]+)$/, gameView],
  [/^\/partie\/([\w-]+)\/donne(?:\/([\w-]+))?$/, dealView],
  [/^\/stats$/, statsView],
  [/^\/regles$/, rulesView],
  [/^\/sauvegarde$/, backupView],
];

const NAV = [
  ['#/', 'Parties', 'M4 5h16v14H4z M8 9h8 M8 13h5'],
  ['#/joueurs', 'Joueurs', 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 19c0-3 3-5 6-5s6 2 6 5 M16 11a2.5 2.5 0 1 0 0-5 M17 14c2 .5 4 2 4 5'],
  ['#/stats', 'Stats', 'M5 19V11 M12 19V5 M19 19v-6'],
  ['#/regles', 'Règles', 'M6 4h9l3 3v13H6z M9 10h6 M9 14h6'],
  ['#/sauvegarde', 'Sauvegarde', 'M12 4v11 M7 10l5 5 5-5 M5 20h14'],
];

function navBar(path) {
  const section = '#/' + (path.split('/')[1] || '');
  const active = section === '#/partie' || section === '#/nouvelle' ? '#/' : section;
  return h('nav', { class: 'tabbar', 'aria-label': 'Navigation principale' },
    NAV.map(([href, label, d]) => h('a', { href, class: href === active ? 'active' : '', 'aria-current': href === active ? 'page' : false },
      h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d })),
      h('span', {}, label))));
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function render({ keepScroll = false } = {}) {
  const y = window.scrollY;
  const path = location.hash.replace(/^#/, '') || '/';
  let view = null;
  let params = [];
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) { view = fn; params = m.slice(1); break; }
  }
  const ctx = { store, go, render };
  let content;
  try {
    content = view ? view(ctx, ...params) : notFound();
  } catch (e) {
    console.error(e);
    content = h('section', { class: 'page' }, h('p', { class: 'empty' }, `Erreur : ${e.message}`), h('a', { class: 'btn', href: '#/' }, 'Accueil'));
  }
  const showNav = !/\/donne/.test(path);
  fill(app, content, showNav && navBar(path));
  app.classList.toggle('with-nav', showNav);
  if (keepScroll) {
    window.scrollTo(0, y);
  } else {
    window.scrollTo(0, 0);
    document.querySelector('[autofocus]')?.focus();
  }
}

function notFound() {
  return h('section', { class: 'page' },
    h('p', { class: 'empty' }, 'Cette page n\'existe pas.'),
    h('a', { class: 'btn primary', href: '#/' }, 'Retour à l\'accueil'));
}

window.addEventListener('hashchange', () => render());

// Une autre page de l'app (onglet, app installée) a modifié les données : on se met à jour,
// sauf pendant une saisie de donne pour ne pas effacer ce qui est en cours.
window.addEventListener('storage', (e) => {
  if (e.key !== tarot.storageKey) return;
  if (store.sync() && !/\/donne/.test(location.hash)) render({ keepScroll: true });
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
