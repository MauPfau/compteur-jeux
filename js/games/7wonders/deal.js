// Saisie ou correction de la feuille de score d'un joueur de 7 Wonders.
import { h, header, fieldValue, fill, fmt, ofName } from '../../ui.js';
import { counter, keepFocus, saveDeal, problemBox } from '../../views/dealform.js';
import { openSheet, removeSheet } from '../../views/sheet.js';
import { MAX_SYMBOLS, cleanDeal, describeOptions, rows, sheetPoints, validateDeal } from './scoring.js';

const SYMBOLS = ['Rouages', 'Compas', 'Tablettes'];

export function dealView(ctx, gameId, askedId) {
  const { game, playerId, existing, back, locked } = openSheet(ctx, gameId, askedId);
  if (locked) return locked;
  const { options } = game;
  const sheet = cleanDeal({ ...existing, playerId });
  const texts = {}; // champs tels qu'ils sont tapés, même illisibles

  const root = h('section', { class: 'page no-nav' });
  const partBoxes = new Map();
  const totalBox = h('strong', {});
  const problemLine = problemBox();
  const submit = h('button', { class: 'btn primary block big', type: 'button', onclick: () => saveDeal(ctx, game, existing, sheet) }, 'Enregistrer la feuille');

  /** Points, total et message, sans redessiner les champs en cours de saisie. */
  function refresh() {
    const { parts, total } = sheetPoints(sheet, options);
    const show = (n) => (Number.isNaN(n) ? '—' : fmt(n));
    for (const [key, box] of partBoxes) box.textContent = show(parts[key]);
    totalBox.textContent = show(total);
    problemLine.textContent = validateDeal(sheet, game.playerIds)[0] ?? '';
    submit.disabled = !!problemLine.textContent;
  }

  const set = (change) => { change(); draw(); };

  /** Champ de nombre ; vide = 0. */
  const number = (key, label, ariaLabel = label) => h('div', { class: 'counter-row' },
    h('label', { for: `f-${key}` }, label),
    h('input', {
      id: `f-${key}`, type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '0', 'aria-label': ariaLabel,
      'data-key': key, value: texts[key] ?? (sheet[key] || ''),
      oninput: (e) => { texts[key] = e.target.value; sheet[key] = fieldValue(e.target.value); refresh(); },
    }));
  const symbol = (label, key, value, onChange) => h('div', { class: 'counter-row' },
    h('span', {}, label),
    counter({ value, max: MAX_SYMBOLS, label, key, onChange: (n) => set(() => onChange(n)) }));
  const wonAndLost = (won, lost, title) => () => [
    number(won, 'Points gagnés', `${title} : points gagnés`), number(lost, 'Points perdus', `${title} : points perdus`)];

  const controls = {
    treasury: () => [number('coins', 'Pièces'), options.cities && number('debts', 'Dettes (total des jetons)')],
    military: wonAndLost('warWon', 'warLost', 'Militaire'),
    naval: wonAndLost('navalWon', 'navalLost', 'Naval'),
    science: () => [
      SYMBOLS.map((label, i) => symbol(label, `science${i}`, sheet.science[i], (n) => { sheet.science[i] = n; })),
      symbol('Au choix', 'wild', sheet.wild, (n) => { sheet.wild = n; }),
      options.leaders && h('label', { class: 'check-line' },
        h('input', { type: 'checkbox', checked: sheet.aristotle, 'data-key': 'aristotle', onchange: (e) => { sheet.aristotle = e.target.checked; refresh(); } }),
        h('span', {}, 'Aristote (10 points par série)')),
    ],
  };

  function card({ key, label, hint }) {
    const box = h('strong', { class: 'sheet-points' });
    partBoxes.set(key, box);
    return h('section', { class: 'card', 'aria-label': label },
      h('div', { class: 'card-head' }, h('h2', { class: 'item-title' }, label), box),
      h('p', { class: 'hint' }, hint),
      controls[key]?.() ?? number(key, 'Points', `${label} : points`));
  }

  const draw = () => keepFocus(root, () => {
    fill(root,
      header(`Feuille ${ofName(ctx.store.playerName(playerId))}`, { back }),
      h('p', { class: 'sheet-options' }, describeOptions(options)),
      rows(options).map(card),
      h('p', { class: 'sheet-total' }, h('span', {}, 'Total'), totalBox),
      h('div', { class: 'sticky-action' }, problemLine, submit),
      existing && h('button', { class: 'btn ghost block danger-text', type: 'button', style: 'margin-top:8px', onclick: () => removeSheet(ctx, game, existing) }, 'Effacer cette feuille'),
    );
    refresh();
  });

  draw();
  return root;
}
