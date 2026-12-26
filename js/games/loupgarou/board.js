// Écran d'une partie en cours : choisit l'étape à montrer, et porte ce qui est toujours là (masquer, outils, annuler).
import { h, fill, toast } from '../../ui.js';
import { keepFocus, problemBox } from '../../views/dealform.js';
import { keepAwake } from '../../views/awake.js';
import { dawnView, nightView } from './nightview.js';
import { dayView } from './dayview.js';
import { nextStep } from './night.js';
import { resultView } from './result.js';
import { gameState } from './state.js';
import { describeAction, phaseText } from './texts.js';
import { setupView, tourView } from './tour.js';
import { createGate, longPress, openTools } from './tools.js';

// Partie masquée. Gardé hors de l'écran : une mise à jour venue d'une autre page ne la démasque pas.
let hiddenGame = null;

/** Notes et corrections ne changent pas d'étape : ce qui est en train d'être choisi reste à l'écran. */
const stageKey = ({ deals }) => deals.filter((d) => d.kind !== 'note' && d.kind !== 'fix').length;

function viewOf(state) {
  if (state.phase === 'roles') return tourView;
  if (state.phase === 'setup') return setupView;
  if (state.phase === 'day') return dayView;
  return nextStep(state) ? nightView : dawnView;
}

/**
 * Chaque vue reçoit `screen` et rend `{ body, note, next, extra, back }` : le contenu, l'effet du choix en cours
 * (collé aux boutons, donc toujours visible), puis les boutons du bas. `back` remplace « Défaire » tant qu'un choix est ouvert.
 * `screen.ui` garde ce qui est choisi à cette étape ; il repart vide à la suivante.
 */
export function boardView(ctx, gameId) {
  const { store } = ctx;
  const game = () => store.game(gameId);
  if (!game()) throw new Error('Partie introuvable.');
  if (game().finishedAt) return resultView(ctx, game());

  const name = store.playerName;
  const gate = createGate();
  const main = h('div', { class: 'lg-main' });
  const root = h('section', { class: 'page no-nav lg' }, main);
  const screen = { ctx, root, name, act, undo, redraw: draw, gate, ui: {}, game: null, state: null };
  let stage = null;

  /** Une autre page a changé la partie : on repart de ce qu'elle a enregistré. Rend true si c'est le cas. */
  function isStale() {
    if (!store.sync()) return false;
    toast('La partie a changé dans une autre page.', 'error');
    ctx.render();
    return true;
  }

  /** Enregistre une action et montre la suite. Rend false si elle est refusée. */
  function act(action) {
    if (isStale()) return false;
    try {
      store.addDeal(gameId, action);
    } catch (err) {
      toast(err.message, 'error');
      ctx.render();
      return false;
    }
    draw();
    return true;
  }

  function undo() {
    if (isStale()) return;
    const last = game().deals.at(-1);
    if (!last) return;
    const what = describeAction(last, game(), name);
    try {
      store.deleteDeal(gameId, last.id);
      toast(`Action retirée : ${what}`);
    } catch (err) {
      toast(err.message, 'error');
    }
    draw();
  }

  function hide(on) {
    hiddenGame = on ? gameId : null;
    if (on) document.querySelectorAll('.toast').forEach((el) => el.remove()); // un message peut citer un rôle
    draw();
  }
  const cover = () => longPress(h('button', {
    type: 'button', class: 'lg-cover', 'aria-label': 'Écran masqué. Maintenir pour revenir.', onclick: () => toast('Maintiens l\'appui pour revenir.'),
  }, 'Loup-Garou'), () => hide(false));

  const barButton = ({ label, onclick, disabled, problem }, cls) => h('button', {
    type: 'button', class: `btn ${cls}`, disabled, 'data-key': `bar-${cls}`,
    onclick: () => {
      if (!gate.open()) return; // second appui d'un double appui : l'étape vient de changer
      const text = problem?.();
      if (text) fill(root.querySelector('.problem'), text);
      else onclick();
    },
  }, label);

  function draw() {
    const g = game();
    if (!g || g.finishedAt) {
      ctx.render();
      return;
    }
    Object.assign(screen, { game: g, state: gameState(g) });
    const { state } = screen;
    const changed = stage !== stageKey(g);
    if (changed) {
      stage = stageKey(g);
      screen.ui = {};
      gate.arm();
    }
    root.classList.toggle('lg-night', state.phase === 'night');
    if (hiddenGame === gameId) {
      root.querySelectorAll('dialog').forEach((dlg) => dlg.close());
      fill(main, cover());
      return;
    }
    const { body, note, next, extra, back } = viewOf(state)(screen);
    keepFocus(main, () => fill(main,
      h('header', { class: 'topbar lg-bar' },
        h('h1', {}, phaseText(state)),
        h('button', { type: 'button', class: 'btn small', onclick: () => hide(true) }, 'Masquer'),
        h('button', { type: 'button', class: 'btn small', onclick: () => openTools(screen) }, 'Outils')),
      body,
      h('div', { class: 'sticky-action' },
        note && h('div', { class: 'lg-effect', role: 'status' }, note),
        problemBox(''),
        h('div', { class: 'row' },
          back ? barButton(back, 'small') : h('button', { type: 'button', class: 'btn small lg-undo', disabled: !g.deals.length, onclick: undo }, 'Défaire'),
          extra && barButton(extra, 'small lg-extra'),
          next && barButton(next, next.quiet ? 'grow' : 'primary grow')))));
    if (changed && root.isConnected) window.scrollTo(0, 0);
  }

  draw();
  queueMicrotask(() => keepAwake(root)); // une fois la page affichée par l'app
  return root;
}
