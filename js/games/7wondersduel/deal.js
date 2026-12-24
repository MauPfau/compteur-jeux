// Saisie ou correction du résultat d'une partie de 7 Wonders Duel : une page pour les deux joueurs.
import { h, header, fieldValue, fill, fmt, toast } from '../../ui.js';
import { field, keepFocus, problemBox, seg } from '../../views/dealform.js';
import { resultText } from './result.js';
import { MILITARY_POINTS, cleanDeal, describeOptions, emptyDeal, endsFor, rows, sheetPoints, validateDeal } from './scoring.js';

const END_LABELS = { points: 'Aux points', military: 'Militaire', science: 'Science', politics: 'Politique' };
/** Ce qu'on tape, quand ce ne sont pas des points. */
const INPUT_HINTS = { coins: '1 point par 3', temples: 'nombre' };

/**
 * Enregistre le résultat (`dealId` : celui à corriger, sinon null) et termine la partie.
 * Une partie terminée n'est rouverte que le temps d'enregistrer, même en cas de refus ; la partie en cours le reste.
 */
export function saveResult(store, gameId, dealId, deal) {
  const finished = !!store.game(gameId)?.finishedAt;
  const current = store.currentGame()?.id;
  const close = () => {
    store.finishGame(gameId);
    if (current && current !== gameId) store.setCurrentGame(current);
  };
  if (finished) store.reopenGame(gameId);
  try {
    if (dealId) store.updateDeal(gameId, dealId, deal);
    else store.addDeal(gameId, deal);
  } catch (err) {
    if (finished) close();
    throw err;
  }
  close();
}

export function dealView(ctx, gameId) {
  const { store, go, link } = ctx;
  const game = store.game(gameId);
  if (!game) throw new Error('Partie introuvable.');
  const back = link(`/partie/${game.id}`);

  const { options, playerIds } = game;
  const name = store.playerName;
  const [existing] = game.deals;
  // Points et vainqueur restent là quand on change de fin ; cleanDeal ne garde que ce qui sert.
  const start = emptyDeal(playerIds);
  const draft = {
    end: existing?.end ?? 'points',
    winnerId: existing?.winnerId ?? null,
    sheets: (existing?.sheets ?? start.sheets).map((s) => ({ ...s })),
    military: { ...(existing?.military ?? start.military) },
  };
  const texts = {}; // champs tels qu'ils sont tapés, même illisibles

  const root = h('section', { class: 'page no-nav' });
  const totalBoxes = playerIds.map(() => h('strong', {}));
  const verdict = h('p', { class: 'duo-verdict', 'aria-live': 'polite' });
  const problemLine = problemBox();
  const submit = h('button', { class: 'btn primary block big', type: 'button', onclick: save }, 'Enregistrer et terminer');

  function save() {
    try {
      saveResult(store, game.id, existing?.id ?? null, draft);
      toast('Résultat enregistré.');
      go(back);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /** Totaux, résultat et message, sans redessiner les champs en cours de saisie. */
  function refresh() {
    draft.sheets.forEach((sheet, i) => {
      const { total } = sheetPoints(sheet, draft.military, options);
      totalBoxes[i].textContent = Number.isNaN(total) ? '—' : fmt(total);
    });
    const deal = cleanDeal(draft);
    const problem = validateDeal(deal, playerIds, options)[0] ?? '';
    problemLine.textContent = problem;
    verdict.textContent = problem ? '' : resultText({ ...game, deals: [deal] }, name);
    submit.disabled = !!problem;
  }

  const set = (change) => { Object.assign(draft, change); draw(); };

  const cell = (key, label, sheet, i) => h('input', {
    type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '0', 'aria-label': `${label}, ${name(sheet.playerId)}`,
    'data-key': `${key}${i}`, value: texts[key + i] ?? (sheet[key] || ''),
    oninput: (e) => { texts[key + i] = e.target.value; sheet[key] = fieldValue(e.target.value); refresh(); },
  });

  const pointsForm = () => [
    h('section', { class: 'card duo-grid', 'aria-label': 'Points' },
      h('span', {}), playerIds.map((id) => h('span', { class: 'duo-name', title: name(id) }, name(id))),
      rows(options).filter(({ key }) => key !== 'military').map(({ key, label }) => [
        h('span', {}, label, INPUT_HINTS[key] && h('small', { class: 'muted' }, INPUT_HINTS[key])),
        draft.sheets.map((sheet, i) => cell(key, label, sheet, i)),
      ])),
    h('div', { class: 'duo-military' }, field('Militaire : qui avance ?',
      seg([[null, 'Personne'], ...playerIds.map((id) => [id, name(id)])], draft.military.playerId,
        (playerId) => set({ military: { playerId, points: playerId ? draft.military.points : 0 } }), { cols: 3, label: 'Qui avance' }),
      draft.military.playerId && seg(MILITARY_POINTS.map((n) => [n, `${n} points`]), draft.military.points,
        (points) => set({ military: { ...draft.military, points } }), { cols: 3, label: 'Points militaires' }))),
    h('p', { class: 'duo-grid duo-total' }, h('span', {}, 'Total'), totalBoxes),
  ];

  const winnerForm = () => field('Qui a gagné ?',
    seg(playerIds.map((id) => [id, name(id)]), draft.winnerId, (winnerId) => set({ winnerId }), { cols: 2, label: 'Qui a gagné' }));

  const draw = () => keepFocus(root, () => {
    fill(root,
      header('Résultat de la partie', { back }),
      h('p', { class: 'sheet-options' }, describeOptions(options)),
      field('Comment la partie s\'est-elle terminée ?',
        seg(endsFor(options).map((end) => [end, END_LABELS[end]]), draft.end, (end) => set({ end }), { cols: options.agora ? 2 : 3, label: 'Fin de la partie' })),
      draft.end === 'points' ? pointsForm() : winnerForm(),
      h('div', { class: 'sticky-action' }, problemLine, verdict, submit),
    );
    refresh();
  });

  draw();
  return root;
}
