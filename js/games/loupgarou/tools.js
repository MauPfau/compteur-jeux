// Outils du meneur : grille des joueurs, appui long, fenêtres (joueurs, corrections, journal, autre mort, fin de partie).
import { h, fill, ofName, toast } from '../../ui.js';
import { fold, keepFocus, seg } from '../../views/dealform.js';
import { removeGame } from '../../views/home.js';
import { CAUSES, MAX_NOTE, MAX_TEXT } from './actions.js';
import { TEAMS, finishWith, winnersOf } from './day.js';
import { withLovers } from './night.js';
import { picto, roleLabel } from './pictos.js';
import { ROLES, WOLF_CARDS } from './roles.js';
import { living, player } from './state.js';
import { describeAction, journal } from './texts.js';

const LONG_MS = 700;

/** Laisse passer un appui seulement `delay` ms après le dernier changement d'étape : un double appui ne saute rien. */
export function createGate(delay = 400, clock = Date.now) {
  let until = 0;
  return { arm() { until = clock() + delay; }, open: () => clock() >= until };
}

/** Appui long au doigt, à la souris, ou touche Entrée maintenue. L'appui court qui suivrait est annulé. */
export function longPress(el, onLong, ms = LONG_MS) {
  let timer = null;
  let fired = false;
  const start = () => {
    clearTimeout(timer);
    fired = false;
    timer = setTimeout(() => { fired = true; onLong(); }, ms);
  };
  const stop = () => clearTimeout(timer);
  el.addEventListener('pointerdown', start);
  for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) el.addEventListener(type, stop);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat) start(); });
  el.addEventListener('keyup', stop);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', (e) => {
    if (!fired) return;
    fired = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  return el;
}

/** Bouton d'un choix déconseillé : un appui dit pourquoi, un appui long le prend quand même. */
export function guarded(button, reason, onPick) {
  if (!reason) {
    button.addEventListener('click', onPick);
    return button;
  }
  button.setAttribute('aria-disabled', 'true');
  button.classList.add('off');
  longPress(button, onPick);
  button.addEventListener('click', () => toast(`${reason} Appui long pour le choisir quand même.`));
  return button;
}

/**
 * Un bouton par joueur vivant, dans l'ordre de la table.
 * @param {{state: object, name: (id: string) => string, picked: string[], reasonOf?: (id: string) => string|null, onPick: (id: string) => void, label?: string}} data
 */
export const playerGrid = ({ state, name, picked, reasonOf = () => null, onPick, label = 'Joueurs' }) => h('div', { class: 'lg-grid', role: 'group', 'aria-label': label },
  living(state).map(({ id }) => {
    const on = picked.includes(id);
    return guarded(h('button', { type: 'button', class: 'lg-pick', 'aria-pressed': on ? 'true' : 'false', 'data-key': `pick-${id}` }, name(id)),
      on ? null : reasonOf(id), () => onPick(id));
  }));

/** Ajoute ou retire un joueur du choix ; au-delà de `max`, le plus ancien choix s'efface. */
export const toggle = (picked, id, max = Infinity) => (picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id].slice(-max));

/** Fenêtre ajoutée dans la page : elle disparaît avec elle, par exemple au bouton retour du téléphone. */
export function openDialog(root, label, content) {
  const dlg = h('dialog', { class: 'dialog lg-dialog', 'aria-label': label }, content);
  dlg.addEventListener('close', () => dlg.remove());
  root.append(dlg);
  dlg.showModal();
  return dlg;
}

const button = (text, onclick, cls = '') => h('button', { type: 'button', class: `btn ${cls}`, onclick }, text);
const check = (label, checked, onChange, key) => h('label', { class: 'check-line flush' },
  h('input', { type: 'checkbox', checked, 'data-key': key, onchange: (e) => onChange(e.target.checked) }), h('span', {}, label));

