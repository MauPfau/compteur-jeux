// Saisie ou correction d'une donne de Coinche : prise, points, belote, annonces.
import { h, header, fill, fmt, parseWhole } from '../../ui.js';
import { sideNamer } from '../../results.js';
import { seg, field, openDeal, saveDeal, removeDeal, problemBox } from '../../views/dealform.js';
import {
  ANNOUNCES, CAPOT, CONTRACTS, LEVELS, MAX_ANNOUNCES, TOTAL, scoreDeal, sideOf, validateDeal,
} from './scoring.js';

/** État du formulaire. Points, belote et annonces y sont rattachés à une équipe, pas au preneur. */
function initialForm(deal, ids) {
  return {
    takerId: deal?.takerId ?? null,
    contract: deal?.contract ?? null,
    level: deal?.level ?? 1,
    pointsText: deal?.points == null ? '' : String(deal.points),
    pointsSide: deal ? sideOf(deal.takerId, ids) : null,
    capotMade: deal?.contract === CAPOT ? deal.capot : null, // capot demandé : réussi ? (null = pas encore dit)
    capot: deal?.contract !== CAPOT && !!deal?.capot, // capot réalisé sans être demandé
    belote: deal?.belote ?? null,
    announceSide: deal?.announces?.side ?? null,
    announcePoints: deal?.announces?.points ?? 0,
  };
}

/**
 * Formulaire après le choix du preneur. Tant qu'aucun point n'est saisi, on compte ceux de son équipe.
 * Si l'équipe change, on ne sait plus qui a fait le capot : il est redemandé.
 */
export function changeTaker(form, takerId, ids) {
  const side = sideOf(takerId, ids);
  const moved = form.takerId !== null && sideOf(form.takerId, ids) !== side;
  return {
    ...form,
    takerId,
    pointsSide: form.pointsText.trim() ? form.pointsSide : side,
    ...(moved && { capot: false, capotMade: null }),
  };
}

/** Donne décrite par le formulaire ; les points saisis pour la défense sont convertis. */
export function dealFromForm(form, ids) {
  const typed = parseWhole(form.pointsText);
  const takers = form.takerId && sideOf(form.takerId, ids);
  const points = form.pointsSide === takers ? typed : TOTAL - typed;
  return {
    takerId: form.takerId,
    contract: form.contract,
    level: form.level,
    points: Number.isNaN(typed) || !takers ? null : points,
    capot: form.contract === CAPOT ? form.capotMade === true : form.capot,
    belote: form.belote,
    announces: form.announceSide && { side: form.announceSide, points: form.announcePoints },
  };
}

/** « Contrat réussi : 130 pour 100. » */
export function verdict(deal, result) {
  const word = result.made ? 'réussi' : 'chuté';
  if (deal.contract === CAPOT) return `Capot ${word}.`;
  if (deal.capot) return 'Contrat réussi, avec un capot.';
  const start = `Contrat ${word} : ${result.reached} pour ${deal.contract}`;
  if (result.made || result.reached < deal.contract) return `${start}.`;
  return `${start}, mais la défense en a ${result.against === result.reached ? 'autant' : result.against}.`;
}

