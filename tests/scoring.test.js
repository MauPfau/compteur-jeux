import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreDeal, validateDeal, dealWarnings, roundDiff, totals, THRESHOLDS, attackers } from '../js/games/tarot/scoring.js';

const P3 = ['a', 'b', 'c'];
const P4 = ['a', 'b', 'c', 'd'];
const P5 = ['a', 'b', 'c', 'd', 'e'];

const deal = (over = {}) => ({
  takerId: 'a', partnerId: undefined, contract: 'garde', bouts: 2, points: 52,
  pointsFor: 'attack', petitAuBout: null, poignees: [], chelem: { announced: false, result: 'none' },
  ...over,
});

const sum = (scores) => Object.values(scores).reduce((s, v) => s + v, 0);

test('seuils FFT selon le nombre de bouts', () => {
  assert.deepEqual(THRESHOLDS, [56, 51, 41, 36]);
});

test('exemple du règlement : garde gagnée de 11 avec poignée de la défense = +92 par défenseur', () => {
  const r = scoreDeal(deal({ points: 52, poignees: [{ side: 'defense', size: 'simple' }] }), P4);
  assert.equal(r.won, true);
  assert.equal(r.diff, 11);
  assert.equal(r.perDefender, 92);
  assert.deepEqual(r.scores, { a: 276, b: -92, c: -92, d: -92 });
});

test('exemple du règlement : garde, chelem annoncé réussi, poignée, petit au bout = 582', () => {
  const r = scoreDeal(deal({
    points: 87, petitAuBout: 'attack', poignees: [{ side: 'attack', size: 'simple' }],
    chelem: { announced: true, result: 'attack' },
  }), P4);
  assert.equal(r.perDefender, 582);
  assert.equal(r.scores.a, 1746);
  assert.equal(r.scores.b, -582);
});

test('contrat juste fait : 25 × coefficient', () => {
  for (const [contract, mult] of [['prise', 1], ['garde', 2], ['garde_sans', 4], ['garde_contre', 6]]) {
    const r = scoreDeal(deal({ contract, bouts: 0, points: 56 }), P4);
    assert.equal(r.won, true);
    assert.equal(r.perDefender, 25 * mult, contract);
  }
});

test('contrat chuté : le preneur perd (25 + écart) × coefficient', () => {
  const r = scoreDeal(deal({ contract: 'prise', bouts: 1, points: 45 }), P4);
  assert.equal(r.won, false);
  assert.equal(r.diff, -6);
  assert.deepEqual(r.scores, { a: -93, b: 31, c: 31, d: 31 });
});

test('demi-points : le demi-point va au camp gagnant', () => {
  const lost = scoreDeal(deal({ contract: 'prise', bouts: 2, points: 40.5 }), P4);
  assert.equal(lost.won, false);
  assert.equal(lost.diff, -1);
  assert.equal(lost.perDefender, -26);
  const won = scoreDeal(deal({ contract: 'prise', bouts: 2, points: 41.5 }), P4);
  assert.equal(won.won, true);
  assert.equal(won.diff, 1);
  assert.equal(won.perDefender, 26);
  assert.equal(roundDiff(0), 0);
  assert.equal(roundDiff(-2.5), -3);
});

test('saisie des points de la défense', () => {
  const r = scoreDeal(deal({ points: 39, pointsFor: 'defense' }), P4);
  assert.equal(r.attackPoints, 52);
  assert.equal(r.perDefender, 72);
});

test('petit au bout multiplié, compté pour le camp qui l\'a mené même si l\'autre gagne', () => {
  const gs = scoreDeal(deal({ contract: 'garde_sans', points: 41, petitAuBout: 'attack' }), P4);
  assert.equal(gs.perDefender, 25 * 4 + 40);
  const def = scoreDeal(deal({ contract: 'prise', points: 50, petitAuBout: 'defense' }), P4);
  assert.equal(def.perDefender, (25 + 9) - 10);
  const lostButPab = scoreDeal(deal({ contract: 'prise', points: 40, petitAuBout: 'attack' }), P4);
  assert.equal(lostButPab.perDefender, -26 + 10);
});

test('poignées non multipliées, acquises au camp gagnant', () => {
  const r = scoreDeal(deal({
    contract: 'garde_contre', points: 41,
    poignees: [{ side: 'attack', size: 'double' }, { side: 'defense', size: 'triple' }],
  }), P4);
  assert.equal(r.poignees, 70);
  assert.equal(r.perDefender, 25 * 6 + 70);
  const lost = scoreDeal(deal({ points: 30, poignees: [{ side: 'attack', size: 'simple' }] }), P4);
  assert.equal(lost.poignees, -20);
});

test('chelem : annoncé raté, non annoncé réussi, réalisé par la défense', () => {
  const failed = scoreDeal(deal({ points: 80, chelem: { announced: true, result: 'none' } }), P4);
  assert.equal(failed.chelem, -200);
  const silent = scoreDeal(deal({ points: 91, bouts: 3, chelem: { announced: false, result: 'attack' } }), P4);
  assert.equal(silent.chelem, 200);
  const defense = scoreDeal(deal({ points: 0, bouts: 0, chelem: { announced: false, result: 'defense' } }), P4);
  assert.equal(defense.chelem, -200);
  assert.equal(defense.perDefender, -(25 + 56) * 2 - 200);
});