/** Ce qu'il faut savoir d'un joueur, en quelques mots. */
export function tagsOf(state, p) {
  return [
    p.death && `mort (${p.death.text ?? CAUSES[p.death.cause]})`,
    p.infected && 'infection',
    p.wolf && !p.infected && !WOLF_CARDS.includes(p.role) && 'joue avec les loups',
    state.captain === p.id && 'Capitaine',
    state.lovers.includes(p.id) && 'en couple',
    p.charmed && 'sous le charme',
    p.voteless && 'ne vote plus',
    state.protectedId === p.id && state.phase === 'night' && 'sous protection',
    state.players.some((x) => x.model === p.id && x.role === 'enfant') && 'modèle de l\'Enfant Sauvage',
    p.first !== p.role && p.first && `au départ : ${ROLES[p.first].name}`,
    state.group.includes(p.id) && 'premier groupe',
  ].filter(Boolean);
}

/** La table dans l'ordre : nom, personnage et ce qu'il faut savoir de chacun, morts compris. */
export const playerRows = (state, name, onPick) => h('ul', { class: 'lg-table' }, state.players.map((p) => h('li', {}, h('button', {
  type: 'button', class: `lg-row ${p.alive ? '' : 'dead'}`, 'data-key': `row-${p.id}`, onclick: () => onPick(p),
},
h('span', { class: 'item-title' }, name(p.id)),
h('span', {}, p.role ? roleLabel(p.role) : 'Carte pas encore vue'),
tagsOf(state, p).length > 0 && h('small', { class: 'muted' }, tagsOf(state, p).join(' · ')),
p.note && h('small', {}, `« ${p.note} »`)))));

/** Fiche d'un joueur (note, corrections), choisi dans la liste ou ouvert directement par `playerId`. */
export function openPlayers(screen, playerId = null) {
  const { root, name, act } = screen;
  const opened = new Set();
  const body = h('div', {});
  let edit = null; // fiche ouverte : { id, note, role, wolf, charmed, voteless }

  const start = (p) => { edit = { id: p.id, note: p.note, role: p.role, wolf: p.wolf, charmed: p.charmed, voteless: p.voteless }; };

  function save() {
    const p = player(screen.state, edit.id);
    const changes = Object.fromEntries(['role', 'wolf', 'charmed', 'voteless'].filter((key) => edit[key] !== p[key]).map((key) => [key, edit[key]]));
    const note = edit.note.trim();
    if (note !== p.note && !act({ kind: 'note', playerId: p.id, text: note })) return;
    if (Object.keys(changes).length && !act({ kind: 'fix', playerId: p.id, ...changes })) return;
    leave();
  }
  /** Quitte la fiche : retour à la liste, ou à l'écran d'où elle a été ouverte. */
  function leave() {
    edit = null;
    if (playerId) dlg.close();
    else draw();
  }

  const sheet = (p) => [
    h('h2', {}, name(p.id)),
    h('p', { class: 'muted' }, picto(p.role), [ROLES[p.role]?.name, ...tagsOf(screen.state, p)].filter(Boolean).join(' · ')),
    h('label', { class: 'fold-label', for: 'lg-note' }, 'Note'),
    h('textarea', { id: 'lg-note', class: 'lg-note', rows: 3, maxlength: MAX_NOTE, 'data-key': 'note', oninput: (e) => { edit.note = e.target.value; } }, edit.note),
    p.role && fold(opened, 'fix', 'Corriger',
      h('label', { class: 'fold-label', for: 'lg-role' }, 'Personnage'),
      h('select', { id: 'lg-role', class: 'lg-select', 'data-key': 'role', onchange: (e) => { edit.role = e.target.value; } },
        Object.entries(ROLES).map(([role, r]) => h('option', { value: role, selected: role === edit.role }, r.name))),
      check('Joue avec les loups', edit.wolf, (on) => { edit.wolf = on; }, 'wolf'),
      check('Sous le charme du Joueur de Flûte', edit.charmed, (on) => { edit.charmed = on; }, 'charmed'),
      check('Ne vote plus', edit.voteless, (on) => { edit.voteless = on; }, 'voteless'),
      !p.alive && button('Faire revenir en jeu', () => { if (act({ kind: 'fix', playerId: p.id, alive: true })) leave(); }, 'block')),
    h('div', { class: 'row end lg-foot' },
      button('Retour', leave, 'ghost'), button('Enregistrer', save, 'primary')),
  ];

  const list = () => {
    const { state } = screen;
    const { lovers, potions } = state;
    const potion = (key, label) => check(label, potions[key], (on) => { act({ kind: 'fix', [key]: on }); draw(); }, `potion-${key}`);
    const dealt = state.players.some((p) => p.role);
    return [
      h('h2', {}, 'Joueurs'),
      playerRows(state, name, (p) => { start(p); draw(); }),
      dealt && state.phase !== 'roles' && fold(opened, 'global', 'Corriger le couple et les potions',
        h('p', { class: 'hint' }, 'Touche deux joueurs pour en faire des amoureux.'),
        h('div', { class: 'chips' }, state.players.map((p) => h('button', {
          type: 'button', class: `chip ${lovers.includes(p.id) ? 'on' : ''}`, 'aria-pressed': lovers.includes(p.id) ? 'true' : 'false', 'data-key': `love-${p.id}`,
          onclick: () => { act({ kind: 'fix', lovers: toggle(lovers, p.id, 2) }); draw(); },
        }, name(p.id)))),
        potion('heal', 'Potion de guérison disponible'),
        potion('poison', 'Potion de mort disponible')),
      h('div', { class: 'row end lg-foot' }, button('Fermer', () => dlg.close(), 'primary')),
    ];
  };

  const draw = () => {
    const p = edit && player(screen.state, edit.id);
    keepFocus(body, () => fill(body, p ? sheet(p) : list()));
  };
  if (playerId) start(player(screen.state, playerId));
  draw();
  const dlg = openDialog(root, 'Joueurs', body);
}

