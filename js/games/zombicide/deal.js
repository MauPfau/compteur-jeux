// Bilan de fin de mission, une étape à la fois : la mission, chaque survivant, puis un résumé à valider.
// Le brouillon est enregistré à chaque « Suivant » : fermer l'app ne perd rien, et les fiches ne changent qu'à la fin.
import { h, header, fill } from '../../ui.js';
import { counter, field, keepFocus, messagePage, openDeal, problemBox, saveDeal, seg } from '../../views/dealform.js';
import { MISSIONS, SKILLS } from './data.js';
import { STATES, campaignState, freeSurvivors, isPending, wonMissions } from './state.js';
import { noPick, pickedName, playerSelect, select, survivorPicker, textInput, textList } from './fields.js';
import { addText, finalDeal, firstOpen, knownTexts, newDraft, recap, reportProblem, rewardSlots } from './report.js';

const OTHER = '*';

export function dealView(ctx, gameId, dealId) {
  const { store } = ctx;
  const { game, existing, back, locked, canRemove } = openDeal(ctx, gameId, dealId);
  if (locked) return locked;
  if (existing && existing.kind !== 'mission') {
    return messagePage('Rien à corriger ici', 'Cette entrée se retire depuis l\'écran de la campagne.', back);
  }
  if (existing && !canRemove) return messagePage('Bilan ancien', 'Seul le dernier bilan peut être corrigé. Pour le reste, corrige la fiche du survivant.', back);

  const before = { ...game, deals: game.deals.filter((d) => d !== existing) };
  const form = structuredClone(existing ?? newDraft(before));
  if (!form.reports.length) return messagePage('Équipe vide', 'Ajoute d\'abord un survivant à la campagne.', back);

  const { campaign } = game.options;
  const { members } = campaignState(before);
  const players = game.playerIds.map((id) => ({ id, name: store.playerName(id) }));
  const known = knownTexts(game);
  const won = wonMissions(before);
  const correcting = !!existing && !isPending(existing);
  const last = form.reports.length + 1;
  let saved = existing; // la donne enregistrée, dès le premier « Suivant »
  let step = existing && !correcting ? 1 + firstOpen(form) : 0;
  let problem = null;

  // Ce qui est choisi à l'écran, par survivant : gardé même si son état change entre-temps.
  const free = freeSurvivors(before);
  const listed = new Set(Object.values(free).flat());
  const screens = form.reports.map((r) => ({
    drafts: {}, // textes tapés, pas encore ajoutés
    rewards: r.rewards.map((x) => {
      if (x.kind === 'bonus') return { choice: 'bonus', text: '' };
      return SKILLS.includes(x.name) ? { choice: x.name, text: '' } : { choice: OTHER, text: x.name };
    }),
    pick: !r.replacement ? noPick() : listed.has(r.replacement.survivor)
      ? { choice: r.replacement.survivor, text: '' } : { choice: OTHER, text: r.replacement.survivor },
    playerId: r.replacement ? r.replacement.playerId : members.find((m) => m.id === r.memberId)?.playerId ?? null,
  }));

  const root = h('section', { class: 'page no-nav' });
  const makeCard = (name) => ({ name, kept: true }); // on tape une carte parce qu'on la garde
  const kept = (i) => form.reports[i].state === 'up' && form.reports[i].gear !== null;

  /** Reporte les choix de l'écran dans le rapport, textes tapés compris. */
  function collect(i) {
    const r = form.reports[i];
    const { drafts, rewards, pick, playerId } = screens[i];
    r.feats = addText(r.feats, drafts.feats);
    drafts.feats = '';
    if (kept(i)) {
      r.gear = addText(r.gear, drafts.gear, makeCard);
      drafts.gear = '';
    }
    r.rewards = rewards.flatMap(({ choice, text }) => {
      if (choice === 'bonus') return [{ kind: 'bonus' }];
      const name = choice === OTHER ? text.trim() : choice;
      return name ? [{ kind: 'skill', name }] : [];
    });
    const survivor = pickedName(pick);
    r.replacement = survivor ? { survivor, playerId } : null;
  }

  const show = (next) => { step = next; draw(); globalThis.scrollTo?.(0, 0); };
  const go = (next) => { problem = null; show(next); };
  function fail(text) { problem = text; draw(); }

  function next() {
    if (step > 0) {
      collect(step - 1);
      const missing = reportProblem(form.reports[step - 1]);
      if (missing) return fail(missing);
    }
    if (!correcting) {
      try {
        const deal = finalDeal(before, form);
        saved = saved ? store.updateDeal(gameId, saved.id, deal) ?? saved : store.addDeal(gameId, deal);
      } catch (err) {
        return fail(err.message);
      }
    }
    return go(step + 1);
  }
  function validate() {
    const open = firstOpen(form); // un survivant laissé en route avec « Retour »
    if (open < form.reports.length) {
      problem = reportProblem(form.reports[open]);
      return show(open + 1);
    }
    return saveDeal(ctx, game, saved, { ...finalDeal(before, form), done: true }, correcting ? 'Bilan corrigé.' : 'Bilan validé.');
  }

  // 1. La mission
  const missionStep = () => [
    field('Mission', select({
      options: MISSIONS[campaign].map((m) => [m.id, `${m.code} ${m.name}${won.has(m.id) ? ' (réussie)' : ''}`]),
      value: form.mission, label: 'Mission', key: 'mission', onChange: (id) => { form.mission = id; },
    })),
    field('Résultat', seg([[true, 'Réussie'], [false, 'Ratée']], form.won, (v) => { form.won = v; draw(); }, { label: 'Résultat' }),
      !form.won && h('p', { class: 'hint' }, 'L\'expérience gagnée compte quand même, et la mission reste à refaire.')),
    form.penny !== null && field('Penny', seg([[true, 'En vie'], [false, 'Morte']], form.penny, (v) => { form.penny = v; draw(); }, { label: 'Penny' })),
  ];

  // 2. Un survivant
  function rewardFields(i, member) {
    const { rewards } = screens[i];
    const slots = rewardSlots(member, form.reports[i]);
    if (!slots) return null;
    while (rewards.length < slots) rewards.push({ choice: '', text: '' });
    return field(slots > 1 ? `${slots} récompenses à choisir` : 'Récompense à choisir', rewards.slice(0, slots).map((reward, k) => {
      const taken = [...member.skills, ...rewards.filter((_, j) => j !== k).map((x) => x.choice)];
      return h('div', { class: 'zc-card' },
        select({
          options: [['', 'Plus tard'], ['bonus', 'Action bonus'], ...SKILLS.filter((s) => !taken.includes(s)).map((s) => [s, s]), [OTHER, 'Autre compétence…']],
          value: reward.choice, label: `Récompense ${k + 1}`, key: `reward-${k}`, onChange: (choice) => { reward.choice = choice; draw(); },
        }),
        reward.choice === OTHER && textInput({
          value: reward.text, label: `Récompense ${k + 1} : nom`, key: `reward-text-${k}`, placeholder: 'Nom de la compétence',
          onInput: (text) => { reward.text = text; },
        }));
    }));
  }

  function gearFields(i) {
    const r = form.reports[i];
    const { drafts } = screens[i];
    const names = new Set(r.gear.map((x) => x.name));
    const add = () => { r.gear = addText(r.gear, drafts.gear, makeCard); drafts.gear = ''; draw(); };
    return field('Matériel',
      h('p', { class: 'hint' }, 'Lance autant de dés que la valeur Keep de la carte : un seul Break et elle est perdue.'),
      r.gear.map((card, k) => h('div', { class: 'zc-card' },
        h('div', { class: 'row' },
          h('span', { class: 'grow item-title' }, card.name),
          h('button', { type: 'button', class: 'btn small ghost', 'aria-label': `Retirer ${card.name}`,
            onclick: () => { r.gear = r.gear.filter((_, j) => j !== k); draw(); } }, 'Retirer')),
        seg([[true, 'Gardée'], [false, 'Perdue']], card.kept, (v) => { card.kept = v; problem = null; draw(); }, { label: card.name }))),
      textList({
        items: [], drafts, label: 'Ajouter une carte gardée', key: 'gear', placeholder: 'Carte gardée',
        suggestions: known.gear.filter((name) => !names.has(name)), onAdd: add,
      }));
  }

  function replacementFields(i) {
    const s = screens[i];
    const others = screens.filter((_, j) => j !== i && form.reports[j].state === 'dead').map((x) => pickedName(x.pick)).filter(Boolean);
    return field('Remplaçant',
      survivorPicker({
        pick: s.pick, free: freeSurvivors(before, others), none: 'Plus tard', label: 'Remplaçant', key: 'replacement',
        onChange: (pick) => { s.pick = pick; draw(); },
      }),
      s.pick.choice && [
        h('p', { class: 'fold-label' }, 'Joueur'),
        playerSelect({ players, value: s.playerId, label: 'Joueur du remplaçant', key: 'replacement-player', onChange: (id) => { s.playerId = id; } }),
      ],
      h('p', { class: 'hint' }, 'Il repart de zéro et reprend seulement les hauts faits du mort.'));
  }

  function survivorStep(i) {
    const r = form.reports[i];
    const member = members.find((m) => m.id === r.memberId);
    const level = (key, text, change) => h('label', { class: 'check-line flush' },
      h('input', { type: 'checkbox', checked: r[key], 'data-key': key, onchange: (e) => { Object.assign(r, change(e.target.checked)); draw(); } }),
      h('span', {}, text));
    const played = r.state !== null && r.state !== 'absent';
    return [
      h('h2', {}, member.survivor, member.playerId && h('span', { class: 'muted' }, ` · ${store.playerName(member.playerId)}`)),
      field('À la fin de la mission',
        seg(Object.entries(STATES), r.state, (v) => { r.state = v; problem = null; draw(); }, { cols: 2, label: 'État' }),
        r.state === 'ko' && h('p', { class: 'hint' }, 'Récupéré à temps : il rejoue à la prochaine mission, mais tout son matériel est perdu.'),
        r.state === 'absent' && h('p', { class: 'hint' }, 'Rien ne change pour lui : il garde son matériel.')),
      played && field('Expérience',
        level('orange', 'A atteint Orange (+1)', (on) => (on ? { orange: true } : { orange: false, red: false })),
        level('red', 'A atteint Rouge (+1)', (on) => (on ? { orange: true, red: true } : { red: false })),
        h('div', { class: 'counter-row' }, h('span', { class: 'item-title' }, 'Expérience en plus'),
          counter({ value: r.extra, max: 20, label: 'Expérience en plus', key: 'extra', onChange: (n) => { r.extra = n; draw(); } }))),
      played && rewardFields(i, member),
      kept(i) && gearFields(i),
      played && field('Hauts faits gagnés', textList({
        items: r.feats, drafts: screens[i].drafts, label: 'Ajouter un haut fait', key: 'feats', placeholder: 'Haut fait', suggestions: known.feats,
        onAdd: () => { r.feats = addText(r.feats, screens[i].drafts.feats); screens[i].drafts.feats = ''; draw(); },
        onRemove: (k) => { r.feats = r.feats.filter((_, j) => j !== k); draw(); },
      })),
      r.state === 'dead' && replacementFields(i),
    ];
  }

  // 3. Le résumé
  const recapStep = () => [
    h('h2', {}, 'Tout est bon ?'),
    h('p', { class: 'hint' }, correcting ? 'Les fiches seront recalculées.' : 'Les fiches changent seulement quand tu valides.'),
    recap(before, finalDeal(before, form)).map(({ name, lines }) => h('div', { class: 'card zc-recap' },
      h('span', { class: 'item-title' }, name), h('ul', {}, lines.map((line) => h('li', {}, line))))),
  ];

  function content() {
    if (step === 0) return missionStep();
    return step === last ? recapStep() : survivorStep(step - 1);
  }
  const validateText = correcting ? 'Enregistrer' : 'Valider le bilan';
  const draw = () => keepFocus(root, () => fill(root,
    header(`Bilan : ${step + 1} sur ${last + 1}`, { back }),
    content(),
    h('div', { class: 'sticky-action zc-nav' },
      problem && problemBox(problem),
      step > 0 && h('button', { type: 'button', class: 'btn big', onclick: () => { if (step < last) collect(step - 1); go(step - 1); } }, 'Retour'),
      h('button', { type: 'button', class: 'btn primary big', onclick: step === last ? validate : next }, step === last ? validateText : 'Suivant'))));

  draw();
  return root;
}
