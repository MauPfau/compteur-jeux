// Outils de la pendule, et fin d'une partie d'échecs.
import { h, fill, ofName } from '../../ui.js';
import { removeGame } from '../../views/home.js';
import { EXTRA_MS, clockText, gameState } from './state.js';

const GUARD_MS = 1000; // le temps de voir la fenêtre « Temps écoulé », ouverte sous le doigt d'un joueur pressé

/** Boîte de dialogue ajoutée dans la page : elle disparaît avec elle. Un appui en dehors la ferme, sauf avec `keep`. */
export function openDialog(root, label, content, { keep = false } = {}) {
  const dlg = h('dialog', { class: 'dialog ech-dialog', 'aria-label': label }, content);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => {
    const r = dlg.getBoundingClientRect();
    if (!keep && e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dlg.close();
  });
  root.append(dlg);
  dlg.showModal();
  return dlg;
}

const button = (text, onclick, cls = 'block') => h('button', { type: 'button', class: `btn ${cls}`, onclick }, text);
const actions = (...content) => h('div', { class: 'row end ech-actions' }, content);

/** @param {(winnerId: string|null, how: string) => void} onEnd */
export function openFinish(root, game, name, onEnd) {
  const { whiteId, blackId } = gameState(game);
  const end = (winnerId, how, text) => button(text, () => { dlg.close(); onEnd(winnerId, how); });
  const dlg = openDialog(root, 'Terminer la partie', [
    h('h2', {}, 'Terminer la partie'),
    [whiteId, blackId].map((id) => [
      h('h3', {}, `${name(id)} gagne`),
      h('div', { class: 'ech-pair' }, end(id, 'mate', 'Par mat'), end(id, 'resign', 'Par abandon'))]),
    h('h3', {}, 'Partie nulle'),
    h('div', { class: 'ech-three' }, end(null, 'agreement', 'Accord'), end(null, 'stalemate', 'Pat'), end(null, 'other', 'Autre')),
    h('p', { class: 'hint' }, 'En cas d\'erreur, une partie terminée peut être rouverte.'),
    actions(button('Continuer la partie', () => dlg.close(), 'ghost')),
  ]);
}

/**
 * Le temps d'un joueur est écoulé : l'app ne voit pas l'échiquier, les joueurs décident.
 * Les choix ne répondent qu'après un instant : un appui destiné à la pendule ne doit rien décider.
 * @param {{onEnd: (winnerId: string|null, how: string) => void, onExtra: () => void}} choices
 */
export function openFlag(root, game, name, { onEnd, onExtra }) {
  const { flagId } = gameState(game);
  const winnerId = game.playerIds.find((id) => id !== flagId);
  const choose = (fn) => () => { dlg.close(); fn(); };
  const choices = [
    button(`${name(winnerId)} gagne au temps`, choose(() => onEnd(winnerId, 'time')), 'primary block'),
    button(`Nulle : ${name(winnerId)} n'a plus de quoi mater`, choose(() => onEnd(null, 'time'))),
    button(`Continuer, avec ${EXTRA_MS / 60000} minute de plus pour ${name(flagId)}`, choose(onExtra)),
  ];
  choices.forEach((b) => { b.disabled = true; });
  setTimeout(() => choices.forEach((b) => { b.disabled = false; }), GUARD_MS);
  const dlg = openDialog(root, 'Temps écoulé', [
    h('h2', {}, `Temps écoulé pour ${name(flagId)}`),
    h('div', { class: 'ech-stack' }, choices),
  ], { keep: true });
}

const STEPS = [[-60000, '−1 min'], [-10000, '−10 s'], [10000, '+10 s'], [60000, '+1 min']];

/** Corrige le temps des joueurs. @param {(changes: Record<string, number>) => void} onSave millisecondes par joueur */
export function openFix(root, game, name, onSave) {
  const { whiteId, blackId, remaining } = gameState(game);
  const changes = { [whiteId]: 0, [blackId]: 0 };
  const rows = [whiteId, blackId].map((id) => {
    const time = h('output', { class: 'ech-fix-time' });
    const buttons = STEPS.map(([n, text]) => button(text, () => { changes[id] += n; draw(); }, 'small'));
    buttons.forEach((b, i) => b.setAttribute('aria-label', `${name(id)} : ${STEPS[i][1]}`));
    const draw = () => {
      const left = remaining[id] + changes[id];
      time.textContent = clockText(left);
      buttons.forEach((b, i) => { b.disabled = STEPS[i][0] < 0 && left + STEPS[i][0] < 1000; });
    };
    draw();
    return h('div', { class: 'ech-fix' },
      h('div', { class: 'ech-fix-head' }, h('span', { class: 'item-title' }, name(id)), time),
      h('div', { class: 'ech-fix-steps' }, buttons));
  });
  const dlg = openDialog(root, 'Corriger les temps', [
    h('h2', {}, 'Corriger les temps'),
    rows,
    actions(
      button('Annuler', () => dlg.close(), 'ghost'),
      button('Enregistrer', () => { dlg.close(); onSave(changes); }, 'primary')),
  ]);
}

/**
 * Menu des outils ; la pendule est déjà en pause.
 * @param {{root: HTMLElement, undo: () => void, fix: () => void, flip: () => void, finish: () => void}} board
 */
export function openTools(ctx, gameId, { root, undo, fix, flip, finish }) {
  const { store, link } = ctx;
  const game = store.game(gameId);
  const last = game.deals.findLast((d) => d.kind === 'move');
  const then = (fn) => () => { dlg.close(); fn(); };
  const undoButton = button(last ? `Annuler l'appui ${ofName(store.playerName(last.playerId))}` : 'Aucun appui à annuler', then(undo));
  undoButton.disabled = !last;
  const body = h('div', {});
  const dlg = openDialog(root, 'Outils', body);
  fill(body,
    h('h2', {}, 'Outils'),
    h('div', { class: 'ech-stack' },
      undoButton,
      button('Corriger les temps', then(fix)),
      h('a', { class: 'btn block', href: link(`/partie/${gameId}/reglages`) }, 'Modifier la cadence'),
      button('Retourner l\'écran', then(flip)),
      button('Terminer la partie', then(finish)),
      h('a', { class: 'btn block', href: link('/') }, 'Quitter l\'écran (la partie est gardée)'),
      button('Supprimer cette partie', () => removeGame(ctx, game), 'ghost block danger-text')),
    actions(button('Fermer', () => dlg.close(), 'primary')));
}
