// Saisie ou modification d'une donne, avec aperçu du résultat avant validation.
import { h, header, toast, confirmDialog, fill, signed, fmt, tone } from '../ui.js';
import {
  CONTRACTS, THRESHOLDS, POIGNEES, POIGNEE_CARDS, TOTAL_POINTS, BASE, validateDeal, scoreDeal, dealWarnings,
} from '../games/tarot/scoring.js';

function initialState(existing, n) {
  if (existing) {
    const poignees = {};
    for (const p of existing.poignees || []) poignees[p.playerId] = p.size;
    return {
      takerId: existing.takerId,
      partnerId: n === 5 ? (existing.partnerId ?? null) : undefined,
      contract: existing.contract,
      bouts: existing.bouts,
      pointsText: fmt(existing.points),
      pointsFor: existing.pointsFor || 'attack',
      petitAuBoutBy: existing.petitAuBoutBy ?? null,
      poignees,
      chelem: { announced: !!existing.chelem?.announced, result: existing.chelem?.result || 'none' },
    };
  }
  return {
    takerId: null, partnerId: undefined, contract: null, bouts: null, pointsText: '',
    pointsFor: 'attack', petitAuBoutBy: null, poignees: {}, chelem: { announced: false, result: 'none' },
  };
}

/** Texte saisi → nombre (accepte la virgule). NaN si vide ou invalide. */
export function parsePoints(text) {
  const t = String(text).trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$/.test(t)) return NaN;
  return Number(t);
}

function toDeal(s) {
  return {
    takerId: s.takerId,
    partnerId: s.partnerId,
    contract: s.contract,
    bouts: s.bouts,
    points: parsePoints(s.pointsText),
    pointsFor: s.pointsFor,
    petitAuBoutBy: s.petitAuBoutBy,
    poignees: Object.entries(s.poignees).filter(([, size]) => size).map(([playerId, size]) => ({ playerId, size })),
    chelem: { ...s.chelem },
  };
}

