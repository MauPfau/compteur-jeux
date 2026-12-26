// Réglages d'une campagne : campagne, boîtes, matériel et équipe de départ. L'équipe est figée après la première entrée.
import { h, plural, toast } from '../../ui.js';
import { field, seg } from '../../views/dealform.js';
import { BOXES, CAMPAIGNS, SURVIVORS } from './data.js';
import { CAMPAIGN_DEFAULTS, MAX_TEAM, nextMemberId } from './state.js';
import { playerSelect, textInput } from './fields.js';

const OTHER_KEY = 'other-survivor';
const same = (a, b) => a.trim().toLocaleLowerCase('fr') === b.trim().toLocaleLowerCase('fr');

export function optionsView(options, onChange, players, game) {
  const { campaign, boxes, keepGear, team } = options;
  const locked = !!game?.deals.length;
  const update = (change) => onChange({ ...options, ...change });

  /** Le joueur qui a le moins de survivants, pour répartir l'équipe sans rien demander. */
  function nextPlayer() {
    const count = (id) => team.filter((m) => m.playerId === id).length;
    return [...players].sort((a, b) => count(a.id) - count(b.id))[0]?.id ?? null;
  }
  function add(survivor) {
    if (team.some((m) => same(m.survivor, survivor))) return toast(`${survivor} est déjà dans l'équipe.`);
    if (team.length >= MAX_TEAM) return toast(`${MAX_TEAM} survivants au maximum.`);
    return update({ team: [...team, { id: nextMemberId(team), survivor, playerId: nextPlayer() }] });
  }
  const remove = (survivor) => update({ team: team.filter((m) => m.survivor !== survivor) });

  function toggleBox(box, on) {
    const next = Object.keys(BOXES).filter((b) => (b === box ? on : boxes.includes(b)));
    // Décocher une boîte retire ses survivants, sauf si l'équipe est déjà figée.
    update({ boxes: next, team: on || locked ? team : team.filter((m) => !SURVIVORS[box].includes(m.survivor)) });
  }

  // Un nom tapé et pas encore ajouté survit à un nouveau dessin de l'écran.
  const typed = () => document.querySelector(`[data-key='${OTHER_KEY}']`);
  function addOther() {
    const name = typed()?.value.trim();
    if (!name) return;
    typed().value = '';
    add(name);
  }

  const chip = (name) => {
    const on = team.some((m) => m.survivor === name);
    return h('button', { type: 'button', class: `chip ${on ? 'on' : ''}`, 'aria-pressed': on ? 'true' : 'false', 'data-key': `survivor-${name}`,
      onclick: () => (on ? remove(name) : add(name)) }, name);
  };

  return [
    locked
      ? field('Campagne', h('p', { class: 'item-title' }, CAMPAIGNS[campaign]),
        h('p', { class: 'hint' }, 'La campagne et l\'équipe de départ ne changent plus après la première entrée.'))
      : field('Campagne', seg(Object.entries(CAMPAIGNS), campaign,
        (next) => next !== campaign && update({ campaign: next, ...CAMPAIGN_DEFAULTS[next], team: [] }), { label: 'Campagne' }),
      campaign === 'base' && h('p', { class: 'hint' }, 'Règle maison : le jeu de base ne garde rien d\'une mission à l\'autre. L\'app applique ici la progression de Fort Hendrix.')),
    field('Personnages proposés', Object.entries(BOXES).map(([box, label]) => h('label', { class: 'check-line flush' },
      h('input', { type: 'checkbox', checked: boxes.includes(box), 'data-key': `box-${box}`, onchange: (e) => toggleBox(box, e.target.checked) }),
      h('span', {}, label)))),
    !locked && field(`Équipe : ${plural(team.length, 'survivant')} (1 à ${MAX_TEAM})`,
      boxes.map((box) => h('div', {},
        boxes.length > 1 && h('p', { class: 'fold-label' }, BOXES[box]),
        h('div', { class: 'chips', role: 'group', 'aria-label': BOXES[box] }, SURVIVORS[box].map(chip)))),
      h('div', { class: 'row' },
        textInput({ value: typed()?.value ?? '', label: 'Autre personnage', key: OTHER_KEY, placeholder: 'Autre personnage', onEnter: addOther }),
        h('button', { type: 'button', class: 'btn', onclick: addOther }, 'Ajouter'))),
    team.length > 0 && field('Qui joue qui ?', team.map((m) => h('div', { class: 'zc-pair' },
      h('span', { class: 'item-title' }, m.survivor),
      playerSelect({
        players, value: m.playerId, label: `Joueur de ${m.survivor}`, key: `player-${m.id}`,
        onChange: (playerId) => update({ team: team.map((x) => (x.id === m.id ? { ...x, playerId } : x)) }),
      }),
      !locked && h('button', { type: 'button', class: 'btn small ghost', 'aria-label': `Retirer ${m.survivor}`, onclick: () => remove(m.survivor) }, '✕')))),
    field('Matériel', h('label', { class: 'check-line flush' },
      h('input', { type: 'checkbox', checked: keepGear, 'data-key': 'keep-gear', onchange: (e) => update({ keepGear: e.target.checked }) }),
      h('span', {}, 'Garder le matériel d\'une mission à l\'autre'))),
  ];
}