export function dealView(ctx, gameId, dealId) {
  const { game, existing, number, back, locked } = openDeal(ctx, gameId, dealId);
  if (locked) return locked;
  const ids = game.playerIds;
  const name = (id) => ctx.store.playerName(id);
  const team = sideNamer(ctx.type, ids, name);
  const teams = [['t1', team('t1')], ['t2', team('t2')]];
  const form = initialForm(existing, ids);

  const root = h('section', { class: 'page no-nav' });
  const otherBox = h('p', { class: 'hint' });
  const previewBox = h('div', { 'aria-live': 'polite' });
  const problem = problemBox();
  const submit = h('button', { class: 'btn primary block big', type: 'button', onclick: () => saveDeal(ctx, game, existing, dealFromForm(form, ids)) },
    existing ? 'Enregistrer les modifications' : 'Valider la donne');
  const set = (patch) => { Object.assign(form, patch); draw(); };

  function drawPreview() {
    const deal = dealFromForm(form, ids);
    const typed = parseWhole(form.pointsText);
    otherBox.textContent = typed <= TOTAL
      ? `${team(form.pointsSide === 't1' ? 't2' : 't1')} : ${TOTAL - typed}.`
      : `Dix de der compris, ${TOTAL} points en tout.`;
    const missing = [];
    if (!form.takerId) missing.push('le preneur');
    if (!form.contract) missing.push('le contrat');
    if (form.contract === CAPOT && form.capotMade === null) missing.push('si le capot est réussi');
    if (form.contract && form.contract !== CAPOT && !form.capot && !form.pointsText.trim()) missing.push('les points');
    const errors = validateDeal(deal, ids);
    // Un texte illisible n'est pas un oubli : on dit ce qui est attendu.
    const error = !missing.length && form.pointsText.trim() && deal.points === null && !deal.capot && form.contract !== CAPOT
      ? `Les points vont de 0 à ${TOTAL}.` : errors[0];
    let content;
    if (missing.length) content = h('p', { class: 'hint' }, `Indique encore ${missing.join(', ')}.`);
    else if (!error) {
      const result = scoreDeal(deal, ids);
      content = h('div', { class: `preview ${result.made ? 'won' : 'lost'}` },
        h('p', { class: 'verdict' }, verdict(deal, result)),
        h('ul', {}, teams.map(([side, label]) => h('li', {}, h('span', {}, label), h('strong', {}, fmt(result.scores[side]))))));
    }
    fill(previewBox, content);
    problem.textContent = missing.length ? '' : error ?? '';
    root.querySelector('#points')?.setAttribute('aria-invalid', String(!!form.pointsText.trim() && !(typed <= TOTAL)));
    submit.disabled = missing.length > 0 || errors.length > 0;
  }

  function pointsField() {
    if (form.contract === CAPOT) {
      return field('Capot demandé', seg([[true, 'Réussi'], [false, 'Chuté']], form.capotMade, (v) => set({ capotMade: v }), { label: 'Capot demandé' }));
    }
    return field('Points',
      !form.capot && [
        seg(teams, form.pointsSide, (side) => set({ pointsSide: side }), { label: 'Équipe dont on compte les points' }),
        h('div', { class: 'points-row', style: 'margin-top:8px' },
          h('input', {
            id: 'points', type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Points de l\'équipe choisie', value: form.pointsText,
            oninput: (e) => { form.pointsText = e.target.value; drawPreview(); },
          }),
          otherBox),
      ],
      h('label', { class: 'check-line' },
        h('input', { type: 'checkbox', checked: form.capot, onchange: (e) => set({ capot: e.target.checked }) }),
        h('span', {}, 'Capot : les preneurs ont fait les 8 plis')));
  }

  function announcesField() {
    const add = (n) => set({ announcePoints: Math.min(MAX_ANNOUNCES, form.announcePoints + n) });
    return field('Annonces',
      seg([[null, 'Aucune'], ...teams], form.announceSide, (side) => set({ announceSide: side }), { cols: 3, label: 'Équipe dont les annonces comptent' }),
      form.announceSide && [
        h('p', { class: 'hint' }, 'Seule l\'équipe qui a la plus forte annonce les compte toutes. Touche chacune des siennes :'),
        h('div', { class: 'announce-buttons' }, ANNOUNCES.map(({ points, label }) => h('button', {
          type: 'button', class: 'btn', onclick: () => add(points),
        }, h('span', {}, label), h('strong', {}, `+${points}`)))),
        h('div', { class: 'row', style: 'margin-top:8px' },
          h('p', { class: 'grow item-title', role: 'status' }, `Total des annonces : ${form.announcePoints}`),
          form.announcePoints > 0 && h('button', { type: 'button', class: 'btn small', onclick: () => set({ announcePoints: 0 }) }, 'Effacer')),
      ]);
  }

  function draw() {
    fill(root,
      header(existing ? `Donne n° ${number}` : `Nouvelle donne (n° ${number})`, { back }),
      field('Qui prend ?', seg(ids.map((id) => [id, name(id)]), form.takerId, (id) => set(changeTaker(form, id, ids)), { cols: 2, label: 'Qui prend ?' })),
      field('Contrat',
        seg(CONTRACTS.map((c) => [c, c === CAPOT ? 'Capot' : String(c)]), form.contract, (c) => set({ contract: c }), { cols: 6, label: 'Contrat' }),
        h('div', { style: 'margin-top:8px' }, seg(LEVELS, form.level, (n) => set({ level: n }), { label: 'Coinche' }))),
      form.takerId && form.contract && pointsField(),
      field('Belote', seg([[null, 'Aucune'], ...teams], form.belote, (side) => set({ belote: side }), { cols: 3, label: 'Équipe qui a la belote' })),
      announcesField(),
      previewBox,
      h('div', { class: 'sticky-action' }, problem, submit),
      existing && h('button', { class: 'btn ghost block danger-text', type: 'button', style: 'margin-top:8px', onclick: () => removeDeal(ctx, game, existing, number) }, 'Supprimer cette donne'),
    );
    drawPreview();
  }

  draw();
  return root;
}
