// Saisie d'une manche de Skull King, en deux temps : les paris avant de jouer (la manche est
// enregistrée et attend), puis les plis et les bonus. Les paris restent corrigeables.
import { h, header, fill, plural, signed, tone } from '../../ui.js';
import { seg, field, openDeal, saveDeal, removeDeal } from '../../views/dealform.js';
import {
  CAPTURES, LOOT_CARDS, NO_BONUS, cardsFor, dealFromForm, isPending, scoreDeal, tricksWarning, validateDeal,
} from './scoring.js';

/** Compteur « − n + », vide tant que rien n'est saisi (`value` null) : « − » donne alors 0. */
function counter({ value, max, label, key, onChange }) {
  const button = (sign, next, off, action) => h('button', {
    type: 'button', class: 'btn', 'data-key': `${key}${sign}`, 'aria-label': `${label} : ${action}`,
    'aria-disabled': off ? 'true' : null, onclick: () => { if (!off) onChange(next); },
  }, sign);
  return h('div', { class: 'counter', role: 'group', 'aria-label': label },
    button('−', Math.max(0, (value ?? 0) - 1), value === 0, 'moins'),
    h('output', { class: value === null ? 'muted' : '' }, value ?? '–'),
    button('+', (value ?? 0) + 1, value === max, 'plus'));
}

