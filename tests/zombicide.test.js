// Zombicide : progression des survivants, bilan de mission, statistiques et sauvegarde.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS, SURVIVORS } from '../js/games/zombicide/data.js';
import {
  CAMPAIGN_DEFAULTS, DEFAULTS, campaignState, cleanDeal, cleanOptions, countMissions, describeEntry, fixFor, freeSurvivors, homeText, isPending,
  liveText, mapDeal, nextMemberId, nextMission, rewardsDue, suggestEnd, validateChange, validateDeal, validateNew, validateOptions,
} from '../js/games/zombicide/state.js';
import { createStore, memoryStorage } from '../js/store.js';
import { zombicide } from '../js/games/zombicide/index.js';
import { finishWith, reopen } from '../js/games/zombicide/campaign.js';
import { addText, chosenRewards, finalDeal, firstOpen, newDraft, pastRecap, recap, reopenDraft, reportProblem } from '../js/games/zombicide/report.js';
import { zombicideStats } from '../js/games/zombicide/stats.js';

const team = [{ id: 'm1', survivor: 'Michelle', playerId: 'a' }, { id: 'm2', survivor: 'Homelander', playerId: 'b' }];
const game = (deals, extra) => ({ playerIds: ['a', 'b'], options: { ...DEFAULTS, team }, finishedAt: null, deals, ...extra });
const rep = (memberId, over = {}) => ({ memberId, state: 'up', orange: false, red: false, extra: 0, rewards: [], gear: [], feats: [], replacement: null, ...over });
const mission = (id, reports, over = {}) => ({ kind: 'mission', mission: id, won: true, penny: true, done: true, reports, ...over });
const of = (g, id) => campaignState(g).members.find((m) => m.id === id);
const m1 = mission('h1', [
  rep('m1', { orange: true, red: true, rewards: [{ kind: 'skill', name: 'Lifesaver' }], gear: [{ name: 'Machette', kept: true }, { name: 'Pistolet', kept: false }], feats: ['Contaminé'] }),
  rep('m2', { orange: true }),
]);
const deathOf = (playerId) => mission('h2', [
  rep('m1', { state: 'dead', orange: true, replacement: { id: 'm3', survivor: 'Karl', playerId } }), rep('m2', { state: 'absent' })]);
const death = deathOf('a');

