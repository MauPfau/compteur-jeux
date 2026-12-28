// Service worker : met toute l'app en cache pour qu'elle marche sans réseau.
// Stratégie « réseau d'abord » : en ligne, on prend toujours la dernière version publiée
// (et on rafraîchit le cache) ; hors ligne, on sert la copie en cache.
// La liste ASSETS est vérifiée par scripts/check.mjs : tout fichier de l'app doit y être.
const CACHE = 'compteur-v28';
// L'adresse est partagée avec d'autres sites : on ne supprime que les anciens caches de cette app.
const isOldCache = (key) => key.startsWith('compteur-') && key !== CACHE;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg',
  './js/app.js',
  './js/games.js',
  './js/games/7wonders/deal.js',
  './js/games/7wonders/index.js',
  './js/games/7wonders/options.js',
  './js/games/7wonders/rules.js',
  './js/games/7wonders/scoring.js',
  './js/games/7wonders/stats.js',
  './js/games/7wonders/statsview.js',
  './js/games/7wondersduel/deal.js',
  './js/games/7wondersduel/index.js',
  './js/games/7wondersduel/options.js',
  './js/games/7wondersduel/result.js',
  './js/games/7wondersduel/rules.js',
  './js/games/7wondersduel/scoring.js',
  './js/games/7wondersduel/stats.js',
  './js/games/7wondersduel/statsview.js',
  './js/games/coinche/deal.js',
  './js/games/coinche/index.js',
  './js/games/coinche/rules.js',
  './js/games/coinche/scoring.js',
  './js/games/coinche/stats.js',
  './js/games/coinche/statsview.js',
  './js/games/echecs/board.js',
  './js/games/echecs/clock.js',
  './js/games/echecs/index.js',
  './js/games/echecs/leave.js',
  './js/games/echecs/options.js',
  './js/games/echecs/result.js',
  './js/games/echecs/rules.js',
  './js/games/echecs/state.js',
  './js/games/echecs/stats.js',
  './js/games/echecs/statsview.js',
  './js/games/echecs/tools.js',
  './js/games/echecs/touch.js',
  './js/games/harmonies/deal.js',
  './js/games/harmonies/entry.js',
  './js/games/harmonies/index.js',
  './js/games/harmonies/legacy.js',
  './js/games/harmonies/options.js',
  './js/games/harmonies/rules.js',
  './js/games/harmonies/scoring.js',
  './js/games/harmonies/sheetview.js',
  './js/games/harmonies/stats.js',
  './js/games/harmonies/statsview.js',
  './js/games/harmonies/symbols.js',
  './js/games/loupgarou/actions.js',
  './js/games/loupgarou/board.js',
  './js/games/loupgarou/day.js',
  './js/games/loupgarou/dayview.js',
  './js/games/loupgarou/index.js',
  './js/games/loupgarou/night.js',
  './js/games/loupgarou/nightview.js',
  './js/games/loupgarou/options.js',
  './js/games/loupgarou/pictos.js',
  './js/games/loupgarou/result.js',
  './js/games/loupgarou/roles.js',
  './js/games/loupgarou/rules.js',
  './js/games/loupgarou/state.js',
  './js/games/loupgarou/stats.js',
  './js/games/loupgarou/statsview.js',
  './js/games/loupgarou/texts.js',
  './js/games/loupgarou/tools.js',
  './js/games/loupgarou/tour.js',
  './js/games/magic/board.js',
  './js/games/magic/index.js',
  './js/games/magic/options.js',
  './js/games/magic/press.js',
  './js/games/magic/result.js',
  './js/games/magic/rules.js',
  './js/games/magic/seats.js',
  './js/games/magic/state.js',
  './js/games/magic/stats.js',
  './js/games/magic/statsview.js',
  './js/games/magic/tap.js',
  './js/games/magic/tools.js',
  './js/games/skullking/deal.js',
  './js/games/skullking/index.js',
  './js/games/skullking/rules.js',
  './js/games/skullking/scoring.js',
  './js/games/skullking/stats.js',
  './js/games/skullking/statsview.js',
  './js/games/tarot/deal.js',
  './js/games/tarot/dealer.js',
  './js/games/tarot/gamefacts.js',
  './js/games/tarot/gamefactsview.js',
  './js/games/tarot/generalstats.js',
  './js/games/tarot/generalview.js',
  './js/games/tarot/index.js',
  './js/games/tarot/marksheet.js',
  './js/games/tarot/marksheetview.js',
  './js/games/tarot/options.js',
  './js/games/tarot/positions.js',
  './js/games/tarot/rules.js',
  './js/games/tarot/scoring.js',
  './js/games/tarot/stats.js',
  './js/games/tarot/statsview.js',
  './js/games/uno/deal.js',
  './js/games/uno/index.js',
  './js/games/uno/rules.js',
  './js/games/uno/scoring.js',
  './js/games/uno/stats.js',
  './js/games/uno/statsview.js',
  './js/games/zombicide/campaign.js',
  './js/games/zombicide/data.js',
  './js/games/zombicide/deal.js',
  './js/games/zombicide/fields.js',
  './js/games/zombicide/index.js',
  './js/games/zombicide/member.js',
  './js/games/zombicide/options.js',
  './js/games/zombicide/report.js',
  './js/games/zombicide/rules.js',
  './js/games/zombicide/state.js',
  './js/games/zombicide/stats.js',
  './js/games/zombicide/statsview.js',
  './js/results.js',
  './js/routes.js',
  './js/sheetstats.js',
  './js/store.js',
  './js/ui.js',
  './js/views/about.js',
  './js/views/awake.js',
  './js/views/backup.js',
  './js/views/chart.js',
  './js/views/choice.js',
  './js/views/dealform.js',
  './js/views/game.js',
  './js/views/home.js',
  './js/views/newgame.js',
  './js/views/players.js',
  './js/views/settings.js',
  './js/views/sheet.js',
  './js/views/sheetstats.js',
];

// Sans 'reload', le navigateur peut rendre une copie de moins de 10 minutes (GitHub Pages) : le cache
// mélangerait alors l'ancienne et la nouvelle version, et l'app s'ouvrirait vide hors ligne.
const fresh = (url) => new Request(url, { cache: 'reload' });

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map(fresh))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter(isOldCache).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Au-delà de ce délai sans réponse du réseau (réseau faible), on sert la copie en cache.
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const network = fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    });
    network.catch(() => {});
    try {
      const res = await Promise.race([network, new Promise((r) => setTimeout(r, NETWORK_TIMEOUT_MS, null))]);
      if (res) return res;
    } catch {
      // hors ligne : on passe au cache
    }
    const hit = (await caches.match(req, { ignoreSearch: true }))
      || (req.mode === 'navigate' ? await caches.match('./') : null);
    return hit || network;
  })());
});