export function dealView(ctx, gameId, dealId) {
  const { game, existing, number, back, locked, canRemove } = openDeal(ctx, gameId, dealId);
  if (locked) return locked;
  const ids = game.playerIds;
  const name = (id) => ctx.store.playerName(id);
  const names = (list) => list.map(name).join(', ');
  const cards = existing?.cards ?? cardsFor(number, ids.length);
  const waiting = !!existing && isPending(existing);
  const byPlayer = (pick) => Object.fromEntries(ids.map((id) => [id, pick(existing?.entries.find((e) => e.playerId === id))]));
  const form = {
    cards,
    bids: byPlayer((e) => e?.bid ?? null),
    tricks: byPlayer((e) => e?.tricks ?? null),
    bonus: byPlayer((e) => ({ ...NO_BONUS, ...e?.bonus })),
    alliances: (existing?.alliances ?? []).map((pair) => [...pair]),
  };
  let bidding = !existing; // étape affichée : les paris, ou les résultats
  const opened = new Set(); // sections dépliées, à garder quand l'écran est redessiné
  if (form.alliances.length) opened.add('loot');

  const root = h('section', { class: 'page no-nav' });
  const missing = (values) => ids.filter((id) => values[id] === null);
  const sum = (values) => ids.reduce((n, id) => n + (values[id] ?? 0), 0);
  const made = (id) => form.tricks[id] === form.bids[id];
  const save = (message) => saveDeal(ctx, game, existing, dealFromForm(form, ids), message);

  /** Section dépliable qui reste ouverte d'un dessin à l'autre. */
  const fold = (key, title, ...content) => h('details', {
    class: 'fold', open: opened.has(key),
    ontoggle: (e) => { if (e.target.open) opened.add(key); else opened.delete(key); },
  }, h('summary', { 'data-key': key }, title), ...content);

  const goTo = (toBids) => { bidding = toBids; draw(); globalThis.scrollTo?.(0, 0); };

  // 1. Les paris
  function bidsStep() {
    const left = missing(form.bids);
    const noTricks = missing(form.tricks).length === ids.length;
    return [
      field('Paris',
        ids.map((id) => h('div', { class: 'counter-row' },
          h('span', { class: 'item-title' }, name(id)),
          counter({
            value: form.bids[id], max: cards, label: `Pari de ${name(id)}`, key: `bid-${id}`,
            onChange: (n) => { form.bids[id] = n; draw(); },
          })))),
      h('p', { class: 'hint', 'aria-live': 'polite' }, left.length
        ? `Indique encore le pari de ${names(left)}.`
        : `Total des paris : ${sum(form.bids)} pour ${plural(cards, 'carte')}.`),
      h('div', { class: 'sticky-action' },
        !existing && h('button', { class: 'btn primary block big', type: 'button', disabled: left.length > 0, onclick: () => save('Paris enregistrés.') }, 'Commencer la manche'),
        waiting && noTricks && h('button', { class: 'btn primary block big', type: 'button', onclick: () => save('Paris enregistrés.') }, 'Enregistrer les paris'),
        existing && h('button', { class: `btn block ${waiting && noTricks ? '' : 'primary big'}`, type: 'button', style: waiting && noTricks ? 'margin-top:8px' : null, onclick: () => goTo(false) }, 'Revenir aux résultats')),
    ];
  }

  // 2. Les résultats
  function bonusFields(id) {
    const extra = form.bonus[id];
    const set = (key, value) => { extra[key] = value; draw(); };
    const captures = made(id) && form.tricks[id] > 0 && Object.entries(CAPTURES).map(([key, { points, max, label }]) => {
      const text = [label, h('span', { class: 'muted small' }, ` +${points}${max > 1 ? ' par carte' : ''}`)];
      return typeof NO_BONUS[key] === 'boolean'
        ? h('label', { class: 'counter-row' }, h('span', {}, text),
          h('input', { type: 'checkbox', checked: extra[key], 'data-key': `${key}-${id}`, onchange: (e) => set(key, e.target.checked) }))
        : h('div', { class: 'counter-row' }, h('span', {}, text),
          counter({ value: extra[key], max, label: `${label}, ${name(id)}`, key: `${key}-${id}`, onChange: (n) => set(key, n) }));
    });
    return [
      captures || h('p', { class: 'hint' }, made(id) ? 'Sans pli, seule la mise Rascal peut compter.' : 'Pari raté : les bonus ne comptent pas, seule la mise Rascal est perdue.'),
      h('p', { class: 'fold-label' }, 'Mise Rascal'),
      seg([[0, 'Aucune'], [10, '10'], [20, '20']], extra.rascal, (n) => set('rascal', n), { label: `Mise Rascal de ${name(id)}` }),
    ];
  }

  function playerCard(id, result) {
    const extra = result?.bonus[id];
    return h('div', { class: 'card player-card' },
      h('div', { class: 'card-head' },
        h('span', { class: 'item-title' }, name(id)),
        h('span', { class: 'muted' }, `pari ${form.bids[id]}`)),
      h('div', { class: 'tricks-row' },
        counter({
          value: form.tricks[id], max: cards, label: `Plis de ${name(id)}`, key: `tricks-${id}`,
          onChange: (n) => { form.tricks[id] = n; draw(); },
        }),
        h('button', {
          type: 'button', class: `btn ${made(id) ? 'primary' : ''}`, 'data-key': `made-${id}`, 'aria-pressed': made(id) ? 'true' : 'false',
          'aria-label': `Pari tenu, ${name(id)}`, onclick: () => { form.tricks[id] = form.bids[id]; draw(); },
        }, 'Pari tenu')),
      form.tricks[id] !== null && fold(`bonus-${id}`, `Bonus${extra ? ` (${signed(extra)})` : ''}`, bonusFields(id)));
  }

  function lootFields() {
    // Une carte de plus apparaît quand les précédentes ont leurs deux alliés.
    const pairs = form.alliances.every((p) => p.length === 2) && form.alliances.length < LOOT_CARDS
      ? [...form.alliances, []] : form.alliances;
    const toggle = (k, id) => {
      const pair = pairs[k].includes(id) ? pairs[k].filter((x) => x !== id) : [...pairs[k], id].slice(-2);
      form.alliances = pairs.map((p, i) => (i === k ? pair : p)).filter((p) => p.length);
      draw();
    };
    return fold('loot', `Cartes Butin${form.alliances.length ? ` (${form.alliances.length})` : ''}`,
      h('p', { class: 'hint' }, 'Touche les deux alliés : celui qui a joué la carte et celui qui a gagné le pli. +20 chacun si leurs deux paris sont tenus.'),
      pairs.map((pair, k) => [
        h('p', { class: 'fold-label' }, `Carte ${k + 1}`),
        h('div', { class: 'chips', role: 'group', 'aria-label': `Alliés de la carte Butin ${k + 1}` }, ids.map((id) => h('button', {
          type: 'button', class: `chip ${pair.includes(id) ? 'on' : ''}`, 'data-key': `loot-${k}-${id}`,
          'aria-pressed': pair.includes(id) ? 'true' : 'false', onclick: () => toggle(k, id),
        }, name(id)))),
      ]));
  }

  function resultsStep() {
    const deal = dealFromForm(form, ids);
    const left = missing(form.tricks);
    const halfPair = form.alliances.some((p) => p.length === 1);
    const error = validateDeal(deal, ids)[0] ?? (halfPair ? 'Carte Butin : touche aussi le deuxième allié.' : null);
    const result = !left.length && !error ? scoreDeal(deal, ids) : null;
    const warning = result && tricksWarning(deal);
    let preview;
    if (left.length) preview = h('p', { class: 'hint' }, `Indique encore les plis de ${names(left)}. Plis saisis : ${sum(form.tricks)} sur ${cards}.`);
    else if (error) preview = h('p', { class: 'neg' }, error);
    else {
      preview = h('div', { class: 'preview' },
        warning && h('p', { class: 'neg' }, warning),
        h('ul', {}, ids.map((id) => h('li', {},
          h('span', {}, name(id)),
          h('strong', { class: tone(result.scores[id]) }, signed(result.scores[id]))))));
    }
    return [
      h('button', { class: 'btn small block', type: 'button', onclick: () => goTo(true) }, 'Corriger les paris'),
      ids.map((id) => playerCard(id, result)),
      ids.length > 2 && lootFields(),
      h('div', { 'aria-live': 'polite' }, preview),
      h('div', { class: 'sticky-action' },
        h('button', { class: 'btn primary block big', type: 'button', disabled: !result, onclick: () => save(waiting ? 'Manche enregistrée.' : undefined) },
          waiting ? 'Valider la manche' : 'Enregistrer les modifications')),
    ];
  }

  function draw() {
    const key = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    fill(root,
      header(`Manche ${number} · ${plural(cards, 'carte')}`, { back }),
      bidding ? bidsStep() : resultsStep(),
      canRemove && h('button', { class: 'btn ghost block danger-text', type: 'button', style: 'margin-top:8px', onclick: () => removeDeal(ctx, game, existing, number) }, 'Supprimer cette manche'));
    if (key) [...root.querySelectorAll('[data-key]')].find((el) => el.dataset.key === key)?.focus({ preventScroll: true });
  }

  draw();
  return root;
}
