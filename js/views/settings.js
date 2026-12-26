// Réglages d'une partie en cours (extension oubliée, score visé…) : le même écran qu'à la création.
import { h, header, toast, fill, parseWhole } from '../ui.js';
import { keepFocus, messagePage, targetField } from './dealform.js';

/** Une partie de ce jeu a-t-elle des réglages ? */
export const hasSettings = (type) => type.targetScore !== null || !!type.options;

/** Bouton de l'écran de partie, tant qu'elle est en cours. */
export const settingsLink = ({ type, link }, game) => !game.finishedAt && hasSettings(type)
  && h('a', { class: 'btn ghost block', style: 'margin-top:16px', href: link(`/partie/${game.id}/reglages`) }, 'Modifier les réglages');

/** Réglages changés sur l'écran. Les autres ne sont pas enregistrés : une autre page a pu les changer. */
export const changedSettings = (before, after) => Object.fromEntries(
  Object.entries(after).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key])));

export function settingsView({ type, store, go, link }, gameId) {
  const game = store.game(gameId);
  if (!game) throw new Error('Partie introuvable.');
  const back = link(`/partie/${gameId}`);
  if (game.finishedAt) return messagePage('Partie terminée', 'Cette partie est terminée : rouvre-la pour changer ses réglages.', back);
  if (!hasSettings(type)) return messagePage('Réglages', 'Ce jeu n\'a pas de réglages.', back);

  const hasTarget = type.targetScore !== null;
  const shown = JSON.parse(JSON.stringify(game.options ?? {})); // tels que l'écran les affiche en s'ouvrant
  const shownTarget = String(shown.target ?? type.targetScore ?? '');
  let targetText = shownTarget;
  let options = { ...shown };
  const root = h('section', { class: 'page' });

  function save() {
    const changes = { ...changedSettings(shown, options), ...(targetText !== shownTarget && { target: parseWhole(targetText) }) };
    try {
      if (Object.keys(changes).length) {
        store.updateOptions(gameId, changes);
        toast('Réglages modifiés.');
      }
      go(back);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  const draw = () => keepFocus(root, () => fill(root,
    header(`Réglages de la ${type.gameWord ?? 'partie'}`, { back }),
    hasTarget && targetField(targetText, (text) => { targetText = text; }),
    type.options?.view(options, (next, { redraw = true } = {}) => { options = next; if (redraw) draw(); },
      game.playerIds.map((id) => ({ id, name: store.playerName(id) })), game),
    game.deals.length > 0 && type.options?.changeHint && h('p', { class: 'hint' }, type.options.changeHint),
    h('div', { class: 'sticky-action' },
      h('button', { class: 'btn primary block big', type: 'button', onclick: save }, 'Enregistrer'))));

  draw();
  return root;
}
