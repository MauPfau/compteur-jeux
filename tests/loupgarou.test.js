// Loup-Garou : personnages, actions, état, nuit, jour, fin de partie et statistiques.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROLES, STEPS } from '../js/games/loupgarou/roles.js';
import { PICTOS } from '../js/games/loupgarou/pictos.js';
import { DEFAULTS, cleanDeal, cleanOptions, deckProblem, mapDeal, validateChange, validateDeal } from '../js/games/loupgarou/actions.js';
import { gameState, hasPower, neighbours, nextSeat, player, remaining } from '../js/games/loupgarou/state.js';
import {
  blocked, callees, bearGrowls, draftProblem, foxAnswer, nextStep, nightPlan, nightSteps, proposeDawn, seerAnswer, targetCount, toAction,
} from '../js/games/loupgarou/night.js';
import { canVoteTwice, finishWith, followUps, reminders, reopen, replay, servantFor, suggestEnd, suggestTie, suggestVote } from '../js/games/loupgarou/day.js';
import { describeAction, homeText, journal, liveText } from '../js/games/loupgarou/texts.js';
import { loupgarouStats } from '../js/games/loupgarou/stats.js';
import { loupgarou } from '../js/games/loupgarou/index.js';
import { createGate } from '../js/games/loupgarou/tools.js';
import { createStore, memoryStorage } from '../js/store.js';

const IDS = [...'abcdefghijklmnopqrstuvwxyz'];
const count = (roles) => roles.reduce((d, r) => ({ ...d, [r]: (d[r] ?? 0) + 1 }), {});
/** Partie dont le tour de table est fait ; joueurs a, b, c… dans l'ordre. */
const table = (...roles) => ({ playerIds: IDS.slice(0, roles.length), options: { deck: count(roles) }, finishedAt: null,
  deals: roles.map((role, i) => cleanDeal({ kind: 'role', playerId: IDS[i], role })) });
const play = (g, ...actions) => ({ ...g, deals: [...g.deals, ...actions.map(cleanDeal)] });
const at = (g, ...actions) => gameState(play(g, ...actions));
const of = (s, id) => player(s, id);
const NIGHT = { kind: 'night' };
const step = (id, over = {}) => ({ kind: 'step', step: id, ...over });
const on = (id, ...targets) => step(id, { targets });
const dead = (playerId, cause = 'loups') => ({ playerId, cause });
const dawn = (...deaths) => ({ kind: 'dawn', deaths });
const out = (id, over = {}) => ({ kind: 'vote', result: 'out', playerId: id, deaths: [dead(id, 'vote')], ...over });

