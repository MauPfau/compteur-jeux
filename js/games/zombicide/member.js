// Fiche d'un survivant : ce qu'il a gardé de ses missions, et sa correction à la main.
import { h, fill, plural, toast } from '../../ui.js';
import { counter, field, keepFocus } from '../../views/dealform.js';
import { MILESTONES, SKILLS } from './data.js';
import { campaignState, fixFor, missionName, rewardsDue } from './state.js';
import { openDialog, textList } from './fields.js';
import { addText } from './report.js';

/** Cases d'expérience de la feuille de campagne ; les paliers sont entourés. */
export const xpBar = (xp) => h('div', { class: 'zc-xp', role: 'img', 'aria-label': `Expérience : ${xp} sur ${MILESTONES.at(-1)}` },
  Array.from({ length: MILESTONES.at(-1) }, (_, i) => i + 1).map((n) => h('span', {
    class: `${n <= xp ? 'on' : ''} ${MILESTONES.includes(n) ? 'milestone' : ''}`,
  }, n)));

const LISTS = { skills: 'Compétences', gear: 'Matériel gardé', feats: 'Hauts faits' };

export function openMember(ctx, root, gameId, memberId) {
  const { store } = ctx;
  const game = store.game(gameId);
  const member = campaignState(game).members.find((m) => m.id === memberId);
  if (!member) return;
  const lists = Object.keys(LISTS).filter((key) => key !== 'gear' || game.options.keepGear);
  const body = h('div', { class: 'zc-sheet' });
  let edited = null; // copie en cours de correction
  let drafts = {};

  const line = (label, value) => h('div', { class: 'zc-line' }, h('span', { class: 'muted' }, label), h('span', { class: 'item-title' }, value));

  function sheet() {
    const due = rewardsDue(member);
    const pending = game.deals.some((d) => d.kind === 'mission' && !d.done);
    return [
      h('p', { class: 'muted' }, [
        member.playerId && store.playerName(member.playerId),
        plural(member.played, 'mission'),
        !member.alive && (member.diedIn ? `mort en ${missionName(member.diedIn, game.options)}` : 'mort'),
      ].filter(Boolean).join(' · ')),
      h('p', { class: 'fold-label' }, `Expérience : ${member.xp}`),
      xpBar(member.xp),
      due > 0 && member.alive && h('p', { class: 'badge live' }, `${plural(due, 'récompense')} à choisir`),
      line('Actions bonus', member.bonus),
      lists.map((key) => line(LISTS[key], member[key].join(', ') || '—')),
      pending && h('p', { class: 'hint' }, 'Termine le bilan en cours pour pouvoir corriger cette fiche.'),
      h('div', { class: 'row end' },
        !game.finishedAt && !pending && h('button', { type: 'button', class: 'btn', onclick: () => { edited = structuredClone(member); drafts = {}; draw(); } }, 'Corriger'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => dlg.close() }, 'Fermer')),
    ];
  }

  const set = (change) => { edited = { ...edited, ...change }; draw(); };
  const commit = (key) => { edited[key] = addText(edited[key], drafts[key]); drafts[key] = ''; };

  function save() {
    lists.forEach(commit);
    const fix = fixFor(member, edited);
    try {
      if (fix) {
        store.addDeal(gameId, fix);
        toast('Fiche corrigée.');
      }
      dlg.close();
      ctx.render({ keepScroll: true });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  const number = (key, label, max) => h('div', { class: 'counter-row' }, h('span', { class: 'item-title' }, label),
    counter({ value: edited[key], max, label, key, onChange: (n) => set({ [key]: n }) }));

  const editor = () => [
    number('xp', 'Expérience', 99),
    number('bonus', 'Actions bonus', 20),
    lists.map((key) => field(LISTS[key], textList({
      items: edited[key], drafts, label: `Ajouter : ${LISTS[key]}`, key, placeholder: 'Ajouter…',
      suggestions: key === 'skills' ? SKILLS.filter((s) => !edited.skills.includes(s)) : [],
      onAdd: () => { commit(key); draw(); },
      onRemove: (i) => set({ [key]: edited[key].filter((_, j) => j !== i) }),
    }))),
    h('label', { class: 'check-line' },
      h('input', { type: 'checkbox', checked: edited.alive, 'data-key': 'alive', onchange: (e) => { edited.alive = e.target.checked; } }),
      h('span', {}, 'En vie')),
    h('div', { class: 'row end zc-actions' },
      h('button', { type: 'button', class: 'btn ghost', onclick: () => { edited = null; draw(); } }, 'Annuler'),
      h('button', { type: 'button', class: 'btn primary', onclick: save }, 'Enregistrer')),
  ];

  const draw = () => keepFocus(body, () => fill(body, h('h2', {}, member.survivor), edited ? editor() : sheet()));
  draw();
  const dlg = openDialog(root, `Fiche : ${member.survivor}`, body);
}