function openJournal({ root, game, name }) {
  const blocks = journal(game, name);
  const dlg = openDialog(root, 'Journal', [
    h('h2', {}, 'Journal'),
    blocks.length ? journalList(blocks) : h('p', { class: 'hint' }, 'Rien pour l\'instant.'),
    h('div', { class: 'row end lg-foot' }, button('Fermer', () => dlg.close(), 'primary')),
  ]);
}
export const journalList = (blocks) => blocks.map(({ title, lines }) => h('section', { class: 'lg-story' },
  h('h3', {}, title), h('ul', {}, lines.map((line) => h('li', {}, line)))));

/** Mort en dehors de la nuit et du vote, avec une raison libre. */
function openDeath(screen) {
  const { root, state, name, act } = screen;
  let id = null;
  let text = '';
  let follow = true;
  const body = h('div', {});
  const draw = () => keepFocus(body, () => {
    const lover = id && withLovers(state, [{ playerId: id, cause: 'autre' }])[1]?.playerId;
    fill(body,
      h('h2', {}, 'Autre mort'),
      playerGrid({ state, name, picked: id ? [id] : [], onPick: (x) => { id = x; draw(); } }),
      h('label', { class: 'fold-label', for: 'lg-why' }, 'Raison (facultatif)'),
      h('input', { id: 'lg-why', type: 'text', maxlength: MAX_TEXT, autocomplete: 'off', value: text, 'data-key': 'why', oninput: (e) => { text = e.target.value; } }),
      lover && check(`Mort de chagrin ${ofName(name(lover))}`, follow, (on) => { follow = on; }, 'follow'),
      h('div', { class: 'row end lg-foot' },
        button('Annuler', () => dlg.close(), 'ghost'),
        h('button', {
          type: 'button', class: 'btn primary', disabled: !id, onclick: () => {
            const deaths = [{ playerId: id, cause: 'autre', text: text.trim() }];
            if (act({ kind: 'death', deaths: follow ? withLovers(state, deaths) : deaths })) dlg.close();
          },
        }, 'Valider')));
  });
  draw();
  const dlg = openDialog(root, 'Autre mort', body);
}

