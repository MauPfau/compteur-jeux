// Jeux à feuilles de score : écran de la partie (une ligne par catégorie, une colonne par joueur),
// départage des ex æquo, et ouverture de la feuille d'un joueur.
import { h, header, fmt, ofName, parseWhole, toast, confirmDialog, capital } from '../ui.js';
import { missingSheets, nameList, openTie, topTie } from '../results.js';
import { messagePage } from './dealform.js';

/** Avancement de la saisie : feuilles remplies, ou ce que compte le jeu. */
const steps = (type, game) => type.sheet.progress?.(game) ?? {
  label: `${capital(type.dealWord)}s remplies`, done: game.playerIds.length - missingSheets(type, game).length, total: game.playerIds.length,
};

/** « Feuilles remplies : 2 sur 3 ». */
export function progress(type, game) {
  const { label, done, total } = steps(type, game);
  return `${label} : ${done} sur ${total}`;
}

/** « Égalité entre Anne et Bob. Pièces : Anne 4, Bob 6. Le plus grand nombre l'emporte. » entries : [nom, valeur][]. */
export function tieText(label, entries) {
  const best = Math.max(...entries.map(([, value]) => value));
  const winners = entries.filter(([, value]) => value === best).map(([name]) => name);
  const list = entries.map(([name, value]) => `${name} ${value}`).join(', ');
  let outcome = 'Le plus grand nombre l\'emporte.';
  if (winners.length === entries.length) outcome = 'La victoire est partagée.';
  else if (winners.length > 1) outcome = `${nameList(winners)} se partagent la victoire.`;
  return `Égalité entre ${nameList(entries.map(([name]) => name))}. ${label} : ${list}. ${outcome}`;
}

/**
 * Écran d'une partie à feuilles : `top` est posé à cheval sur l'en-tête, `content` vient dessous.
 * @param {object} result résultat de computeGame
 * @param {{standings: () => Node, finish: () => void, attempt: (fn: () => void) => void}} parts
 *   morceaux et actions communs, fournis par l'écran de partie
 */