test('personnages : 29, 43 cartes, chacun avec sa fiche', () => {
  const all = Object.values(ROLES);
  assert.deepEqual([all.length, all.reduce((n, r) => n + r.max, 0)], [29, 43]);
  assert.ok(all.every((r) => r.name && r.short));
});
test('cartes en jeu', () => {
  assert.equal(deckProblem({ loup: 2, villageois: 3 }, 5), null);
  assert.equal(deckProblem({ loup: 2, villageois: 3 }, 6), 'Il faut 6 cartes pour 6 joueurs : il y en a 5.');
  assert.equal(deckProblem({ loup: 1, voleur: 1, villageois: 5 }, 5), null, 'Voleur : 2 cartes de plus');
  assert.equal(deckProblem({ soeur: 1, villageois: 4 }, 5), 'Les Deux Sœurs se jouent à 2 cartes.');
  assert.ok(deckProblem({ loup: 5 }, 5));
  assert.deepEqual(cleanOptions({ deck: { loup: 2, voyante: 0, inconnu: 1 } }), { deck: { loup: 2 } });
  assert.ok(validateChange({ deck: {} }, table('loup')));
});
test('tour de table', () => {
  const g = table('loup', 'voyante', 'villageois', 'villageois', 'villageois');
  const half = { ...g, deals: g.deals.slice(0, 2) };
  assert.deepEqual([gameState(half).phase, nextSeat(half), remaining(half)], ['roles', 'c', ['villageois']]);
  assert.deepEqual([gameState(g).phase, gameState(g).night, nextSeat(g)], ['day', 0, null]);
  assert.equal(gameState(table('loup', 'sectaire', 'villageois')).phase, 'setup');
  assert.equal(at(table('loup', 'sectaire', 'villageois'), { kind: 'setup', group: ['a', 'b'] }).phase, 'day');
});
test('voisins : on saute les morts et on fait le tour', () => {
  const g = table('loup', 'villageois', 'villageois', 'villageois', 'villageois');
  assert.deepEqual(neighbours(gameState(g), 'a'), { left: 'b', right: 'e' });
  assert.deepEqual(neighbours(at(g, out('b'), { kind: 'death', deaths: [dead('e', 'autre')] }), 'a'), { left: 'c', right: 'd' });
});
test('Enfant Sauvage : devient loup quand son modèle meurt', () => {
  const g = play(table('loup', 'enfant', 'villageois', 'villageois'), NIGHT, on('enfant', 'c'));
  assert.equal(of(gameState(g), 'b').wolf, false);
  assert.equal(of(at(g, dawn(dead('c'))), 'b').wolf, true);
});
test('mort de l\'Ancien par le vote : le village perd ses pouvoirs, pas les loups', () => {
  const s = at(table('infect', 'ancien', 'voyante', 'flute'), out('b'));
  assert.deepEqual([s.powersLost, hasPower(s, 'c', 'voyante'), hasPower(s, 'a', 'infect'), hasPower(s, 'd', 'flute')], [true, false, true, true]);
  assert.equal(at(table('loup', 'ancien', 'voyante'), NIGHT, dawn(dead('b'))).powersLost, false);
});
test('Ancien et Sorcière : le poison fait perdre les pouvoirs, la guérison garde sa première vie', () => {
  const g = play(table('loup', 'ancien', 'sorciere', 'voyante'), NIGHT);
  const poison = play(g, on('loups', 'd'), step('sorciere', { poison: 'b' }));
  const { deaths } = proposeDawn(gameState(poison));
  assert.deepEqual(deaths.find((d) => d.playerId === 'b'), dead('b', 'sorciere'), 'le poison le tue du premier coup');
  assert.equal(at(poison, dawn(...deaths)).powersLost, true);
  const heal = play(g, on('loups', 'b'), step('sorciere', { heal: 'b' }));
  assert.deepEqual(proposeDawn(gameState(heal)), { deaths: [], saved: [{ playerId: 'b', why: 'gueri' }] });
  assert.equal(of(at(heal, dawn()), 'b').elderHit, false);
});
test('pouvoir perdu avec l\'Ancien : une infection ne le rend pas', () => {
  const g = play(table('loup', 'infect', 'ancien', 'sorciere', 'villageois', 'villageois'), out('c'), NIGHT, on('loups', 'd'), step('infect', { choice: 'oui' }));
  const s = gameState(g);
  assert.deepEqual([of(s, 'd').wolf, hasPower(s, 'd', 'sorciere')], [true, false]);
  const before = at(table('loup', 'infect', 'ancien', 'sorciere'), NIGHT, on('loups', 'd'), step('infect', { choice: 'oui' }), dawn(), out('c'));
  assert.equal(hasPower(before, 'd', 'sorciere'), true, 'infection avant la mort de l\'Ancien : pouvoir gardé');
});
test('Enfant Sauvage : une correction du meneur tient', () => {
  const g = play(table('loup', 'enfant', 'villageois', 'villageois'), NIGHT, on('enfant', 'c'), dawn(dead('c')), { kind: 'fix', playerId: 'b', wolf: false });
  assert.equal(of(at(g, NIGHT, dawn(dead('d'))), 'b').wolf, false);
});
test('corriger, noter, faire revenir', () => {
  const s = at(table('loup', 'voyante', 'villageois'), out('b'), { kind: 'fix', playerId: 'b', alive: true, role: 'sorciere' },
    { kind: 'fix', playerId: 'a', wolf: false }, { kind: 'note', playerId: 'c', text: 'bluffe' });
  assert.deepEqual([of(s, 'b').alive, of(s, 'b').death, of(s, 'b').role, of(s, 'a').wolf, of(s, 'c').note], [true, null, 'sorciere', false, 'bluffe']);
});
test('actions refusées', () => {
  const ok = (d) => validateDeal(cleanDeal(d), ['a', 'b'], DEFAULTS).length === 0;
  for (const d of [NIGHT, dawn(), on('loups', 'a'), step('voyante', { skipped: true }), { kind: 'captain' }]) assert.ok(ok(d), JSON.stringify(d));
  for (const d of [{ kind: 'x' }, step('x'), on('loups', 'z'), dawn(dead('a', 'x')), { kind: 'role', playerId: 'a', role: 'x' },
    { kind: 'note', playerId: 'a', text: 'x'.repeat(201) }, { kind: 'setup', actor: ['loup', 'voyante', 'ancien'] }]) assert.ok(!ok(d), JSON.stringify(d));
});
test('import : tous les joueurs cités suivent', () => {
  const up = (id) => id.toUpperCase();
  assert.deepEqual(mapDeal(cleanDeal(step('sorciere', { heal: 'a', poison: 'b' })), up), step('sorciere', { heal: 'A', poison: 'B' }));
  assert.deepEqual(mapDeal(cleanDeal(on('cupidon', 'a', 'b')), up).targets, ['A', 'B']);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'death', by: 'a', deaths: [dead('b', 'chasseur')] }), up), { kind: 'death', by: 'A', deaths: [dead('B', 'chasseur')] });
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'setup', group: ['a'] }), up).group, ['A']);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'voters', playerIds: ['a'] }), up).playerIds, ['A']);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'fix', lovers: ['a', 'b'] }), up).lovers, ['A', 'B']);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'fix', heal: true }), up).heal, true);
  assert.deepEqual(mapDeal(cleanDeal({ kind: 'end', team: 'village', winnerIds: ['a'] }), up).winnerIds, ['A']);
});