test('une mission met les fiches à jour', () => {
  assert.deepEqual(of(game([m1]), 'm1'), { id: 'm1', survivor: 'Michelle', playerId: 'a', alive: true, diedIn: null,
    xp: 2, skills: ['Lifesaver'], bonus: 0, gear: ['Machette'], feats: ['Contaminé'], played: 1 });
  assert.equal(of(game([m1]), 'm2').xp, 1);
});
test('K.-O. : matériel perdu, survivant gardé', () => {
  const s = of(game([m1, mission('h2', [rep('m1', { state: 'ko' }), rep('m2')])]), 'm1');
  assert.deepEqual([s.alive, s.gear, s.xp], [true, [], 2]);
});
test('n\'a pas joué : rien ne change', () => {
  const s = of(game([m1, mission('h2', [rep('m1', { state: 'absent' }), rep('m2')])]), 'm1');
  assert.deepEqual([s.gear, s.xp, s.played], [['Machette'], 2, 1]);
});
test('mort et remplaçant, puis annulation', () => {
  const g = game([m1, death]);
  assert.deepEqual([of(g, 'm1').alive, of(g, 'm1').diedIn], [false, 'h2']);
  assert.deepEqual(of(g, 'm3'), { id: 'm3', survivor: 'Karl', playerId: 'a', alive: true, diedIn: null,
    xp: 0, skills: [], bonus: 0, gear: [], feats: ['Contaminé'], played: 0 });
  const undone = game([m1]);
  assert.equal(of(undone, 'm3'), undefined);
  assert.deepEqual([of(undone, 'm1').alive, of(undone, 'm1').gear], [true, ['Machette']]);
});
test('bilan en attente : rien n\'est encore compté', () => {
  const draft = { ...m1, done: false, reports: [rep('m1', { orange: true }), rep('m2', { state: null })] };
  assert.ok(isPending(draft));
  assert.deepEqual(validateDeal(cleanDeal(draft), ['a', 'b'], game([]).options), []);
  assert.equal(of(game([draft]), 'm1').xp, 0);
  assert.equal(nextMission(game([draft])), 'h1');
});
test('récompenses dues : oubliées ou deux paliers d\'un coup', () => {
  const due = (xp, skills, bonus) => rewardsDue({ xp, skills, bonus });
  assert.deepEqual([due(1, [], 0), due(2, [], 0), due(5, [], 0), due(5, ['x'], 1), due(20, [], 0), due(0, ['x'], 0)], [0, 1, 2, 0, 7, 0]);
});
test('correction et arrivée', () => {
  const g = game([m1, { kind: 'fix', memberId: 'm1', xp: 7, gear: [] }, { kind: 'join', member: { id: 'm3', survivor: 'Karl', playerId: null }, replaces: null }]);
  assert.deepEqual([of(g, 'm1').xp, of(g, 'm1').gear, of(g, 'm1').skills], [7, [], ['Lifesaver']]);
  assert.deepEqual([of(g, 'm3').alive, of(g, 'm3').feats], [true, []]);
  assert.equal(countMissions(g), 1);
});
test('entrées refusées', () => {
  const { options } = game([]);
  const ok = (d, o = options) => validateDeal(cleanDeal(d), ['a', 'b'], o).length === 0;
  assert.ok(ok(m1));
  assert.ok(!ok(mission('b3', [rep('m1')])), 'mission d\'une autre campagne');
  assert.ok(!ok(mission('h1', [rep('m1', { red: true })])), 'Rouge sans Orange');
  assert.ok(!ok(mission('h1', [rep('m1', { state: null })])), 'survivant non rempli');
  assert.ok(!ok(mission('h1', [rep('m1', { gear: [{ name: 'Machette', kept: null }] })])), 'carte non validée');
  assert.ok(!ok(mission('h1', [rep('m1'), rep('m1')])));
  assert.ok(!ok({ kind: 'fix', memberId: 'm1', xp: -1 }));
  assert.ok(!ok({ kind: 'autre' }));
});
test('entrées refusées selon la campagne', () => {
  assert.equal(validateNew(m1, game([])), null);
  assert.ok(validateNew(mission('h1', [rep('m1')]), game([])), 'il manque un survivant vivant');
  assert.ok(validateNew(mission('h3', [rep('m1'), rep('m2')]), game([m1, death])), 'm1 est mort');
  const join = (survivor, id = 'm9') => ({ kind: 'join', member: { id, survivor, playerId: null }, replaces: null });
  assert.equal(validateNew(join('Wayne'), game([])), null);
  assert.ok(validateNew(join('michelle'), game([])), 'déjà dans la campagne');
  assert.ok(validateNew(join('Wayne', 'm1'), game([])));
  const full = { ...DEFAULTS, team: SURVIVORS.hendrix.map((survivor, i) => ({ id: `m${i + 1}`, survivor, playerId: null })) };
  assert.ok(validateNew(join('Amy'), game([], { options: full })), 'déjà 6 vivants');
});
test('prochaine mission et fin proposée', () => {
  assert.equal(nextMission(game([m1])), 'h2');
  assert.equal(nextMission(game([{ ...m1, won: false }])), 'h1');
  assert.equal(suggestEnd(game([m1])), null);
  assert.equal(suggestEnd(game([{ ...m1, penny: false }])).won, false);
  assert.equal(suggestEnd(game([mission('h1', [rep('m1', { state: 'ko' }), rep('m2', { state: 'ko' })])])).reason, 'Plus personne debout.');
  assert.equal(suggestEnd(game([mission('h1', [rep('m1', { state: 'ko' }), rep('m2', { state: 'absent' })])])), null);
  assert.equal(suggestEnd(game([{ ...m1, mission: 'h10' }])).won, true);
});
test('réglages : équipe figée après la première entrée, joueur modifiable', () => {
  const { options } = game([]);
  const swap = [{ ...team[0], survivor: 'Karl' }, team[1]];
  assert.equal(validateChange({ ...options, team: swap }, game([])), null);
  assert.ok(validateChange({ ...options, team: swap }, game([m1])));
  assert.ok(validateChange({ ...options, campaign: 'base' }, game([m1])));
  assert.equal(validateChange({ ...options, keepGear: false, team: [{ ...team[0], playerId: 'b' }, team[1]] }, game([m1])), null);
  assert.ok(validateOptions({ ...options, team: [] }));
  assert.ok(validateOptions({ ...options, team: [team[0], { ...team[1], survivor: 'MICHELLE' }] }));
});
test('import : les joueurs suivent dans l\'équipe et les remplaçants', () => {
  const up = (id) => id.toUpperCase();
  assert.deepEqual(cleanOptions(game([]).options, ['A', 'B'], up).team.map((m) => m.playerId), ['A', 'B']);
  assert.equal(mapDeal(death, up).reports[0].replacement.playerId, 'A');
  assert.equal(mapDeal({ kind: 'join', member: { id: 'm4', survivor: 'Riley', playerId: null }, replaces: null }, up).member.playerId, null);
});
test('jeu de base : 26 missions, ni Penny ni extension', () => {
  const options = { ...DEFAULTS, campaign: 'base', ...CAMPAIGN_DEFAULTS.base, team };
  const g = game([mission('b0', [rep('m1', { gear: null }), rep('m2', { gear: null })], { penny: null })], { options });
  assert.deepEqual(validateDeal(cleanDeal(g.deals[0]), ['a', 'b'], options), []);
  assert.equal(campaignState(g).penny, null);
  assert.equal(MISSIONS.base.length, 26);
  assert.deepEqual(Object.keys(freeSurvivors(g)), ['base']);
});
test('textes', () => {
  assert.equal(liveText(game([m1])), 'Fort Hendrix · prochaine : M2 Digital Clues');
  assert.deepEqual(homeText(game([m1]), (id) => id.toUpperCase()), { title: 'Fort Hendrix', detail: 'A et B · 1 mission', status: 'Non terminée' });
  assert.equal(homeText(game([m1, { kind: 'end', won: false }], { finishedAt: 1 }), String).status, 'Perdue');
  assert.equal(describeEntry(m1, game([m1])), 'M1 Gathering the Braves : réussie');
});
test('ressusciter ou remplacer : jamais plus de 6 vivants, jamais deux successeurs', () => {
  const lone = { kind: 'join', member: { id: 'm4', survivor: 'Riley', playerId: null }, replaces: 'm1' };
  assert.ok(validateNew(lone, game([m1])), 'm1 est vivant');
  assert.ok(validateNew(lone, game([m1, death])), 'm1 a déjà un remplaçant');
  const plain = mission('h2', [rep('m1', { state: 'dead' }), rep('m2')]);
  assert.equal(validateNew(lone, game([m1, plain])), null);
  assert.deepEqual(of(game([m1, plain, lone]), 'm4').feats, ['Contaminé']);
});