export function sheetBoard({ type, store, render, link }, game, { deals, totals }, { standings, finish, attempt }) {
  const name = store.playerName;
  const finished = !!game.finishedAt;
  const missing = missingSheets(type, game);
  const sheets = new Map(deals.map(({ deal, result }) => [deal.playerId, result]));
  const href = (id) => link(`/partie/${game.id}/donne/${id}`);
  const points = (n) => (n == null ? '—' : fmt(n));

  function table() {
    if (type.sheet.view) return type.sheet.view({ game, deals, name, href: finished ? null : href });
    const column = (id) => (finished ? {} : { onclick: () => { globalThis.location.hash = href(id); } });
    return h('div', { class: 'score-wrap' },
      h('table', { class: `scores sheets ${game.playerIds.length > 4 ? 'many' : ''}`, style: `--players:${game.playerIds.length}` },
        h('caption', { class: 'sr-only' }, 'Points par ligne et par joueur.'),
        h('thead', {}, h('tr', {},
          h('th', { scope: 'col' }, h('span', { class: 'sr-only' }, 'Ligne')),
          game.playerIds.map((id) => h('th', { scope: 'col', title: name(id), ...column(id) }, name(id))))),
        h('tbody', {}, type.sheet.rows(game.options).map(({ key, label }) => h('tr', {},
          h('th', { scope: 'row' }, label),
          game.playerIds.map((id) => h('td', column(id), points(sheets.get(id)?.parts[key])))))),
        h('tfoot', {}, h('tr', {},
          h('td', {}, 'Total'),
          game.playerIds.map((id) => h('td', column(id), sheets.get(id) ? fmt(totals[id]) : '—'))))));
  }

  function tie() {
    const tied = topTie(type, game);
    if (!tied.length) return null;
    const { label, question, value, apply } = type.tieBreak;
    const values = new Map(tied.map((id) => [id, value(game.deals.find((d) => d.playerId === id))]));
    const open = openTie(type, game).length > 0;
    const message = open ? `Égalité entre ${nameList(tied.map(name))}.` : tieText(label, tied.map((id) => [name(id), values.get(id)]));
    if (finished || !apply) return h('p', { class: 'hint' }, open ? `${message} La victoire est partagée.` : message);

    const inputs = tied.map((id) => h('input', {
      id: `tie-${id}`, type: 'text', inputmode: 'numeric', autocomplete: 'off', value: values.get(id) ?? '',
    }));
    const save = (e) => {
      e.preventDefault();
      const numbers = inputs.map((input) => parseWhole(input.value));
      if (numbers.some(Number.isNaN)) {
        toast('Indique un nombre pour chaque joueur.', 'error');
        return;
      }
      attempt(() => {
        store.setTieBreak(game.id, Object.fromEntries(tied.map((id, i) => [id, numbers[i]])));
        render({ keepScroll: true });
      });
    };
    return h('form', { class: 'card current', onsubmit: save },
      h('p', { class: 'item-title', role: 'status' }, message),
      open && h('p', {}, question),
      tied.map((id, i) => h('div', { class: 'counter-row' }, h('label', { for: `tie-${id}` }, name(id)), inputs[i])),
      h('button', { class: `btn block ${open ? 'primary' : ''}`, type: 'submit' }, open ? 'Départager' : 'Corriger le départage'));
  }

  function actions() {
    if (finished) return null;
    const end = () => h('button', { class: `btn block big ${openTie(type, game).length ? '' : 'primary'}`, type: 'button', onclick: finish }, 'Terminer la partie');
    if (type.sheet.resume) {
      return h('div', { class: 'sticky-action' }, missing.length
        ? h('a', { class: 'btn primary block big', href: link(`/partie/${game.id}/donne`) }, type.sheet.resume(game))
        : end());
    }
    const filled = game.playerIds.filter((id) => sheets.has(id));
    return [
      h('div', { class: 'sticky-action' }, missing.length
        ? h('a', { class: 'btn primary block big', href: href(missing[0]) }, `Remplir la feuille ${ofName(name(missing[0]))}`)
        : end()),
      (filled.length > 0 || missing.length > 1) && h('div', { class: 'sheet-links' },
        missing.slice(1).map((id) => h('a', { class: 'btn', href: href(id) }, `${name(id)} : remplir`)),
        filled.map((id) => h('a', { class: 'btn', href: href(id) }, `${name(id)} : corriger`))),
    ];
  }

  const { done, total } = steps(type, game);
  const filling = () => h('div', { class: 'card' },
    h('p', { class: 'item-title', role: 'status' }, `${progress(type, game)}.`),
    h('div', { class: 'meter', 'aria-hidden': 'true' }, h('span', { style: `width:${(100 * done) / total}%` })));
  return {
    top: missing.length ? filling() : standings(),
    content: [!missing.length && tie(), table(), actions()],
  };
}

/**
 * Retrouve la feuille d'un joueur, remplie ou non. Sans `playerId`, la première qui manque.
 * `locked` : page à afficher s'il n'y a rien à saisir, sinon null.
 */
export function openSheet({ type, store, link }, gameId, playerId) {
  const game = store.game(gameId);
  if (!game) throw new Error('Partie introuvable.');
  const back = link(`/partie/${gameId}`);
  const id = playerId ?? missingSheets(type, game)[0];
  let locked = null;
  if (game.finishedAt) locked = messagePage('Partie terminée', 'Cette partie est terminée : rouvre-la pour corriger une feuille.', back);
  else if (!id) locked = messagePage('Feuilles remplies', 'Toutes les feuilles sont déjà remplies.', back);
  else if (!game.playerIds.includes(id)) throw new Error('Joueur introuvable.');
  return { game, playerId: id, existing: game.deals.find((d) => d.playerId === id) ?? null, back, locked };
}

/** Efface une feuille après confirmation, puis revient à la partie. */
export async function removeSheet({ store, go, link }, game, existing) {
  const ok = await confirmDialog(`Effacer la feuille ${ofName(store.playerName(existing.playerId))} ? Il faudra la remplir de nouveau.`, { ok: 'Effacer', danger: true });
  if (!ok) return;
  try {
    store.deleteDeal(game.id, existing.id);
    toast('Feuille effacée.');
  } catch (err) {
    toast(err.message, 'error');
  }
  go(link(`/partie/${game.id}`));
}