test('ordre d\'appel : première nuit, puis les suivantes', () => {
  const g = play(table('comedien', 'cupidon', 'voyante', 'renard', 'juge', 'soeur', 'soeur', 'frere', 'frere', 'frere', 'enfant', 'chienloup',
    'salvateur', 'loup', 'infect', 'grandloup', 'loupblanc', 'sorciere', 'flute'), { kind: 'setup', actor: ['ancien', 'chasseur', 'idiot'] }, NIGHT);
  const first = ['comedien', 'cupidon', 'voyante', 'renard', 'juge', 'soeurs', 'freres', 'enfant', 'chienloup', 'salvateur', 'loups', 'infect', 'grandloup', 'sorciere', 'flute'];
  assert.deepEqual(nightSteps(gameState(g)), first);
  assert.equal(nextStep(gameState(g)), 'comedien');
  assert.equal(nextStep(at(g, step('comedien', { skipped: true }))), 'cupidon');
  assert.ok(nightSteps(at(g, on('cupidon', 'a', 'b'))).includes('amoureux'));
  assert.deepEqual(nightSteps(at(g, dawn(), NIGHT)), ['comedien', 'voyante', 'renard', 'salvateur', 'loups', 'loupblanc', 'infect', 'grandloup', 'sorciere', 'flute']);
});
test('Salvateur : protège, mais pas deux nuits de suite', () => {
  const g = play(table('loup', 'salvateur', 'villageois', 'villageois'), NIGHT, on('salvateur', 'c'));
  assert.deepEqual(proposeDawn(at(g, on('loups', 'c'))), { deaths: [], saved: [{ playerId: 'c', why: 'protege' }] });
  assert.equal(blocked(at(g, dawn(), NIGHT), 'salvateur', 'c'), 'Déjà protégé la nuit dernière.');
  assert.equal(blocked(at(g, dawn(), NIGHT, step('salvateur', { skipped: true }), dawn(), NIGHT), 'salvateur', 'c'), null);
});
test('Sorcière : deux potions la même nuit, une seule victime sauvée', () => {
  const g = play(table('loup', 'grandloup', 'sorciere', 'villageois', 'villageois', 'villageois'), NIGHT, on('loups', 'd'), on('grandloup', 'e'));
  const s = at(g, step('sorciere', { heal: 'd', poison: 'f' }));
  assert.deepEqual(proposeDawn(s), { deaths: [dead('e', 'grandloup'), dead('f', 'sorciere')], saved: [{ playerId: 'd', why: 'gueri' }] });
  assert.deepEqual(s.potions, { heal: false, poison: false });
});
test('amoureux : le chagrin suit', () => {
  const g = play(table('loup', 'cupidon', 'villageois', 'villageois'), NIGHT, on('cupidon', 'c', 'd'), on('loups', 'c'));
  assert.deepEqual(proposeDawn(gameState(g)).deaths, [dead('c'), dead('d', 'chagrin')]);
});
test('infection : malgré la protection, et le pouvoir reste', () => {
  const g = play(table('infect', 'voyante', 'villageois', 'salvateur'), NIGHT, on('salvateur', 'b'), on('loups', 'b'), step('infect', { choice: 'oui' }));
  const s = gameState(g);
  assert.deepEqual([proposeDawn(s).deaths, of(s, 'b').wolf, of(s, 'b').infected], [[], true, true]);
  const next = at(g, dawn(), NIGHT);
  assert.deepEqual([nightSteps(next), callees(next, 'loups')], [['voyante', 'salvateur', 'loups'], ['a', 'b']]);
});
test('Ancien : survit une fois, même à l\'infection', () => {
  const g = play(table('infect', 'ancien', 'villageois'), NIGHT, on('loups', 'b'), step('infect', { choice: 'oui' }));
  assert.deepEqual([proposeDawn(gameState(g)).saved, of(gameState(g), 'b').wolf], [[{ playerId: 'b', why: 'ancien' }], false]);
  assert.deepEqual(proposeDawn(at(g, dawn(), NIGHT, on('loups', 'b'))).deaths, [dead('b')]);
});
test('Petite Fille surprise : elle meurt à la place, même protégée', () => {
  const g = play(table('loup', 'petitefille', 'salvateur', 'villageois'), NIGHT, on('salvateur', 'b'), step('loups', { targets: ['d'], caught: true }));
  assert.deepEqual(proposeDawn(gameState(g)).deaths, [dead('b')]);
});
test('Grand-Méchant-Loup : plus de seconde victime dès qu\'un loup est mort', () => {
  const g = table('loup', 'grandloup', 'villageois', 'villageois');
  assert.ok(nightSteps(at(g, NIGHT)).includes('grandloup'));
  assert.ok(!nightSteps(at(g, out('a'), NIGHT)).includes('grandloup'));
});
test('Chevalier : le premier loup à sa gauche meurt la nuit suivante', () => {
  const g = play(table('villageois', 'chevalier', 'villageois', 'loup', 'loup'), NIGHT, on('loups', 'b'), dawn(dead('b')));
  assert.equal(of(gameState(g), 'd').alive, true);
  assert.deepEqual(proposeDawn(at(g, NIGHT)).deaths, [dead('d', 'rouille')]);
});
test('Voyante, Chien-Loup et Loup-Garou Blanc', () => {
  const g = play(table('loupblanc', 'chienloup', 'voyante', 'villageois'), NIGHT, step('chienloup', { choice: 'loups' }));
  assert.deepEqual([callees(gameState(g), 'loups'), seerAnswer(gameState(g), 'b')], [['a', 'b'], 'chienloup']);
  assert.deepEqual(proposeDawn(at(g, dawn(), NIGHT, on('loupblanc', 'b'))).deaths, [dead('b', 'blanc')]);
});
test('infecté : l\'ours grogne toujours, le Joueur de Flûte n\'est plus appelé', () => {
  const hit = (role) => play(table('infect', 'villageois', role, 'villageois', 'villageois'), NIGHT, on('loups', 'c'), step('infect', { choice: 'oui' }), dawn());
  assert.equal(bearGrowls(gameState(hit('ours'))), true);
  assert.equal(seerAnswer(gameState(hit('ours')), 'c'), 'ours', 'la carte ne change pas');
  assert.deepEqual(nightSteps(at(hit('flute'), NIGHT)), ['loups']);
});
test('Renard et Montreur d\'Ours : voisins vivants', () => {
  const g = table('renard', 'loup', 'villageois', 'ours', 'villageois', 'villageois');
  assert.deepEqual([foxAnswer(gameState(g), 'c'), foxAnswer(gameState(g), 'e')], [true, false]);
  assert.equal(at(g, NIGHT, on('renard', 'e')).foxLost, true);
  assert.equal(at(g, NIGHT, on('renard', 'c')).foxLost, false);
  assert.equal(bearGrowls(gameState(g)), false);
  assert.equal(bearGrowls(at(g, out('c'))), true);
});
test('Comédien : emprunte un pouvoir pour une nuit', () => {
  const g = play(table('loup', 'comedien', 'villageois', 'villageois'), { kind: 'setup', actor: ['voyante', 'salvateur', 'chasseur'] }, NIGHT, step('comedien', { choice: 'voyante' }));
  assert.deepEqual([nightSteps(gameState(g)), callees(gameState(g), 'voyante')], [['comedien', 'voyante', 'loups'], ['b']]);
  const s = at(g, dawn(), NIGHT);
  assert.deepEqual([s.actor, s.actorPower], [['salvateur', 'chasseur'], null]);
});
test('Voleur : prend une carte du centre, appelée la même nuit', () => {
  const g = { ...table('loup', 'voleur', 'villageois', 'villageois', 'villageois'), options: { deck: { loup: 1, voleur: 1, villageois: 3, voyante: 1, cupidon: 1 } } };
  assert.deepEqual(gameState(g).center, ['voyante', 'cupidon']);
  const s = at(g, NIGHT, step('voleur', { choice: 'cupidon' }));
  assert.deepEqual([of(s, 'b').role, of(s, 'b').first, nextStep(s)], ['cupidon', 'voleur', 'cupidon']);
});
test('fermer l\'app ou annuler : on retrouve la même étape', () => {
  const g = play(table('loup', 'voyante', 'villageois', 'villageois'), NIGHT, on('voyante', 'a'), on('loups', 'c'));
  assert.equal(nextStep(gameState(JSON.parse(JSON.stringify(g)))), null);
  const day = play(g, dawn(dead('c')));
  assert.deepEqual([gameState(day).phase, of(gameState(day), 'c').alive], ['day', false]);
  const undone = gameState({ ...day, deals: day.deals.slice(0, -1) });
  assert.deepEqual([undone.phase, nextStep(undone), of(undone, 'c').alive, proposeDawn(undone).deaths], ['night', null, true, [dead('c')]]);
});