const play = (over = {}) => {
  const store = createStore(zombicide, memoryStorage());
  const [a, b] = ['Anne', 'Tom'].map((n) => store.addPlayer(n).id);
  const g = store.createGame([a, b], { ...DEFAULTS, team: [{ ...team[0], playerId: a }, { ...team[1], playerId: b }], ...over });
  return { store, g, a, b, deals: () => store.game(g.id).deals };
};
test('terminer puis rouvrir : aucune trace de la fin', () => {
  const { store, g, deals } = play();
  store.addDeal(g.id, m1);
  finishWith(store, g.id, true);
  assert.equal(campaignState(store.game(g.id)).result, 'won');
  reopen(store, g.id);
  assert.deepEqual(deals().map((d) => d.kind), ['mission']);
  assert.equal(store.game(g.id).finishedAt, null);
});
test('export puis import, avec un joueur de même nom', () => {
  const { store, g, a } = play();
  store.addDeal(g.id, m1);
  store.addDeal(g.id, deathOf(a));
  const to = createStore(zombicide, memoryStorage());
  const local = to.addPlayer('anne').id;
  to.importData(store.exportData());
  const { members } = campaignState(to.games()[0]);
  assert.deepEqual(members.filter((m) => m.playerId === local).map((m) => m.survivor), ['Michelle', 'Karl']);
  assert.equal(members.find((m) => m.survivor === 'Michelle').xp, 3);
});
test('statistiques', () => {
  const { store, g, a } = play();
  store.addDeal(g.id, m1);
  store.addDeal(g.id, { ...deathOf(a), won: false });
  const { players, survivors } = zombicideStats(store.getState());
  assert.deepEqual(players.find((p) => p.id === a), { id: a, name: 'Anne', campaigns: 1, missions: 2, won: 1, lost: 1 });
  assert.deepEqual(survivors.find((s) => s.name === 'Michelle'), { name: 'Michelle', missions: 2, reds: 1, deaths: 1 });
});
test('correction : seulement les valeurs changées, et rien si rien ne change', () => {
  const member = of(game([m1]), 'm1');
  assert.equal(fixFor(member, { ...member }), null);
  assert.deepEqual(fixFor(member, { ...member, xp: 4, gear: ['Machette', 'Hache'] }), { kind: 'fix', memberId: 'm1', xp: 4, gear: ['Machette', 'Hache'] });
});

