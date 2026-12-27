// Partie d'échecs en cours : le téléphone est posé à côté de l'échiquier, une moitié tournée vers chaque joueur.
import { fill, h, ofName, plural, toast } from '../../ui.js';
import { keepAwake } from '../../views/awake.js';
import { createClock } from './clock.js';
import { EXTRA_MS, LOW_MS, clockText, gameState } from './state.js';
import { resultView } from './result.js';
import { openFinish, openFix, openFlag, openTools } from './tools.js';
import { touchable } from './touch.js';

const REFRESH_MS = 50;
const flipped = new Set(); // parties affichées avec les Blancs en haut, jusqu'à la fermeture de l'app

export function boardView(ctx, gameId) {
  const { store } = ctx;
  const game = () => store.game(gameId);
  if (!game()) throw new Error('Partie introuvable.');
  if (game().finishedAt) {
    // Revanche : les couleurs changent, pas les places. L'écran se retourne donc avec elles.
    return resultView(ctx, game(), (nextId) => { if (!flipped.has(gameId)) flipped.add(nextId); });
  }
  const name = store.playerName;
  const { whiteId, blackId } = gameState(game());
  const clock = createClock(store, gameId);
  const root = h('section', { class: 'ech no-nav', oncontextmenu: (e) => e.preventDefault() });

  // Une autre page a pu modifier, terminer ou supprimer la partie : on le dit et on se remet à jour.
  function attempt(fn) {
    try {
      fn();
    } catch (err) {
      toast(err.message, 'error');
      ctx.render();
    }
  }

  const end = (winnerId, how) => attempt(() => {
    store.addDeal(gameId, { kind: 'result', winnerId, how });
    store.finishGame(gameId);
    ctx.render();
  });
  const adjust = (changes) => attempt(() => {
    for (const [playerId, n] of Object.entries(changes)) if (n) store.addDeal(gameId, { kind: 'adjust', playerId, n });
    update();
  });
  const showFlag = () => openFlag(root, game(), name, { onEnd: end, onExtra: () => adjust({ [gameState(game()).flagId]: EXTRA_MS }) });

  function flag() {
    navigator.vibrate?.([300, 150, 300]);
    update();
    showFlag();
  }

  function half(id, colour, label) {
    const time = h('span', { class: 'ech-clock' });
    const moves = h('span', { class: 'ech-moves' });
    const hint = h('span', { class: 'ech-hint' });
    const el = touchable(h('button', { type: 'button', class: `ech-half ${colour}` },
      h('span', { class: 'ech-side' }, h('span', { class: `ech-disc ${colour}` }), label),
      h('span', { class: 'ech-name' }, name(id)),
      time, moves, hint), () => attempt(() => {
      const done = clock.press(id);
      if (done === 'flag') flag();
      else if (done) update();
    }));

    function tick() {
      const left = clock.remaining(id);
      const text = clockText(left);
      if (time.textContent !== text) time.textContent = text;
      el.classList.toggle('low', left < LOW_MS);
    }
    function draw(state) {
      const mine = state.turnId === id;
      const running = clock.running();
      el.classList.toggle('on', running && mine);
      moves.textContent = plural(state.moves[id], 'coup');
      if (!running && !state.started) hint.textContent = colour === 'black' ? 'Touche ici pour lancer la pendule' : 'Tu commences';
      else if (!mine) hint.textContent = '';
      else if (state.flagId) hint.textContent = 'Temps écoulé';
      else hint.textContent = running ? 'Touche après ton coup' : 'En pause, à toi de jouer';
      tick();
    }
    return { el, tick, draw };
  }
  const halves = [half(blackId, 'black', 'Noirs'), half(whiteId, 'white', 'Blancs')];

  const pause = () => attempt(() => { clock.pause(); update(); });
  function toggle() {
    if (clock.running()) pause();
    else if (gameState(game()).flagId) showFlag();
    else attempt(() => { clock.start(); update(); });
  }
  const undo = () => attempt(() => {
    const id = clock.undo();
    if (id) toast(`Appui ${ofName(name(id))} annulé.`);
    update();
  });
  const flip = () => {
    if (!flipped.delete(gameId)) flipped.add(gameId);
    root.classList.toggle('flipped', flipped.has(gameId));
  };
  function tools() {
    pause();
    if (!root.isConnected) return; // la partie a changé ailleurs : la page vient d'être refaite
    openTools(ctx, gameId, {
      root, undo, flip, fix: () => openFix(root, game(), name, adjust), finish: () => openFinish(root, game(), name, end),
    });
  }

  const pauseButton = h('button', { type: 'button', class: 'btn', onclick: toggle });
  const bar = h('div', { class: 'ech-bar' }, pauseButton, h('button', { type: 'button', class: 'btn', onclick: tools }, 'Outils'));

  function update() {
    const state = gameState(game());
    const running = clock.running();
    halves.forEach((side) => side.draw(state));
    pauseButton.disabled = !running && !state.started;
    pauseButton.textContent = running || !state.started ? 'Pause' : state.flagId ? 'Temps écoulé' : 'Reprendre';
    pauseButton.classList.toggle('ech-resume', !running && state.started);
  }

  // Tant que l'écran est affiché : le temps descend, et l'app passée derrière une autre met la pendule en pause.
  function live() {
    const timer = setInterval(() => {
      if (!clock.running() || !root.isConnected) return;
      attempt(() => { if (clock.tick()) flag(); else halves.forEach((side) => side.tick()); });
    }, REFRESH_MS);
    const hidden = () => { if (document.visibilityState === 'hidden' && clock.running()) pause(); };
    const closing = () => { if (clock.running()) pause(); };
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', closing);
    const leaving = new MutationObserver(() => {
      if (root.isConnected) return;
      leaving.disconnect();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', closing);
      if (!clock.running()) return;
      // Écran quitté en marche : la réflexion compte, et la page qui vient de s'afficher doit la montrer.
      try {
        clock.pause();
      } catch (err) {
        toast(err.message, 'error');
      }
      ctx.render();
    });
    leaving.observe(root.parentNode, { childList: true });
  }

  root.classList.toggle('flipped', flipped.has(gameId));
  fill(root, halves[0].el, bar, halves[1].el);
  update();
  queueMicrotask(() => { // une fois la page affichée par l'app
    if (!root.isConnected) return;
    keepAwake(root);
    live();
  });
  return root;
}
