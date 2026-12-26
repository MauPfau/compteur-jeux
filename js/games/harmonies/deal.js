// Décompte d'Harmonies : une catégorie par écran, pour toute la table.
import { h, header, fill, fmt, toast } from '../../ui.js';
import { messagePage, problemBox } from '../../views/dealform.js';
import { isBoxValid, mergeCategory, readBox, readCategory } from './entry.js';
import { CARD_KEYS, emptySheet, nextCategory, rows, sum, toPoints, valueOf, withValue } from './scoring.js';
import { symbol } from './symbols.js';

/**
 * @param {string} [askedKey] catégorie à corriger ; sinon, les catégories qui restent à compter se suivent
 */
export function dealView({ store, go, link, render }, gameId, askedKey) {
  const start = store.game(gameId);
  if (!start) throw new Error('Partie introuvable.');
  const back = link(`/partie/${gameId}`);
  if (start.finishedAt) return messagePage('Partie terminée', 'Cette partie est terminée : rouvre-la pour corriger une case.', back);

  const categories = rows(start.options);
  const keys = categories.map(({ key }) => key);
  const correcting = keys.includes(askedKey);
  const root = h('section', { class: 'page no-nav' });
  const problemLine = problemBox();
  let key = correcting ? askedKey : nextCategory(start) ?? keys[0];
  let typed; // par joueur : le texte d'une case, ou une liste de textes pour les cartes
  let shown; // la même chose, telle que l'écran l'a affichée en s'ouvrant
  let left = false; // écran quitté, déjà enregistré

  const isCards = () => CARD_KEYS.includes(key);
  const labelOf = (k) => categories.find((c) => c.key === k).label;
  const sheetOf = (game, id) => {
    const deal = game.deals.find((d) => d.playerId === id);
    return deal ? toPoints(deal, game.options) : emptySheet(id);
  };

  function open(nextKey) {
    key = nextKey;
    const game = store.game(gameId);
    typed = new Map(game.playerIds.map((id) => {
      const value = valueOf(sheetOf(game, id), key);
      if (isCards()) return [id, value?.length ? value.map(String) : ['']];
      return [id, value === null ? '' : String(value)];
    }));
    shown = new Map([...typed].map(([id, texts]) => [id, Array.isArray(texts) ? [...texts] : texts]));
    problemLine.textContent = '';
  }

  /** Enregistre l'écran s'il a changé, et dit s'il l'a fait. Lève une erreur, sans rien enregistrer, si une case est refusée. */
  function save(validated) {
    const game = store.game(gameId);
    if (!game) throw new Error('Partie introuvable.');
    for (const id of game.playerIds) {
      try {
        readCategory(key, typed.get(id), validated);
      } catch (err) {
        throw new Error(`${err.message} (${store.playerName(id)}).`);
      }
    }
    const merged = (sheet, id) => {
      const current = valueOf(sheet, key);
      return { current, value: mergeCategory(key, { shown: shown.get(id), typed: typed.get(id), current, validated }) };
    };
    const changed = game.playerIds.some((id) => {
      const { current, value } = merged(sheetOf(game, id), id);
      return JSON.stringify(current) !== JSON.stringify(value);
    });
    if (!changed) return false;
    // Recalculé sur les feuilles relues à l'instant : une autre page a pu les changer.
    store.updateSheets(gameId, (stored, id) => {
      const sheet = stored ? toPoints(stored, game.options) : emptySheet(id);
      return withValue(sheet, key, merged(sheet, id).value);
    });
    return true;
  }

  /** Enregistre puis continue ; sinon explique le problème et reste sur l'écran. */
  function attempt(validated, then) {
    try {
      save(validated);
    } catch (err) {
      problemLine.textContent = err.message;
      const boxes = [...root.querySelectorAll('input')];
      for (const box of boxes) box.setAttribute('aria-invalid', isBoxValid(key, box.value) ? 'false' : 'true');
      boxes.find((box) => box.getAttribute('aria-invalid') === 'true')?.focus();
      return false;
    }
    then();
    return true;
  }

  function show(nextKey) {
    open(nextKey);
    draw();
    globalThis.scrollTo(0, 0);
    root.querySelector('input').focus({ preventScroll: true });
  }
  const toSheet = () => attempt(true, () => { left = true; go(back); });

  // Flèche ou bouton retour du téléphone : js/app.js a déjà affiché la page suivante, qu'il faut redessiner avec les points enregistrés.
  globalThis.addEventListener('hashchange', () => {
    if (left) return;
    try {
      if (save(false)) render();
    } catch (err) {
      toast(`${err.message} Cet écran n'a pas été enregistré.`, 'error');
    }
  }, { once: true });

  function box(id, value, label, onInput, attrs = {}) {
    return h('input', {
      type: 'text', inputmode: 'numeric', autocomplete: 'off', enterkeyhint: 'next', value, 'aria-label': `${store.playerName(id)}, ${label}`, ...attrs,
      oninput: (e) => { onInput(e.target.value); e.target.removeAttribute('aria-invalid'); problemLine.textContent = ''; },
      onkeydown: (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const boxes = [...root.querySelectorAll('input')];
        (boxes[boxes.indexOf(e.target) + 1] ?? root.querySelector('.btn.primary')).focus();
      },
    });
  }

  const pointsRow = (id, i) => h('div', { class: 'counter-row' },
    h('span', { class: 'item-title' }, store.playerName(id)),
    box(id, typed.get(id), labelOf(key), (text) => typed.set(id, text), { autofocus: i === 0 }));

  function cardsRow(id, i) {
    const cards = typed.get(id);
    const word = key === 'animals' ? 'carte' : 'sanctuaire';
    const total = h('strong', { class: 'sheet-points' });
    const refresh = () => {
      const values = cards.map(readBox);
      total.textContent = values.every((n) => n === null) ? '' : values.some(Number.isNaN) ? '—' : fmt(sum(values));
    };
    refresh();
    return h('div', { class: 'card', role: 'group', 'aria-label': store.playerName(id) },
      h('div', { class: 'card-head' }, h('span', { class: 'item-title' }, store.playerName(id)), total),
      h('div', { class: 'card-boxes' },
        cards.map((text, n) => box(id, text, `${word} ${n + 1}`, (next) => { cards[n] = next; refresh(); }, { autofocus: i === 0 && n === 0 })),
        h('button', {
          type: 'button', class: 'btn', 'aria-label': `Ajouter ${key === 'animals' ? 'une carte' : 'un sanctuaire'} pour ${store.playerName(id)}`,
          onclick: () => {
            cards.push('');
            draw();
            root.querySelectorAll('.card-boxes')[i].querySelector('input:last-of-type').focus();
          },
        }, '+')));
  }

  function buttons() {
    if (correcting) return h('button', { class: 'btn primary block big', type: 'button', onclick: toSheet }, 'Enregistrer');
    const game = store.game(gameId);
    const next = nextCategory(game, key);
    const previous = keys[keys.indexOf(key) - 1];
    return h('div', { class: 'row' },
      previous && h('button', { class: 'btn big', type: 'button', onclick: () => attempt(false, () => show(previous)) }, 'Précédent'),
      next
        ? h('button', { class: 'btn primary big grow', type: 'button', onclick: () => attempt(true, () => show(next)) }, `Suivant : ${labelOf(next)}`)
        : h('button', { class: 'btn primary big grow', type: 'button', onclick: toSheet }, 'Voir la feuille'));
  }

  function draw() {
    fill(root,
      header([symbol(key), labelOf(key)], { back }),
      h('p', { class: 'sheet-options' }, `${keys.indexOf(key) + 1} / ${keys.length}`),
      h('p', { class: 'hint' }, categories.find((c) => c.key === key).hint),
      isCards() ? start.playerIds.map(cardsRow) : h('div', { class: 'card' }, start.playerIds.map(pointsRow)),
      h('div', { class: 'sticky-action' }, problemLine, buttons()));
    // La flèche ne retient que si une case est à corriger ; l'enregistrement se fait en quittant (hashchange).
    root.querySelector('.icon-btn').addEventListener('click', (e) => {
      if ([...root.querySelectorAll('input')].every((el) => isBoxValid(key, el.value))) return;
      e.preventDefault();
      attempt(false, () => {});
    });
  }

  open(key);
  draw();
  return root;
}