test('brouillon : survivants vivants, matériel à valider', () => {
  const draft = newDraft(game([m1]));
  assert.deepEqual([draft.mission, draft.won, draft.penny, draft.done], ['h2', true, true, false]);
  assert.deepEqual(draft.reports.map((r) => [r.memberId, r.state]), [['m1', null], ['m2', null]]);
  assert.deepEqual(draft.reports[0].gear, [{ name: 'Machette', kept: null }]);
  assert.equal(newDraft(game([m1], { options: { ...DEFAULTS, team, keepGear: false } })).reports[0].gear, null);
  assert.deepEqual(newDraft(game([m1, death])).reports.map((r) => r.memberId), ['m2', 'm3']);
});
test('bilan interrompu : repris au bon survivant, fiches intactes', () => {
  const { store, g } = play();
  const draft = newDraft(store.game(g.id));
  const saved = store.addDeal(g.id, draft);
  const reports = [rep('m1', { orange: true }), draft.reports[1]];
  store.updateDeal(g.id, saved.id, { ...draft, reports });
  const again = store.game(g.id).deals[0];
  assert.equal(firstOpen(again), 1);
  assert.equal(of(store.game(g.id), 'm1').xp, 0);
  assert.throws(() => store.addDeal(g.id, m1), /attend ses résultats/);
  store.updateDeal(g.id, saved.id, { ...draft, done: true, reports: [reports[0], rep('m2')] });
  assert.equal(of(store.game(g.id), 'm1').xp, 1);
});
test('texte tapé sans toucher « Ajouter » : gardé', () => {
  const make = (name) => ({ name, kept: true });
  assert.deepEqual(addText([], ' Hache ', make), [{ name: 'Hache', kept: true }]);
  assert.deepEqual(addText(['x'], '  '), ['x']);
});
test('rapport incomplet', () => {
  assert.equal(reportProblem(rep('m1', { state: null })), 'Indique son état.');
  assert.equal(reportProblem(rep('m1', { gear: [{ name: 'Machette', kept: null }] })), 'Gardée ou perdue : Machette ?');
  assert.equal(reportProblem(rep('m1', { state: 'ko', gear: [{ name: 'Machette', kept: null }] })), null);
  assert.equal(reportProblem(rep('m1', { state: 'absent' })), null);
});
test('résumé avant de valider', () => {
  assert.deepEqual(recap(game([]), m1), [
    { name: 'Michelle', lines: ['+2 expérience (2)', 'Compétence : Lifesaver', 'Garde : Machette', 'Perd : Pistolet', 'Haut fait : Contaminé'] },
    { name: 'Homelander', lines: ['+1 expérience (1)'] },
  ]);
  assert.deepEqual(recap(game([m1]), death), [
    { name: 'Michelle', lines: ['Mort', 'Remplaçant : Karl'] }, { name: 'Homelander', lines: ['N\'a pas joué'] },
  ]);
});
test('résumé : K.-O., récompense oubliée, aucun changement', () => {
  const ko = mission('h1', [rep('m1', { state: 'ko', orange: true, red: true }), rep('m2')]);
  assert.deepEqual(recap(game([]), ko), [
    { name: 'Michelle', lines: ['+2 expérience (2)', 'K.-O. : matériel perdu', 'Récompense à choisir'] },
    { name: 'Homelander', lines: ['Aucun changement'] },
  ]);
});
test('bilan repris au survivant dont une carte reste à valider', () => {
  const unsure = rep('m1', { gear: [{ name: 'Machette', kept: null }] });
  assert.equal(firstOpen(mission('h2', [unsure, rep('m2')])), 0);
  assert.equal(firstOpen(mission('h2', [rep('m1'), rep('m2')])), 2);
});
test('avant d\'enregistrer : récompenses en trop retirées, remplaçants numérotés', () => {
  const both = [{ kind: 'bonus' }, { kind: 'skill', name: 'Destiny' }];
  const riley = { survivor: 'Riley', playerId: null };
  const draft = mission('h1', [
    rep('m1', { orange: true, red: true, rewards: both }), rep('m2', { orange: true, rewards: both }),
  ]);
  assert.deepEqual(finalDeal(game([]), draft).reports.map((r) => r.rewards.length), [1, 0]);
  const dead = mission('h1', [
    rep('m1', { state: 'dead', orange: true, red: true, rewards: both, replacement: { ...riley, survivor: 'Karl' } }),
    rep('m2', { state: 'dead', replacement: riley }),
  ]);
  const { reports } = finalDeal(game([]), dead);
  assert.deepEqual(reports.map((r) => [r.rewards.length, r.replacement.id]), [[0, 'm3'], [0, 'm4']]);
});
const unsure = [{ name: 'Machette', kept: null }];
test('bilan rouvert : K.-O., mort ou absent retrouve son matériel à valider s\'il est debout en fait', () => {
  for (const state of ['ko', 'dead', 'absent']) {
    for (const done of [false, true]) {
      const { store, g } = play();
      store.addDeal(g.id, m1);
      const before = structuredClone(store.game(g.id));
      const saved = store.addDeal(g.id, mission('h2', [rep('m1', { state }), rep('m2')], { done }));
      assert.deepEqual(saved.reports[0].gear, []);
      const [first, second] = reopenDraft(before, saved).reports;
      assert.deepEqual([first.state, first.gear], [state, unsure], `${state}, validé : ${done}`);
      assert.equal(reportProblem({ ...first, state: 'up' }), 'Gardée ou perdue : Machette ?');
      assert.deepEqual(second.gear, []);
    }
  }
});
test('bilan rouvert : les réponses déjà données sont gardées', () => {
  const gear = [{ name: 'Machette', kept: false }, { name: 'Hache', kept: true }];
  assert.deepEqual(reopenDraft(game([m1]), mission('h2', [rep('m1', { gear }), rep('m2')], { done: false })).reports[0].gear, gear);
});
test('« Garder le matériel » changé pendant un bilan : le brouillon suit, un bilan validé non', () => {
  const withGear = (keepGear) => game([m1], { options: { ...DEFAULTS, team, keepGear } });
  const reports = [rep('m1', { gear: null }), rep('m2', { state: null, gear: null })];
  const on = reopenDraft(withGear(true), mission('h2', reports, { done: false }));
  assert.deepEqual(on.reports.map((r) => r.gear), [unsure, []]);
  assert.equal(firstOpen(on), 0);
  const off = reopenDraft(withGear(false), mission('h2', [rep('m1', { gear: unsure }), rep('m2', { state: 'ko' })], { done: false }));
  assert.deepEqual(off.reports.map((r) => r.gear), [null, null]);
  assert.equal(reopenDraft(withGear(true), mission('h2', [rep('m1', { gear: null }), rep('m2')])).reports[0].gear, null);
});
test('résumé : une carte retirée de la liste est annoncée perdue', () => {
  const lines = (gear) => recap(game([m1]), mission('h2', [rep('m1', { gear }), rep('m2')]))[0].lines;
  assert.deepEqual(lines([]), ['Perd : Machette']);
  assert.deepEqual(lines(null), ['Perd : Machette']);
  assert.deepEqual(lines([{ name: 'Machette', kept: true }]), ['Garde : Machette']);
});
test('résumé d\'une ancienne mission : les fiches de ce moment-là', () => {
  const again = { ...m1, mission: 'h3' };
  const g = game([m1, { kind: 'fix', memberId: 'm1', xp: 9 }, again]);
  assert.deepEqual(pastRecap(g, m1), recap(game([]), m1));
  assert.equal(pastRecap(g, again)[0].lines[0], '+2 expérience (11)');
});
test('Penny morte : le bilan suivant la garde morte', () => {
  assert.equal(newDraft(game([{ ...m1, penny: false }])).penny, false);
});
test('fiche corrigée dans une autre page avant le premier « Suivant » : bilan à recommencer', () => {
  const { store, g } = play();
  store.addDeal(g.id, m1);
  const stale = newDraft(store.game(g.id));
  store.addDeal(g.id, { kind: 'fix', memberId: 'm1', gear: ['Machette', 'Hache'] });
  assert.throws(() => store.addDeal(g.id, stale), /autre page/);
  store.addDeal(g.id, newDraft(store.game(g.id)));
});
test('récompense masquée après une baisse d\'expérience : pas enregistrée', () => {
  const choices = [{ choice: '', text: '' }, { choice: 'bonus', text: '' }, { choice: '*', text: ' Tireur ' }, { choice: 'Destiny', text: '' }];
  assert.deepEqual(chosenRewards(choices, 1), []);
  assert.deepEqual(chosenRewards(choices, 4), [{ kind: 'bonus' }, { kind: 'skill', name: 'Tireur' }, { kind: 'skill', name: 'Destiny' }]);
});
test('import : une campagne incohérente est refusée, une vraie passe', () => {
  const importing = (deals, finishedAt = null) => () => {
    const { store, g } = play();
    const data = JSON.parse(store.exportData());
    Object.assign(data.games[0], { deals, finishedAt });
    createStore(zombicide, memoryStorage()).importData(JSON.stringify(data));
    return g;
  };
  const join = (id, survivor) => ({ kind: 'join', member: { id, survivor, playerId: null }, replaces: null });
  assert.throws(importing([mission('h1', [rep('m1'), rep('m8', { state: null })], { done: false })]), /refusée/);
  assert.throws(importing([m1, join('m1', 'Wayne')]), /refusée/);
  assert.doesNotThrow(importing([m1, deathOf(null), join('m4', 'Wayne'), { kind: 'fix', memberId: 'm1', alive: true }, { kind: 'end', won: false }], 1));
});
test('numéro du prochain survivant : toujours valide', () => {
  const ids = (...list) => list.map((id) => ({ id }));
  assert.equal(nextMemberId([]), 'm1');
  assert.equal(nextMemberId(ids('m1', 'm2')), 'm3');
  assert.equal(nextMemberId(ids('m2', 'm3')), 'm4');
  assert.equal(nextMemberId(ids('m1', 'm9999')), 'm3');
});
test('personnage tapé sans « Ajouter » : dans l\'équipe, pour le joueur le moins chargé', () => {
  const { store, g, a, b } = play({ typedSurvivor: ' Zed ' });
  const { options } = store.game(g.id);
  assert.deepEqual(options.team.at(-1), { id: 'm3', survivor: 'Zed', playerId: a });
  assert.ok(!('typedSurvivor' in options));
  store.updateOptions(g.id, { typedSurvivor: 'Ash' });
  assert.deepEqual(store.game(g.id).options.team.at(-1), { id: 'm4', survivor: 'Ash', playerId: b });
  assert.throws(() => play({ typedSurvivor: 'michelle' }), /deux fois/);
  assert.equal(play({ typedSurvivor: '  ' }).store.games()[0].options.team.length, 2);
});
