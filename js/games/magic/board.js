// Partie de Magic en cours : le téléphone est posé au milieu de la table, une zone par joueur, tournée vers lui.
import { h, fill, ofName, plural, signed, toast } from '../../ui.js';
import { counter, keepFocus } from '../../views/dealform.js';
import { describeAction, gameState, outReason } from './state.js';
import { createTapper } from './tap.js';
import { seats } from './seats.js';
import { keepAwake } from './awake.js';
import { resultView } from './result.js';
import { askWinner, finishWith, openDialog, openTools } from './tools.js';

const HOLD_MS = 500; // au-delà, un appui est long…
const REPEAT_MS = 800; // … et se répète à ce rythme
const HOLD_STEP = 10;
const DELTA_MS = 2000; // durée d'affichage du dernier changement

/** Un appui court vaut 1, un appui long 10, répété tant que le doigt reste posé. */
function pressable(button, onStep) {
  let timer = null;
  let held = false;
  const stop = () => { clearTimeout(timer); timer = null; };
  const repeat = () => {
    if (!button.isConnected || button.disabled) return;
    held = true;
    onStep(HOLD_STEP);
    timer = setTimeout(repeat, REPEAT_MS);
  };
  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    stop();
    held = false;
    timer = setTimeout(repeat, HOLD_MS);
  });
  for (const end of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(end, stop);
  button.addEventListener('click', (e) => {
    // Le clic qui termine un appui long ne compte pas ; au clavier (detail 0), il compte toujours.
    if (held && e.detail !== 0) { held = false; return; }
    onStep(1);
  });
  return button;
}

