// Saisie ou correction d'une manche d'Uno : qui a fini, puis les points restés dans les autres mains.
import { h, header, fill, plural } from '../../ui.js';
import { seg, field, openDeal, saveDeal, removeDeal, problemBox } from '../../views/dealform.js';
import { MAX_HAND, dealFromForm, parseWhole, scoreDeal, validateDeal } from './scoring.js';

export function dealView(ctx, gameId, dealId) {
  const { game, existing, number, back, locked } = openDeal(ctx, gameId, dealId);
  if (locked) return locked;
  const ids = game.playerIds;
  const name = (id) => ctx.store.playerName(id);
  const form = {
    winnerId: existing?.winnerId ?? null,
    texts: Object.fromEntries((existing?.hands ?? []).map((x) => [x.playerId, String(x.points)])),
  };

  const root = h('section', { class: 'page no-nav' });
  const previewBox = h('div', { 'aria-live': 'polite' });
  const problem = problemBox();
  const submit = h('button', { class: 'btn primary block big', type: 'button', onclick: () => saveDeal(ctx, game, existing, dealFromForm(form, ids)) },
    existing ? 'Enregistrer les modifications' : 'Valider la manche');

  function drawPreview() {
    const deal = dealFromForm(form, ids);
    const errors = validateDeal(deal, ids);
    const empty = deal.hands.filter((x) => !(form.texts[x.playerId] ?? '').trim());
    let content;
    if (!form.winnerId) content = h('p', { class: 'hint' }, 'Indique encore qui a fini.');
    else if (empty.length) content = h('p', { class: 'hint' }, `Indique encore les points de ${empty.map((x) => name(x.playerId)).join(', ')}.`);
    else if (!errors.length) {
      content = h('div', { class: 'preview won' },
        h('p', { class: 'verdict' }, `${name(form.winnerId)} marque ${plural(scoreDeal(deal, ids).total, 'point')}.`));
    }
    fill(previewBox, content);
    problem.textContent = form.winnerId && !empty.length ? errors[0] ?? '' : '';
    submit.disabled = errors.length > 0;
  }

  function handRow(id) {
    const input = h('input', {
      id: `hand-${id}`, type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: 'pts',
      value: form.texts[id] ?? '',
      oninput: (e) => { form.texts[id] = e.target.value; drawPreview(); },
    });
    const add = (points) => {
      const v = parseWhole(input.value);
      input.value = String(Math.min(MAX_HAND, (Number.isNaN(v) ? 0 : v) + points));
      form.texts[id] = input.value;
      drawPreview();
    };
    return h('div', { class: 'hand-row' },
      h('label', { class: 'item-title', for: input.id }, name(id)),
      input,
      [20, 50].map((p) => h('button', { type: 'button', class: 'btn', 'aria-label': `Ajouter ${p} points à ${name(id)}`, onclick: () => add(p) }, `+${p}`)));
  }

  function draw() {
    fill(root,
      header(existing ? `Manche n° ${number}` : `Nouvelle manche (n° ${number})`, { back }),
      field('Qui a fini ?', seg(ids.map((id) => [id, name(id)]), form.winnerId,
        (id) => { form.winnerId = id; draw(); }, { cols: ids.length === 2 || ids.length === 4 ? 2 : 3, label: 'Qui a fini ?' })),
      form.winnerId && field('Points restés en main',
        h('p', { class: 'hint' }, '+20 : +2, Inversion, Passe. +50 : Joker, +4. Les autres cartes valent leur chiffre.'),
        ids.filter((id) => id !== form.winnerId).map(handRow)),
      previewBox,
      h('div', { class: 'sticky-action' }, problem, submit),
      existing && h('button', { class: 'btn ghost block danger-text', type: 'button', style: 'margin-top:8px', onclick: () => removeDeal(ctx, game, existing, number) }, 'Supprimer cette manche'),
    );
    drawPreview();
  }

  draw();
  return root;
}
