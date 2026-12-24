// Saisie ou correction de la feuille de score d'un joueur d'Harmonies.
import { h, header, fill, fmt, ofName, parseWhole, plural } from '../../ui.js';
import { counter, keepFocus, saveDeal } from '../../views/dealform.js';
import { openSheet, removeSheet } from '../../views/sheet.js';
import {
  MAX_CARD, MAX_NEIGHBOURS, SPACES, cleanDeal, describeOptions, emptySheet, rows, sheetPoints, unitValues, validateDeal,
} from './scoring.js';

export function dealView(ctx, gameId, askedId) {
  const { game, playerId, existing, back, locked } = openSheet(ctx, gameId, askedId);
  if (locked) return locked;
  const { options } = game;
  const units = unitValues(options);
  const sheet = cleanDeal({ ...emptySheet(playerId, options), ...existing });
  let animalText = ''; // carte tapée, pas encore ajoutée
  let spiritText = existing ? String(sheet.spirit) : '';

  const root = h('section', { class: 'page no-nav' });
  const partBoxes = new Map();
  const totalBox = h('strong', {});
  const problemBox = h('p', { class: 'neg sheet-problem', 'aria-live': 'polite' });
  const submit = h('button', { class: 'btn primary block big', type: 'button', onclick: () => saveDeal(ctx, game, existing, sheet) }, 'Enregistrer la feuille');

  function problem() {
    if (animalText.trim()) {
      const n = parseWhole(animalText);
      return n <= MAX_CARD ? `Ajoute la carte de ${plural(n, 'point')}, ou efface-la.` : `Cartes Animal : de 0 à ${MAX_CARD} points par carte.`;
    }
    return validateDeal(sheet, game.playerIds, options)[0] ?? '';
  }

  /** Points, total et message, sans redessiner les champs en cours de saisie. */
  function refresh() {
    sheet.spirit = spiritText.trim() ? parseWhole(spiritText) : 0;
    const { parts, total } = sheetPoints(sheet, options);
    for (const [key, box] of partBoxes) box.textContent = Number.isNaN(parts[key]) ? '—' : fmt(parts[key]);
    totalBox.textContent = Number.isNaN(total) ? '—' : fmt(total);
    problemBox.textContent = problem();
    submit.disabled = !!problemBox.textContent;
  }

  const set = (change) => { change(); draw(); };
  const line = (label, points, options_) => h('div', { class: 'counter-row' },
    h('span', {}, label, points !== null && h('span', { class: 'muted small' }, ` ${points} pt${points > 1 ? 's' : ''}`)),
    counter({ label, ...options_ }));

  const sizes = (key, title) => sheet[key].map((n, i) => line(`Taille ${i + 1}`, units[key][i], {
    value: n, max: SPACES, label: `${title} de taille ${i + 1}`, key: `${key}${i}`, onChange: (v) => set(() => { sheet[key][i] = v; }),
  }));
  const single = (key, label, points, min = 0) => line(label, points, {
    value: sheet[key], min, max: SPACES, key, onChange: (v) => set(() => { sheet[key] = v; }),
  });

  function addAnimal() {
    const n = parseWhole(animalText);
    if (n <= MAX_CARD) {
      sheet.animals.push(n);
      animalText = '';
    }
    draw();
    root.querySelector('#animal').focus({ preventScroll: true });
  }

  const controls = {
    trees: () => sizes('trees', 'Arbres'),
    mountains: () => sizes('mountains', 'Montagnes'),
    fields: () => single('fields', 'Champs', units.fields),
    buildings: () => single('buildings', 'Bâtiments', units.buildings),
    water: () => (options.side === 'B' ? single('water', 'Îles', units.island, 1) : single('water', 'Longueur', null)),
    animals: () => [
      sheet.animals.length > 0 && h('div', { class: 'chips' }, sheet.animals.map((n, i) => h('button', {
        type: 'button', class: 'chip', 'aria-label': `Retirer la carte de ${plural(n, 'point')}`, onclick: () => { set(() => { sheet.animals.splice(i, 1); }); root.querySelector('#animal').focus({ preventScroll: true }); },
      }, n, h('span', { 'aria-hidden': 'true', class: 'muted' }, '✕')))),
      h('div', { class: 'row' },
        h('input', {
          id: 'animal', type: 'text', inputmode: 'numeric', autocomplete: 'off', enterkeyhint: 'done', placeholder: 'Points d\'une carte',
          'aria-label': 'Points d\'une carte Animal', value: animalText,
          oninput: (e) => { animalText = e.target.value; refresh(); },
          onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); addAnimal(); } },
        }),
        h('button', { type: 'button', class: 'btn', onclick: addAnimal }, 'Ajouter')),
    ],
    spirit: () => h('input', {
      id: 'spirit', type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '0', 'aria-label': 'Points de l\'Esprit', value: spiritText,
      oninput: (e) => { spiritText = e.target.value; refresh(); },
    }),
    sanctuaries: () => [
      sheet.sanctuaries.map((n, i) => h('div', { class: 'counter-row' },
        h('span', {}, `Sanctuaire ${i + 1}`),
        counter({
          value: n, max: MAX_NEIGHBOURS, label: `Cases du sanctuaire ${i + 1}`, key: `sanctuary${i}`, onChange: (v) => set(() => { sheet.sanctuaries[i] = v; }),
        }),
        h('button', { type: 'button', class: 'btn small', 'aria-label': `Retirer le sanctuaire ${i + 1}`, onclick: () => { set(() => { sheet.sanctuaries.splice(i, 1); }); root.querySelector('[data-key="add-sanctuary"]').focus({ preventScroll: true }); } }, '✕'))),
      h('button', { type: 'button', class: 'btn block', 'data-key': 'add-sanctuary', onclick: () => set(() => { sheet.sanctuaries.push(0); }) }, '+ Ajouter un sanctuaire'),
    ],
    whispers: () => [['alone', 'Cubes seuls'], ['shared', 'Cubes avec un Animal ou un Esprit']].map(([key, label]) => line(label, units.whispers[key], {
      value: sheet.whispers[key], max: SPACES, key: `whisper-${key}`, onChange: (v) => set(() => { sheet.whispers[key] = v; }),
    })),
  };

  function card({ key, label, hint }) {
    const box = h('strong', { class: 'sheet-points' });
    partBoxes.set(key, box);
    return h('section', { class: 'card', 'aria-label': label },
      h('div', { class: 'card-head' }, h('h2', { class: 'item-title' }, label), box),
      h('p', { class: 'hint' }, hint),
      controls[key]());
  }

  const draw = () => keepFocus(root, () => {
    fill(root,
      header(`Feuille ${ofName(ctx.store.playerName(playerId))}`, { back }),
      h('p', { class: 'sheet-options' }, describeOptions(options)),
      rows(options).map(card),
      h('p', { class: 'sheet-total' }, h('span', {}, 'Total'), totalBox),
      h('div', { class: 'sticky-action' }, problemBox, submit),
      existing && h('button', { class: 'btn ghost block danger-text', type: 'button', style: 'margin-top:8px', onclick: () => removeSheet(ctx, game, existing) }, 'Effacer cette feuille'),
    );
    refresh();
  });

  draw();
  return root;
}