export function boardView(ctx, gameId) {
  const { store } = ctx;
  const game = () => store.game(gameId);
  if (!game()) throw new Error('Partie introuvable.');
  if (game().finishedAt) return resultView(ctx, game());
  const name = store.playerName;
  const { playerIds, options } = game();
  const tapper = createTapper(store, gameId);
  const root = h('section', { class: 'mtg', oncontextmenu: (e) => e.preventDefault() });
  root.classList.add('no-nav');
  const player = (id) => gameState(game()).players.find((p) => p.id === id);

  // Une autre page a pu modifier ou terminer la partie : on le dit et on se remet à jour.
  function attempt(fn) {
    try {
      return fn();
    } catch (err) {
      toast(err.message, 'error');
      ctx.render();
      return null;
    }
  }
  const act = (action) => attempt(() => { store.addDeal(gameId, action); update(); });

  /** Les commandants d'un joueur : [numéro, « 1er commandant »]. */
  const commanders = (id) => (options.partners[id] ? [[0, '1er commandant'], [1, '2e commandant']] : [[0, 'Commandant']]);

  // Détail d'un joueur : poison, blessures de commandant, taxe, élimination.
  function openDetail(id, turn) {
    const body = h('div', { class: 'mtg-detail' });

    const row = (label, value, key, action, text, note) => h('div', { class: 'counter-row' },
      h('span', {}, h('span', { class: 'item-title' }, text), note && h('small', { class: 'muted' }, note)),
      counter({
        value, label, key,
        onChange: (next) => attempt(() => { tapper.tap({ ...action, playerId: id, n: next - value }); update(); draw(); }),
      }));

    const draw = () => keepFocus(body, () => {
      const p = player(id);
      const deck = options.decks[id];
      fill(body,
        h('h2', {}, name(id)),
        deck && h('p', { class: 'muted' }, deck),
        row('Poison', p.poison, 'poison', { kind: 'poison' }, 'Poison'),
        options.mode === 'commander' && [
          h('h3', {}, 'Blessures reçues des commandants'),
          h('p', { class: 'hint' }, 'Elles retirent aussi les points de vie.'),
          playerIds.flatMap((from) => commanders(from).map(([slot, which]) => row(
            `Blessures : ${which} ${ofName(name(from))}`, p.damage[from]?.[slot] ?? 0, `damage-${from}-${slot}`,
            { kind: 'damage', fromId: from, slot }, name(from), options.partners[from] && which))),
          h('h3', {}, 'Commandant lancé'),
          commanders(id).map(([slot, which]) => row(
            `Lancers : ${which}`, p.casts[slot], `cast-${slot}`, { kind: 'cast', slot }, which, `Taxe : +${2 * p.casts[slot]}`)),
        ],
        h('div', { class: 'row end mtg-actions' },
          h('button', {
            type: 'button', class: `btn ${p.out ? '' : 'danger-text'}`,
            onclick: () => { dlg.close(); act({ kind: p.out ? 'back' : 'out', playerId: id }); },
          }, p.out ? 'Faire revenir' : 'Éliminer'),
          h('button', { type: 'button', class: 'btn primary', onclick: () => dlg.close() }, 'Fermer')));
    });

    draw();
    const dlg = openDialog(root, { class: `turn-${turn}`, 'aria-label': name(id) }, body);
  }

  // Les boutons d'une zone ne sont jamais recréés : un appui long survit aux mises à jour.
  function zone(id, { col, row, wide, turn }) {
    const who = name(id);
    const life = h('output', { class: 'mtg-life' });
    const delta = h('span', { class: 'mtg-delta' });
    const badges = h('div', { class: 'mtg-badges' });
    let deltaTimer = null;

    const clear = () => { clearTimeout(deltaTimer); delta.textContent = ''; };
    const step = (sign) => (n) => attempt(() => {
      const total = tapper.tap({ kind: 'life', playerId: id, n: sign * n });
      clear();
      delta.textContent = total ? signed(total) : '';
      deltaTimer = setTimeout(clear, DELTA_MS);
      update();
    });
    const half = (sign, text, action) => pressable(h('button', {
      type: 'button', class: `mtg-half ${action}`, 'aria-label': `${who} : ${action === 'less' ? 'retirer' : 'ajouter'} 1 point de vie`,
    }, h('span', { 'aria-hidden': 'true' }, text)), step(sign));
    const halves = [half(-1, '−', 'less'), half(1, '+', 'more')];

    const el = h('div', {
      class: 'mtg-zone', role: 'group', 'aria-label': who,
      style: `grid-column:${wide ? '1 / -1' : col};grid-row:${row === 1 ? 1 : row + 1}`,
    }, h('div', { class: `mtg-face turn-${turn}` },
      halves,
      h('button', { type: 'button', class: 'mtg-name', 'aria-label': `${who} : détail`, onclick: () => openDetail(id, turn) },
        h('span', {}, who),
        options.decks[id] && h('small', {}, options.decks[id])),
      h('div', { class: 'mtg-count' }, life, delta),
      badges));

    function draw(p) {
      const reason = p.out ? null : outReason(p, name);
      const worst = Math.max(0, ...Object.values(p.damage).flat());
      el.classList.toggle('out', p.out);
      for (const b of halves) b.disabled = p.out;
      life.textContent = signed(p.life).replace('+', '');
      fill(badges,
        p.out && h('span', { class: 'badge' }, 'Hors jeu'),
        reason ? h('button', { type: 'button', class: 'btn danger mtg-kill', onclick: () => act({ kind: 'out', playerId: id }) },
          h('span', {}, 'Éliminer', h('small', {}, reason)))
          : [
            p.poison > 0 && h('span', { class: 'badge' }, plural(p.poison, 'poison')),
            worst > 0 && h('span', { class: 'badge' }, `Cmdt ${worst} / 21`),
          ]);
    }
    return { el, draw, clear };
  }

  function undo() {
    const last = game().deals.at(-1);
    if (!last) return;
    attempt(() => {
      store.deleteDeal(gameId, last.id);
      tapper.forget();
      zones.forEach((z) => z.clear());
      toast(`Annulé : ${describeAction(last, name)}`);
      update();
    });
  }
  const undoButton = h('button', { type: 'button', class: 'btn small', onclick: undo }, 'Annuler');
  const finish = () => askWinner(root, game(), name, (winnerIds) => {
    attempt(() => { finishWith(store, gameId, winnerIds); ctx.render(); });
  });
  const endButton = h('button', { type: 'button', class: 'btn small mtg-end', onclick: finish });
  const bar = h('div', { class: 'mtg-bar' }, undoButton, endButton,
    h('button', { type: 'button', class: 'btn small', onclick: () => openTools(ctx, gameId, { root, undo, finish }) }, 'Outils'));

  const places = seats(playerIds.length);
  const zones = playerIds.map((id, i) => zone(id, places[i]));
  const rows = Math.max(...places.map((s) => s.row));
  root.style.gridTemplateRows = `minmax(0, 1fr) auto repeat(${rows - 1}, minmax(0, 1fr))`;

  function update() {
    const { players, alive } = gameState(game());
    zones.forEach((z, i) => z.draw(players[i]));
    undoButton.disabled = !game().deals.length;
    endButton.hidden = alive.length !== 1;
    endButton.textContent = alive.length === 1 ? `${name(alive[0])} gagne : terminer` : '';
  }

  fill(root, zones.slice(0, places.filter((s) => s.row === 1).length).map((z) => z.el), bar,
    zones.slice(places.filter((s) => s.row === 1).length).map((z) => z.el));
  update();
  queueMicrotask(() => keepAwake(root)); // une fois la page affichée par l'app
  return root;
}