export function dealView({ store, go }, gameId, dealId) {
  const game = store.game(gameId);
  if (!game) throw new Error('Partie introuvable.');
  const ids = game.playerIds;
  const n = ids.length;
  const name = (id) => store.playerName(id);
  const existing = dealId ? game.deals.find((d) => d.id === dealId) : null;
  if (dealId && !existing) throw new Error('Donne introuvable.');
  if (game.finishedAt) {
    return h('section', { class: 'page' },
      header('Partie terminée', { back: `#/partie/${gameId}` }),
      h('p', { class: 'empty' }, 'Cette partie est terminée : rouvre-la pour ajouter ou corriger une donne.'),
      h('a', { class: 'btn primary block', href: `#/partie/${gameId}` }, 'Voir la partie'));
  }
  const dealNumber = existing ? game.deals.indexOf(existing) + 1 : game.deals.length + 1;
  const s = initialState(existing, n);
  const back = `#/partie/${gameId}`;

  const root = h('section', { class: 'page no-nav' });
  const previewBox = h('div', { 'aria-live': 'polite' });
  const needBox = h('span', { class: 'hint' });
  let primesOpen = !!(s.petitAuBoutBy || Object.values(s.poignees).some(Boolean) || s.chelem.announced || s.chelem.result !== 'none');

  const set = (patch) => { Object.assign(s, patch); draw(); };

  function seg(options, current, onPick, { cols, label } = {}) {
    return h('div', { class: `seg ${cols ? `cols-${cols}` : ''}`, role: 'group', 'aria-label': label },
      options.map(([value, text, small]) => h('button', {
        type: 'button', 'aria-pressed': value === current ? 'true' : 'false', onclick: () => onPick(value),
      }, text, small && h('small', {}, small))));
  }

  function field(label, ...content) {
    return h('fieldset', { class: 'field' }, h('legend', {}, label), ...content);
  }

  function updateNeed() {
    if (s.bouts == null) { needBox.textContent = ''; return; }
    const need = THRESHOLDS[s.bouts];
    needBox.textContent = s.pointsFor === 'attack'
      ? `L'attaque doit faire ${need} points.`
      : `La défense doit faire ${fmt(TOTAL_POINTS - need)} points au plus pour que l'attaque gagne.`;
  }

  function drawPreview() {
    const deal = toDeal(s);
    const errors = validateDeal(deal, ids);
    const missing = [];
    if (!s.takerId) missing.push('le preneur');
    if (!s.contract) missing.push('le contrat');
    if (n === 5 && s.partnerId === undefined) missing.push('le partenaire');
    if (s.bouts == null) missing.push('les bouts');
    if (!s.pointsText.trim()) missing.push('les points');
    let content;
    if (missing.length) {
      content = h('p', { class: 'hint' }, `Indique encore ${missing.join(', ')}.`);
    } else if (errors.length) {
      content = h('p', { class: 'neg' }, errors[0]);
    } else {
      const r = scoreDeal(deal, ids);
      const parts = [`(${BASE} + ${Math.abs(r.diff)}) × ${r.mult} = ${Math.abs(r.contractPart)}`];
      if (r.petitAuBout) parts.push(`petit au bout ${signed(r.petitAuBout)}`);
      if (r.poignees) parts.push(`poignée ${signed(r.poignees)}`);
      if (r.chelem) parts.push(`chelem ${signed(r.chelem)}`);
      const warnings = dealWarnings(deal);
      content = h('div', { class: `preview ${r.won ? 'won' : 'lost'}` },
        warnings.map((w) => h('p', { class: 'neg' }, w)),
        h('p', { class: 'verdict' },
          `${CONTRACTS[s.contract].label} ${r.won ? 'gagnée' : 'chutée'} de ${Math.abs(r.diff)}`),
        h('p', { class: 'detail' },
          `${fmt(r.attackPoints)} points pour ${r.threshold} demandés. `,
          parts.join(', '), ` → ${signed(r.perDefender)} par défenseur.`),
        h('ul', {}, ids.map((id) => h('li', {},
          h('span', {}, name(id), r.attackers.includes(id) ? (id === s.takerId ? ' (preneur)' : ' (partenaire)') : ''),
          h('strong', { class: tone(r.scores[id]) }, signed(r.scores[id]))))));
    }
    fill(previewBox, content);
    const submit = root.querySelector('#submit-deal');
    if (submit) submit.disabled = missing.length > 0 || errors.length > 0;
  }

  function save() {
    try {
      if (existing) store.updateDeal(gameId, existing.id, toDeal(s));
      else store.addDeal(gameId, toDeal(s));
      toast(existing ? 'Donne modifiée.' : 'Donne enregistrée.');
      go(back);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function remove() {
    if (await confirmDialog(`Supprimer la donne n° ${dealNumber} ? Les scores seront recalculés.`, { ok: 'Supprimer', danger: true })) {
      try {
        store.deleteDeal(gameId, existing.id);
        toast('Donne supprimée.');
      } catch (err) {
        toast(err.message, 'error');
      }
      go(back);
    }
  }

  function draw() {
    const playerOpts = ids.map((id) => [id, name(id)]);
    const pointsInput = h('input', {
      id: 'points', type: 'text', inputmode: 'decimal', autocomplete: 'off', value: s.pointsText,
      placeholder: '0 à 91', 'aria-describedby': 'points-need',
      oninput: (e) => { s.pointsText = e.target.value; drawPreview(); },
    });
    const step = (delta) => {
      const v = parsePoints(s.pointsText);
      const next = Math.min(TOTAL_POINTS, Math.max(0, (Number.isNaN(v) ? 0 : v) + delta));
      s.pointsText = fmt(next);
      pointsInput.value = s.pointsText;
      drawPreview();
    };
    needBox.id = 'points-need';
    updateNeed();

    const cards = POIGNEE_CARDS[n];
    fill(root,
      header(existing ? `Donne n° ${dealNumber}` : `Nouvelle donne (n° ${dealNumber})`, { back }),

      field('Preneur', seg(playerOpts, s.takerId, (id) => set({
        takerId: id,
        partnerId: s.partnerId === id ? undefined : s.partnerId,
      }), { cols: n === 4 ? 2 : 3, label: 'Preneur' })),

      field('Contrat', seg(
        Object.entries(CONTRACTS).map(([k, c]) => [k, c.label, `×${c.mult}`]),
        s.contract, (c) => set({ contract: c }), { cols: 2, label: 'Contrat' })),

      n === 5 && field('Partenaire (Roi appelé)', seg(
        [...ids.filter((id) => id !== s.takerId).map((id) => [id, name(id)]), [null, 'Seul']],
        s.partnerId, (id) => set({ partnerId: id }), { cols: 3, label: 'Partenaire' }),
      h('p', { class: 'hint' }, '« Seul » si le preneur a appelé un Roi de son jeu ou du chien : il joue contre 4.')),

      field('Bouts de l\'attaque', seg(
        [0, 1, 2, 3].map((b) => [b, String(b), `${THRESHOLDS[b]} pts`]),
        s.bouts, (b) => set({ bouts: b }), { label: 'Nombre de bouts' })),

      h('div', { class: 'field' },
        h('label', { class: 'label', for: 'points' }, 'Points comptés'),
        seg([['attack', 'par l\'attaque'], ['defense', 'par la défense']], s.pointsFor,
          (side) => set({ pointsFor: side }), { label: 'Camp qui a compté' }),
        h('div', { class: 'points-row', style: 'margin-top:8px' },
          h('button', { type: 'button', class: 'btn stepper', 'aria-label': 'Un point de moins', onclick: () => step(-1) }, '−'),
          pointsInput,
          h('button', { type: 'button', class: 'btn stepper', 'aria-label': 'Un point de plus', onclick: () => step(1) }, '+')),
        needBox),

      h('details', {
        class: 'card', open: primesOpen,
        ontoggle: (e) => { primesOpen = e.target.open; },
      },
      h('summary', {}, 'Primes : petit au bout, poignées, chelem', h('span', { 'aria-hidden': 'true' }, '▾')),

      field('Petit au bout mené par', seg(
        [[null, 'Personne'], ...playerOpts], s.petitAuBoutBy,
        (id) => set({ petitAuBoutBy: id }), { cols: 3, label: 'Petit au bout' }),
      h('p', { class: 'hint' }, 'En cas de chelem, le petit est au bout s\'il est joué à l\'avant-dernier pli.')),

      h('fieldset', { class: 'field' },
        h('legend', {}, 'Poignées'),
        h('p', { class: 'hint' }, `Simple ${cards.simple} atouts (20), double ${cards.double} (30), triple ${cards.triple} (40). Toujours gagnées par le camp vainqueur.`),
        ids.map((id) => h('div', { class: 'poignee-row' },
          h('span', { class: 'item-title' }, name(id)),
          h('div', {}, seg(
            [[null, '—'], ...Object.entries(POIGNEES).map(([k, p]) => [k, p.label])],
            s.poignees[id] || null,
            (size) => set({ poignees: { ...s.poignees, [id]: size } }),
            { label: `Poignée de ${name(id)}` }))))),

      field('Chelem', h('div', { class: 'row' },
        h('span', { class: 'grow' }, 'Annoncé par l\'attaque ?'),
        h('div', { class: 'grow' }, seg([[false, 'Non'], [true, 'Oui']], s.chelem.announced,
          (v) => set({ chelem: { ...s.chelem, announced: v } }), { label: 'Chelem annoncé' }))),
      h('div', { style: 'margin-top:8px' }, seg(
        [['none', 'Pas réalisé'], ['attack', 'Fait par l\'attaque'], ['defense', 'Fait par la défense']],
        s.chelem.result, (v) => set({ chelem: { ...s.chelem, result: v } }), { label: 'Chelem réalisé' })))),

      previewBox,

      h('div', { class: 'sticky-action' },
        h('button', { id: 'submit-deal', class: 'btn primary block big', type: 'button', onclick: save },
          existing ? 'Enregistrer les modifications' : 'Valider la donne')),
      existing && h('button', { class: 'btn ghost block danger-text', type: 'button', style: 'margin-top:8px', onclick: remove }, 'Supprimer cette donne'),
    );
    drawPreview();
  }

  draw();
  return root;
}
