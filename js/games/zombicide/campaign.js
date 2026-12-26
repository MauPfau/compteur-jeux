// Écran d'une campagne de Zombicide : équipe, prochaine mission et historique, en cours ou terminée.
import { h, header, banner, confirmDialog, fill, fmtDate, plural, toast } from '../../ui.js';
import { pendingDeal } from '../../results.js';
import { removeGame } from '../../views/home.js';
import { settingsLink } from '../../views/settings.js';
import { CAMPAIGNS, MISSIONS } from './data.js';
import {
  MAX_TEAM, campaignState, describeEntry, freeSurvivors, isPending, missionName, nextMemberId, nextMission, replaceable, rewardsDue,
  suggestEnd, wonMissions,
} from './state.js';
import { noPick, openDialog, pickedName, playerSelect, recapList, select, survivorPicker } from './fields.js';
import { openMember } from './member.js';
import { pastRecap } from './report.js';

export function finishWith(store, gameId, won) {
  store.addDeal(gameId, { kind: 'end', won });
  store.finishGame(gameId);
}

/** Rouvre la campagne, et retire sa fin de l'historique : la dernière entrée redevient celle qu'on peut corriger. */
export function reopen(store, gameId) {
  store.reopenGame(gameId);
  const last = store.game(gameId).deals.at(-1);
  if (last?.kind === 'end') store.deleteDeal(gameId, last.id);
}

