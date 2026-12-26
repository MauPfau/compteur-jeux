// Loup-Garou : personnages, actions, état, nuit, jour, fin de partie et statistiques.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROLES } from '../js/games/loupgarou/roles.js';
import { DEFAULTS, cleanDeal, cleanOptions, deckProblem, mapDeal, validateChange, validateDeal } from '../js/games/loupgarou/actions.js';
import { gameState, hasPower, neighbours, nextSeat, player, remaining } from '../js/games/loupgarou/state.js';
import {
  blocked, callees, bearGrowls, foxAnswer, nextStep, nightSteps, proposeDawn, seerAnswer,
} from '../js/games/loupgarou/night.js';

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