const vote = (over) => ({ kind: 'vote', ...over });
test('vote : Idiot gracié, la charge de Capitaine disparaît', () => {
  const g = play(table('loup', 'idiot', 'villageois'), { kind: 'captain', playerId: 'b' });
  const v = suggestVote(gameState(g), 'b');
  assert.deepEqual([v.result, v.deaths ?? []], ['spared', []]);
  const s = at(g, v);
  assert.deepEqual([of(s, 'b').alive, of(s, 'b').voteless, s.captain, s.captainLost, followUps(s)], [true, true, null, true, []]);
});
test('Chasseur et Capitaine : les suites, une par une', () => {
  const g = play(table('loup', 'chasseur', 'villageois', 'villageois'), { kind: 'captain', playerId: 'b' }, out('b'));
  assert.deepEqual(followUps(gameState(g)), [{ kind: 'hunter', playerId: 'b' }, { kind: 'captain' }]);
  const shot = play(g, { kind: 'death', by: 'b', deaths: [dead('c', 'chasseur')] });
  assert.deepEqual(followUps(gameState(shot)), [{ kind: 'captain' }]);
  assert.deepEqual(followUps(at(shot, { kind: 'captain', playerId: 'd' })), []);
  assert.deepEqual(followUps(at(g, { kind: 'death', by: 'b' }, { kind: 'captain' })), [], 'ne tire pas, plus de Capitaine');
});
test('Capitaine tué avec son amoureux, qui est Chasseur', () => {
  const g = play(table('loup', 'cupidon', 'villageois', 'chasseur', 'villageois'), { kind: 'captain', playerId: 'c' }, NIGHT, on('cupidon', 'c', 'd'), dawn());
  const v = suggestVote(gameState(g), 'c');
  assert.deepEqual(v.deaths, [dead('c', 'vote'), dead('d', 'chagrin')]);
  assert.deepEqual(followUps(at(g, v)), [{ kind: 'hunter', playerId: 'd' }, { kind: 'captain' }]);
});
test('égalité : Capitaine d\'abord, Bouc Émissaire ensuite', () => {
  const g = table('loup', 'bouc', 'villageois', 'villageois');
  assert.deepEqual(suggestTie(gameState(g)), { captain: null, scapegoat: 'b' });
  assert.equal(suggestTie(at(g, { kind: 'captain', playerId: 'c' })).captain, 'c');
  const tie = play(g, vote({ result: 'tie', deaths: [dead('b', 'egalite')] }));
  assert.deepEqual(followUps(gameState(tie)), [{ kind: 'scapegoat', playerId: 'b' }]);
  const s = at(tie, { kind: 'voters', playerIds: ['c'] }, NIGHT, dawn());
  assert.deepEqual([followUps(s), s.voters.ids], [[], ['c']]);
  assert.ok(!reminders(at(tie, { kind: 'voters', playerIds: ['c'] }, NIGHT, dawn(), NIGHT, dawn())).join().includes('votent'));
});
test('Servante : prend la carte, pouvoir neuf, anciens effets effacés', () => {
  const g = play(table('loup', 'servante', 'sorciere', 'villageois', 'villageois'), { kind: 'captain', playerId: 'b' }, NIGHT, on('loups', 'd'), step('sorciere', { heal: 'd' }), dawn());
  assert.equal(servantFor(gameState(g), 'c'), 'b');
  const s = at(g, out('c', { servant: true }));
  assert.deepEqual([of(s, 'b').role, of(s, 'b').first, s.potions, s.captain], ['sorciere', 'servante', { heal: true, poison: true }, null]);
  assert.deepEqual(callees(at(g, out('c', { servant: true }), NIGHT), 'sorciere'), ['b']);
});
test('Servante : ni amoureuse, ni Chasseur qui tire', () => {
  const g = play(table('loup', 'servante', 'chasseur', 'cupidon', 'villageois'), NIGHT, on('cupidon', 'b', 'e'), dawn());
  assert.equal(servantFor(gameState(g), 'c'), null);
  assert.deepEqual(followUps(at(table('loup', 'servante', 'chasseur'), out('c', { servant: true }))), []);
});
test('Servante et rôle de première nuit : appelée la nuit suivante, sauf Cupidon', () => {
  const g = table('loup', 'servante', 'enfant', 'cupidon', 'villageois', 'villageois');
  const after = (id) => nightSteps(at(g, NIGHT, dawn(), out(id, { servant: true }), NIGHT));
  assert.ok(after('c').includes('enfant'));
  assert.ok(!after('d').includes('cupidon'));
});
test('Juge Bègue : un second vote, une seule fois', () => {
  const g = play(table('loup', 'juge', 'villageois', 'villageois'), out('c'));
  assert.equal(canVoteTwice(gameState(g)), true);
  assert.equal(canVoteTwice(at(g, out('d', { second: true }))), false);
});
test('victoires proposées', () => {
  const end = (g, ...actions) => suggestEnd(at(g, ...actions));
  const three = table('loup', 'villageois', 'villageois');
  assert.equal(end(three), null);
  assert.deepEqual(end(three, out('b'), out('a')), { team: 'village', winnerIds: ['b', 'c'] }, 'un mort gagne avec son camp');
  assert.deepEqual(end(three, out('b'), out('c')), { team: 'loups', winnerIds: ['a'] });
  assert.equal(end(three, out('a'), out('b'), out('c')).team, 'personne');
  const couple = play(table('loup', 'cupidon', 'villageois', 'villageois'), NIGHT, on('cupidon', 'a', 'c'), dawn());
  assert.deepEqual(end(couple, out('b'), out('d')), { team: 'amoureux', winnerIds: ['a', 'c'] });
  const angel = table('loup', 'ange', 'villageois', 'villageois');
  assert.deepEqual(end(angel, out('b')), { team: 'ange', winnerIds: ['b'] });
  assert.equal(end(angel, NIGHT, dawn(dead('b'))).team, 'ange');
  assert.equal(end(angel, NIGHT, dawn(), out('b')), null);
  assert.deepEqual(end(table('loup', 'flute', 'villageois'), NIGHT, on('flute', 'a', 'c'), dawn()), { team: 'flute', winnerIds: ['b'] });
  assert.deepEqual(end(table('loup', 'flute', 'villageois'), NIGHT, dawn(dead('c')), out('a')), { team: 'flute', winnerIds: ['b'] }, 'seul survivant');
  assert.equal(suggestEnd(at(angel, out('b'), out('a')), true).team, 'village', 'victoire de l\'Ange écartée par le meneur');
  assert.deepEqual(end(table('loupblanc', 'loup', 'villageois'), out('b'), out('c')), { team: 'blanc', winnerIds: ['a'] });
  assert.equal(end(table('loupblanc', 'loup', 'villageois'), out('c')), null);
  assert.deepEqual(end(table('loup', 'sectaire', 'villageois', 'villageois'), { kind: 'setup', group: ['a', 'b'] }, out('c'), out('d')), { team: 'sectaire', winnerIds: ['b'] });
  assert.equal(end(table('loup', 'chasseur', 'villageois'), out('b')), null, 'le tir d\'abord');
});
test('rien de secret hors de la partie', () => {
  const g = play(table('loup', 'voyante', 'villageois', 'villageois'), NIGHT, on('voyante', 'a'), on('loups', 'c'), dawn(dead('c')));
  const names = { a: 'Anne', b: 'Benoît', c: 'Chloé', d: 'David' };
  for (let n = 0; n <= g.deals.length; n++) {
    const text = JSON.stringify([liveText({ ...g, deals: g.deals.slice(0, n) }), homeText({ ...g, deals: g.deals.slice(0, n) }, (id) => names[id])]);
    for (const secret of [...Object.values(names), ...Object.values(ROLES).map((r) => r.name)]) assert.ok(!text.includes(secret), `${secret} : ${text}`);
  }
  assert.deepEqual([liveText(g), homeText(g, String)], ['Jour 1 · 3 vivants', { title: 'Partie à 4', detail: 'Jour 1 · 3 vivants', status: 'Non terminée' }]);
  assert.equal(liveText({ ...g, deals: [] }), 'Tour de table');
  const over = { ...play(g, { kind: 'end', team: 'village', winnerIds: ['b'] }), finishedAt: 1 };
  assert.equal(homeText(over, String).status, 'Le village');
});
test('statistiques : parties terminées, rôle de départ', () => {
  const g = play(table('loup', 'voyante', 'villageois'), NIGHT, dawn(dead('c')), out('a'), { kind: 'end', team: 'village', winnerIds: ['b', 'c'] });
  const players = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
  const stats = loupgarouStats({ players, games: [{ ...g, finishedAt: 1 }, { ...table('loup', 'loup', 'loup') }] });
  const s = (id) => stats.find((x) => x.id === id);
  assert.deepEqual([s('b').gamesPlayed, s('b').gamesFinished, s('b').gamesWon, s('b').sides.village, s('c').firstNight], [2, 1, 1, { played: 1, won: 1 }, 1]);
  assert.deepEqual([s('a').roles, s('a').sides.loups], [[{ role: 'loup', played: 1, won: 0 }], { played: 1, won: 0 }]);
});