export function campaignView(ctx, gameId) {
  const { type, store, render, link, go } = ctx;
  const game = store.game(gameId);
  if (!game) throw new Error('Partie introuvable.');
  const { members, penny, result } = campaignState(game);
  const { campaign, keepGear } = game.options;
  const finished = !!game.finishedAt;
  const alive = members.filter((m) => m.alive);
  const dead = members.filter((m) => !m.alive);
  const pending = finished ? null : pendingDeal(type, game);
  const entry = link(`/partie/${gameId}/donne`);
  const redraw = () => render({ keepScroll: true });
  const root = h('section', { class: 'page' });

  /** Une autre page a pu changer la campagne : on le dit et on se remet à jour. */
  function attempt(fn) {
    try {
      fn();
    } catch (err) {
      toast(err.message, 'error');
    }
    redraw();
  }

  function banners() {
    const won = wonMissions(game).size;
    const next = nextMission(game);
    return banner([
      campaign === 'hendrix' ? `${plural(won, 'mission')} sur ${MISSIONS.hendrix.length}` : `${plural(won, 'mission')} réussie${won > 1 ? 's' : ''}`,
      finished ? { won: 'Campagne gagnée', lost: 'Campagne perdue' }[result] ?? 'Campagne terminée' : next && `Prochaine : ${missionName(next, game.options)}`,
      penny !== null && `Penny est ${penny ? 'en vie' : 'morte'}`,
    ]);
  }

  const memberCard = (m) => {
    const due = rewardsDue(m);
    const gains = [
      m.skills.length > 0 && `${plural(m.skills.length, 'compétence')}`,
      m.bonus > 0 && `${m.bonus} action${m.bonus > 1 ? 's' : ''} bonus`,
    ].filter(Boolean).join(' · ');
    return h('li', {}, h('button', { type: 'button', class: 'list-item zc-member', onclick: () => openMember(ctx, root, gameId, m.id) },
      h('span', { class: 'grow' },
        h('span', { class: 'item-title' }, m.survivor),
        m.playerId && h('span', { class: 'muted' }, ` · ${store.playerName(m.playerId)}`),
        gains && h('small', {}, gains),
        keepGear && m.gear.length > 0 && h('small', { class: 'muted' }, m.gear.join(', ')),
        due > 0 && !finished && h('small', { class: 'zc-due' }, `${plural(due, 'récompense')} à choisir`)),
      h('span', { class: 'zc-score' }, h('strong', {}, m.xp), h('small', { class: 'muted' }, 'exp.'))));
  };

  // Fin de campagne
  const end = (won) => attempt(() => finishWith(store, gameId, won));
  function askEnd() {
    const dlg = openDialog(root, 'Terminer la campagne', h('div', {},
      h('h2', {}, 'Terminer la campagne'),
      h('p', {}, 'Elle reste dans l\'historique et peut être rouverte.'),
      h('div', { class: 'zc-stack' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => { dlg.close(); end(true); } }, 'Campagne gagnée'),
        h('button', { type: 'button', class: 'btn', onclick: () => { dlg.close(); end(false); } }, 'Campagne perdue'),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => dlg.close() }, 'Annuler'))));
  }
  function endCard() {
    const hint = !finished && !pending && suggestEnd(game);
    return hint && h('div', { class: 'card zc-hint', role: 'status' },
      h('p', { class: 'item-title' }, `${hint.reason} La campagne semble ${hint.won ? 'gagnée' : 'perdue'}.`),
      h('button', { type: 'button', class: 'btn primary block', onclick: () => end(hint.won) }, `Terminer : campagne ${hint.won ? 'gagnée' : 'perdue'}`));
  }

  // Nouveau survivant
  function askSurvivor() {
    const players = game.playerIds.map((id) => ({ id, name: store.playerName(id) }));
    const open = replaceable(game);
    const free = freeSurvivors(game);
    let pick = noPick();
    let replaces = open[0]?.id ?? null;
    let playerId = open[0]?.playerId ?? null;
    const body = h('div', {});
    const draw = () => fill(body,
      h('h2', {}, 'Ajouter un survivant'),
      h('p', { class: 'fold-label' }, 'Personnage'),
      survivorPicker({ pick, free, none: 'Choisis…', label: 'Personnage', key: 'join', onChange: (next) => { pick = next; draw(); } }),
      h('p', { class: 'fold-label' }, 'Joueur'),
      playerSelect({ players, value: playerId, label: 'Joueur', key: 'join-player', onChange: (id) => { playerId = id; } }),
      open.length > 0 && [
        h('p', { class: 'fold-label' }, 'Remplace'),
        select({
          options: [['', 'Personne'], ...open.map((m) => [m.id, m.survivor])], value: replaces ?? '', label: 'Remplace', key: 'join-replaces',
          onChange: (id) => { replaces = id || null; },
        }),
        h('p', { class: 'hint' }, 'Un remplaçant reprend seulement les hauts faits du mort.'),
      ],
      h('div', { class: 'row end zc-actions' },
        h('button', { type: 'button', class: 'btn ghost', onclick: () => dlg.close() }, 'Annuler'),
        h('button', { type: 'button', class: 'btn primary', onclick: add }, 'Ajouter')));
    function add() {
      const survivor = pickedName(pick);
      if (!survivor) {
        toast('Choisis un personnage.', 'error');
        return;
      }
      dlg.close();
      attempt(() => store.addDeal(gameId, { kind: 'join', member: { id: nextMemberId(members), survivor, playerId }, replaces }));
    }
    draw();
    const dlg = openDialog(root, 'Ajouter un survivant', body);
  }

  // Historique
  async function undo(deal) {
    const what = describeEntry(deal, game);
    const question = isPending(deal) ? 'Abandonner ce bilan ? Ce qui y est noté sera perdu.' : `Retirer « ${what} » ? Les fiches reviennent à leur état d'avant.`;
    if (!await confirmDialog(question, { ok: isPending(deal) ? 'Abandonner' : 'Retirer', danger: true })) return;
    attempt(() => { store.deleteDeal(gameId, deal.id); toast('Entrée retirée.'); });
  }
  function historyEntry(deal, i) {
    const last = !finished && i === game.deals.length - 1;
    const title = h('span', { class: 'zc-title' },
      h('span', { class: 'item-title' }, describeEntry(deal, game)), h('span', { class: 'muted small' }, fmtDate(deal.createdAt)));
    return h('li', { class: 'card zc-entry' },
      deal.kind === 'mission' && !isPending(deal)
        ? h('details', {}, h('summary', {}, title), deal.penny === false && h('p', { class: 'zc-recap' }, 'Penny est morte.'), recapList(pastRecap(game, deal)))
        : h('div', {}, title),
      last && h('div', { class: 'row end' },
        h('button', { type: 'button', class: 'btn small ghost danger-text', onclick: () => undo(deal) }, isPending(deal) ? 'Abandonner' : 'Retirer'),
        deal.kind === 'mission' && !isPending(deal) && h('a', { class: 'btn small', href: `${entry}/${deal.id}` }, 'Corriger')));
  }

  async function askReopen() {
    if (await confirmDialog('Rouvrir la campagne pour la continuer ?', { ok: 'Rouvrir' })) attempt(() => reopen(store, gameId));
  }

  return fill(root,
    header(CAMPAIGNS[campaign], { back: link('/') }),
    banners(),
    endCard(),
    h('h2', {}, 'Équipe'),
    alive.length ? h('ul', { class: 'list' }, alive.map(memberCard)) : h('p', { class: 'empty' }, 'Plus aucun survivant en vie.'),
    dead.length > 0 && h('details', { class: 'fold card' }, h('summary', {}, `Morts : ${dead.map((m) => m.survivor).join(', ')}`),
      h('ul', { class: 'list' }, dead.map(memberCard))),
    !finished && !pending && alive.length < MAX_TEAM
      && h('button', { type: 'button', class: 'btn block zc-gap', onclick: askSurvivor }, 'Ajouter un survivant'),
    h('h2', {}, 'Historique'),
    game.deals.length
      ? h('ul', { class: 'list' }, game.deals.map(historyEntry).reverse())
      : h('p', { class: 'empty' }, 'Aucune mission pour l\'instant.'),
    settingsLink(ctx, game),
    !finished && !pending && h('button', { type: 'button', class: 'btn ghost block', onclick: askEnd }, 'Terminer la campagne'),
    finished && h('button', { type: 'button', class: 'btn block zc-gap', onclick: askReopen }, 'Rouvrir la campagne'),
    h('button', { type: 'button', class: 'btn ghost block danger-text', onclick: () => removeGame(ctx, game) }, 'Supprimer cette campagne'),
    !finished && (pending || alive.length > 0) && h('div', { class: 'sticky-action' },
      h('button', { type: 'button', class: 'btn primary block big', onclick: () => go(entry) }, pending ? 'Reprendre le bilan' : 'Terminer une mission')));
}