export function openCaptain(screen) {
  const { root, state, name, act } = screen;
  let id = state.captain;
  const body = h('div', {});
  const set = (playerId) => { if (act({ kind: 'captain', playerId })) dlg.close(); };
  const draw = () => keepFocus(body, () => fill(body,
    h('h2', {}, 'Capitaine'),
    h('p', { class: 'hint' }, 'Sa voix compte double, et il tranche les égalités.'),
    playerGrid({ state, name, picked: id ? [id] : [], onPick: (x) => { id = x; draw(); } }),
    state.captain && button('Plus de Capitaine', () => set(null), 'ghost block'),
    h('div', { class: 'row end lg-foot' },
      button('Annuler', () => dlg.close(), 'ghost'),
      h('button', { type: 'button', class: 'btn primary', disabled: !id, onclick: () => set(id) }, 'Valider'))));
  draw();
  const dlg = openDialog(root, 'Capitaine', body);
}

/** Fin de partie : le camp et les gagnants, modifiables. `preset` : ce que l'app propose. */
export function openEnd(screen, preset = null) {
  const { root, state, name, ctx, game } = screen;
  let team = preset?.team ?? null;
  let winners = preset?.winnerIds ?? [];
  const body = h('div', {});
  const end = () => {
    try {
      finishWith(ctx.store, game.id, team, winners);
    } catch (err) {
      toast(err.message, 'error');
    }
    ctx.render();
  };
  const draw = () => keepFocus(body, () => fill(body,
    h('h2', {}, 'Qui a gagné ?'),
    seg(Object.entries(TEAMS), team, (next) => { team = next; winners = winnersOf(state, next); draw(); }, { cols: 2, label: 'Camp gagnant' }),
    team && team !== 'personne' && [
      h('p', { class: 'fold-label' }, 'Gagnants'),
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Gagnants' }, state.players.map(({ id }) => h('button', {
        type: 'button', class: `chip ${winners.includes(id) ? 'on' : ''}`, 'aria-pressed': winners.includes(id) ? 'true' : 'false', 'data-key': `win-${id}`,
        onclick: () => { winners = toggle(winners, id); draw(); },
      }, name(id)))),
    ],
    h('div', { class: 'row end lg-foot' },
      button('Continuer la partie', () => dlg.close(), 'ghost'),
      h('button', { type: 'button', class: 'btn primary', disabled: !team, onclick: end }, 'Terminer'))));
  draw();
  const dlg = openDialog(root, 'Fin de partie', body);
}

export function openTools(screen) {
  const { root, ctx, game, state, name, undo } = screen;
  const { link } = ctx;
  const last = game.deals.at(-1);
  const playing = state.phase === 'day' || state.phase === 'night';
  const item = (text, open, cls = '') => button(text, () => { dlg.close(); open(screen); }, `block ${cls}`);
  const dlg = openDialog(root, 'Outils', [
    h('h2', {}, 'Outils'),
    h('div', { class: 'lg-stack' },
      item('Joueurs, notes et corrections', openPlayers),
      item('Journal', openJournal),
      playing && item('Autre mort', openDeath),
      playing && item('Capitaine', openCaptain),
      last && item(`Annuler « ${describeAction(last, game, name)} »`, undo),
      h('a', { class: 'btn block', href: link(`/partie/${game.id}/reglages`) }, 'Cartes en jeu'),
      item('Terminer la partie', () => openEnd(screen)),
      h('a', { class: 'btn block', href: link('/') }, 'Quitter l\'écran (la partie est gardée)'),
      item('Supprimer cette partie', () => removeGame(ctx, game), 'ghost danger-text')),
    h('div', { class: 'row end lg-foot' }, button('Fermer', () => dlg.close(), 'primary')),
  ]);
}