test('à 3 joueurs le preneur marque × 2', () => {
  const r = scoreDeal(deal({ points: 52 }), P3);
  assert.deepEqual(r.scores, { a: 144, b: -72, c: -72 });
});

test('à 5 joueurs : preneur × 2, partenaire × 1, défenseurs × 1', () => {
  const r = scoreDeal(deal({ points: 52, partnerId: 'c' }), P5);
  assert.deepEqual(r.scores, { a: 144, b: -72, c: 72, d: -72, e: -72 });
  assert.deepEqual(attackers(deal({ partnerId: 'c' }), P5), ['a', 'c']);
});

test('à 5 joueurs, preneur seul (roi appelé dans son jeu ou au chien) : × 4', () => {
  for (const partnerId of [null, 'a']) {
    const r = scoreDeal(deal({ points: 30, partnerId }), P5);
    assert.equal(r.scores.a, 4 * r.perDefender);
    assert.equal(r.scores.c, -r.perDefender);
  }
});

test('la somme des scores d\'une donne vaut toujours 0', () => {
  const contracts = ['prise', 'garde', 'garde_sans', 'garde_contre'];
  for (const players of [P3, P4, P5]) {
    for (let points = 0; points <= 91; points += 3.5) {
      for (let bouts = 0; bouts <= 3; bouts++) {
        const r = scoreDeal(deal({
          contract: contracts[(points * 2 + bouts) % 4], bouts, points,
          partnerId: players.length === 5 ? (bouts % 2 ? 'b' : null) : undefined,
          petitAuBout: bouts === 1 ? 'defense' : bouts === 2 ? 'attack' : null,
          poignees: bouts === 3 ? [{ side: 'defense', size: 'double' }] : [],
        }), players);
        assert.equal(sum(r.scores), 0, `${players.length} joueurs, ${points} pts, ${bouts} bouts`);
      }
    }
  }
});

test('validation : refuse les saisies impossibles', () => {
  assert.equal(validateDeal(deal(), P4).length, 0);
  assert.ok(validateDeal(deal({ points: 92 }), P4).length);
  assert.ok(validateDeal(deal({ points: -1 }), P4).length);
  assert.ok(validateDeal(deal({ points: 40.25 }), P4).length);
  assert.ok(validateDeal(deal({ bouts: 4 }), P4).length);
  assert.ok(validateDeal(deal({ contract: 'petite' }), P4).length);
  assert.ok(validateDeal(deal({ takerId: 'z' }), P4).length);
  assert.ok(validateDeal(deal({ partnerId: undefined }), P5).length, 'partenaire requis à 5');
  assert.equal(validateDeal(deal({ partnerId: null }), P5).length, 0);
  assert.ok(validateDeal(deal(), ['a', 'b']).length);
  assert.throws(() => scoreDeal(deal({ points: 100 }), P4));
});

test('totaux d\'une partie', () => {
  const t = totals(P3, [{ a: 10, b: -5, c: -5 }, { a: -20, b: 40, c: -20 }]);
  assert.deepEqual(t, { a: -10, b: 35, c: -25 });
});

test('petit au bout et poignées saisis par joueur', () => {
  const r = scoreDeal(deal({
    contract: 'prise', points: 41, petitAuBoutBy: 'c', partnerId: 'c',
    poignees: [{ playerId: 'd', size: 'simple' }],
  }), P5);
  assert.equal(r.petitAuBout, 10, 'le partenaire est en attaque');
  assert.equal(r.poignees, 20);
  const d = scoreDeal(deal({ contract: 'garde', points: 41, petitAuBoutBy: 'b' }), P4);
  assert.equal(d.petitAuBout, -20);
  assert.ok(validateDeal(deal({ petitAuBoutBy: 'z' }), P4).length);
  assert.ok(validateDeal(deal({ poignees: [{ playerId: 'z', size: 'simple' }] }), P4).length);
});

test('petit au bout incohérent avec le nombre de bouts : refusé', () => {
  assert.ok(validateDeal(deal({ bouts: 0, petitAuBoutBy: 'a' }), P4).length, 'attaque sans bout');
  assert.ok(validateDeal(deal({ bouts: 3, petitAuBoutBy: 'b' }), P4).length, 'défense avec 3 bouts à l\'attaque');
  assert.equal(validateDeal(deal({ bouts: 1, petitAuBoutBy: 'a' }), P4).length, 0);
});

test('avertissement sur un chelem peu vraisemblable', () => {
  assert.equal(dealWarnings(deal({ points: 60, chelem: { announced: false, result: 'attack' } })).length, 1);
  assert.equal(dealWarnings(deal({ points: 87, chelem: { announced: true, result: 'attack' } })).length, 0);
  assert.equal(dealWarnings(deal({ contract: 'garde_contre', points: 70, chelem: { announced: false, result: 'attack' } })).length, 0);
  assert.equal(dealWarnings(deal({ points: 15, chelem: { announced: false, result: 'defense' } })).length, 0, 'l\'écart reste à l\'attaque');
  assert.equal(dealWarnings(deal({ points: 40, chelem: { announced: false, result: 'defense' } })).length, 1);
  assert.equal(dealWarnings(deal({ contract: 'garde_contre', points: 10, chelem: { announced: false, result: 'defense' } })).length, 1);
});