test('journal : un bloc par nuit et par jour, une phrase par action', () => {
  const g = play(table('loup', 'voyante', 'villageois', 'chasseur'), NIGHT, on('voyante', 'a'), on('loups', 'd'), dawn(dead('d')),
    { kind: 'death', by: 'd', deaths: [dead('a', 'chasseur')] }, { kind: 'note', playerId: 'c', text: 'bluffe' });
  const name = (id) => id.toUpperCase();
  assert.deepEqual(journal(g, name).map((b) => b.title), ['Tour de table', 'Nuit 1', 'Jour 1']);
  assert.deepEqual(journal(g, name).slice(1).map((b) => b.lines), [
    ['Voyante : A (Simple Loup-Garou)', 'Loups : D', 'Au matin : D (victime des loups)'],
    ['Tir de D : A (tir du Chasseur)', 'Note sur C : bluffe'],
  ]);
  assert.equal(describeAction(g.deals[4], g, name), 'Début de la nuit 1');
});
test('double appui : le second est ignoré', () => {
  let t = 1000;
  const gate = createGate(400, () => t);
  assert.equal(gate.open(), true);
  gate.arm();
  t += 399;
  assert.equal(gate.open(), false);
  t += 1;
  assert.equal(gate.open(), true);
});
test('création, export et import avec un joueur de même nom', () => {
  const store = createStore(loupgarou, memoryStorage());
  const ids = ['Anne', 'Benoît', 'Chloé', 'David', 'Emma'].map((n) => store.addPlayer(n).id);
  assert.throws(() => store.createGame(ids, { deck: { loup: 1 } }), /Il faut 5 cartes pour 5 joueurs/);
  const g = store.createGame(ids, { deck: { loup: 1, villageois: 4 } });
  ids.forEach((playerId, i) => store.addDeal(g.id, { kind: 'role', playerId, role: i ? 'villageois' : 'loup' }));
  store.addDeal(g.id, { kind: 'night' });
  store.addDeal(g.id, on('loups', ids[1]));
  const to = createStore(loupgarou, memoryStorage());
  const local = to.addPlayer('benoît').id;
  to.importData(store.exportData());
  assert.deepEqual(proposeDawn(gameState(to.games()[0])).deaths, [dead(local)]);
});
test('terminer, rouvrir, rejouer', () => {
  const store = createStore(loupgarou, memoryStorage());
  const ids = ['A', 'B', 'C', 'D', 'E'].map((n) => store.addPlayer(n).id);
  const g = store.createGame(ids, { deck: { loup: 1, villageois: 4 } });
  finishWith(store, g.id, 'village', ids.slice(1));
  reopen(store, g.id);
  assert.deepEqual([store.game(g.id).finishedAt, store.game(g.id).deals], [null, []]);
  const again = replay(store, store.game(g.id));
  assert.deepEqual([again.playerIds, again.options, again.deals], [ids, g.options, []]);
});
test('une étape ne se valide que complète', () => {
  const draft = (over) => ({ targets: [], choice: null, heal: null, poison: null, caught: false, text: '', ...over });
  const s = at(table('loup', 'cupidon', 'voyante', 'villageois'), NIGHT);
  assert.equal(draftProblem(s, 'cupidon', draft({ targets: ['a'] })), 'Choisis 2 joueurs.');
  assert.equal(draftProblem(s, 'cupidon', draft({ targets: ['a', 'b'] })), null);
  assert.equal(draftProblem(s, 'voyante', draft()), 'Choisis un joueur.');
  assert.equal(draftProblem(s, 'amoureux', draft()), null);
  assert.equal(draftProblem(s, 'sorciere', draft()), null, 'ne rien faire est permis');
  assert.deepEqual(cleanDeal(toAction('loups', draft({ targets: ['d'], caught: true }))), step('loups', { targets: ['d'], caught: true }));
});
test('Joueur de Flûte : un seul joueur s\'il n\'en reste qu\'un à charmer', () => {
  const g = play(table('loup', 'flute', 'villageois', 'villageois'), NIGHT, on('flute', 'a', 'c'), dawn(), NIGHT);
  assert.equal(draftProblem(gameState(g), 'flute', { targets: ['d'] }), null);
});

test('sauvegarde : 20 joueurs et 8 nuits remplies tiennent en 40 Ko', () => {
  const storage = memoryStorage();
  const store = createStore(loupgarou, storage);
  for (let i = 0; i < 20; i += 1) store.addPlayer(`Joueur ${i}`);
  const ids = store.players().map((p) => p.id);
  const roles = ['loup', 'loup', 'infect', 'grandloup', 'loupblanc', 'voyante', 'cupidon', 'sorciere', 'chasseur', 'salvateur', 'flute',
    'ancien', 'petitefille', 'renard', 'juge', 'enfant', 'chienloup', 'soeur', 'soeur', 'corbeau'].map((r) => (ROLES[r] ? r : 'villageois'));
  const before = storage.getItem(loupgarou.storageKey).length;
  const game = store.createGame(ids, { deck: count(roles) });
  roles.forEach((role, i) => store.addDeal(game.id, { kind: 'role', playerId: ids[i], role }));
  for (let night = 0; night < 8; night += 1) {
    store.addDeal(game.id, NIGHT);
    for (let id = nextStep(gameState(store.game(game.id))); id; id = nextStep(gameState(store.game(game.id)))) {
      const state = gameState(store.game(game.id));
      const targets = ids.filter((x) => !blocked(state, id, x)).slice(0, targetCount(state, id));
      const over = { chienloup: { choice: 'village' }, infect: { choice: 'non' }, juge: { text: 'x'.repeat(60) } }[id] ?? {};
      store.addDeal(game.id, step(id, { ...(targets.length && { targets }), ...over }));
    }
    store.addDeal(game.id, dawn(dead(ids[19 - night])));
    store.addDeal(game.id, { kind: 'note', playerId: ids[0], text: 'n'.repeat(200) });
    store.addDeal(game.id, { kind: 'vote', result: 'none' });
  }
  const size = storage.getItem(loupgarou.storageKey).length - before;
  assert.ok(store.game(game.id).deals.length > 80, 'les étapes sont bien remplies');
  assert.ok(size < 40 * 1024, `${size} caractères`);
});
test('chemin de la nuit : fait, passé, en cours, à venir', () => {
  const g = play(table('loup', 'cupidon', 'voyante', 'flute', 'villageois'), NIGHT);
  const plan = (...actions) => nightPlan(at(g, ...actions)).map((s) => `${s.id} ${s.status}`);
  assert.deepEqual(plan(), ['cupidon current', 'amoureux todo', 'voyante todo', 'loups todo', 'flute todo', 'charmes todo'], 'les réveils à venir sont déjà là');
  assert.deepEqual(plan(on('cupidon', 'a', 'b'), step('amoureux', { skipped: true })),
    ['cupidon done', 'amoureux skipped', 'voyante current', 'loups todo', 'flute todo', 'charmes todo']);
  assert.deepEqual(plan(on('cupidon', 'a', 'b'), step('voyante')),
    ['cupidon done', 'amoureux current', 'voyante done', 'loups todo', 'flute todo', 'charmes todo'], 'nuit commencée dans l\'ancien ordre');
  assert.deepEqual(plan(step('cupidon', { skipped: true })), ['cupidon skipped', 'voyante current', 'loups todo', 'flute todo', 'charmes todo']);
  assert.ok(nightPlan(at(g, on('cupidon', 'a', 'b'), step('voyante'), step('amoureux'), on('loups', 'e'), on('flute', 'a', 'b'), step('charmes')))
    .every((s) => s.status === 'done'));
});
test('pictos : un par personnage, tous différents, et un par étape de la nuit', () => {
  const roles = Object.keys(ROLES).map((role) => PICTOS[role]);
  assert.ok(roles.every(Boolean));
  assert.equal(new Set(roles).size, roles.length);
  assert.ok([...STEPS.map((s) => s.role ?? s.id), 'matin'].every((key) => PICTOS[key]));
});
