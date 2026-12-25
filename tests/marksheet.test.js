import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeGame } from '../js/results.js';
import { tarot } from '../js/games/tarot/index.js';
import { markSheet } from '../js/games/tarot/marksheet.js';

const P4 = ['nord', 'sud', 'est', 'ouest'];
const sheetOf = (playerIds, deals) => {
  const r = computeGame(tarot, { playerIds, deals });
  return { ...markSheet(playerIds, r.deals), result: r };
};

test('exemple du règlement FFT : totaux et bilans de la feuille de marque', () => {
  const { rows, totals, balance } = sheetOf(P4, [
    // Garde, 106 par défenseur : (25 + 8) × 2 + petit au bout 20 + poignée 20
    { takerId: 'est', contract: 'garde', bouts: 2, points: 49, petitAuBoutBy: 'est', poignees: [{ playerId: 'est', size: 'simple' }] },
    // Garde sans, 76 : (25 + 4) × 4 − petit au bout 40
    { takerId: 'ouest', contract: 'garde_sans', bouts: 2, points: 45, petitAuBoutBy: 'nord' },
    // Prise chutée de 7, poignée du preneur, petit au bout du preneur : 42
    { takerId: 'sud', contract: 'prise', bouts: 1, points: 44, petitAuBoutBy: 'sud', poignees: [{ playerId: 'sud', size: 'simple' }] },
    // Garde gagnée de 11, poignée de la défense : 92
    { takerId: 'nord', contract: 'garde', bouts: 2, points: 52, poignees: [{ playerId: 'est', size: 'simple' }] },
    // Garde, chelem annoncé et réussi, poignée, petit au bout : 582
    { takerId: 'sud', contract: 'garde', bouts: 2, points: 87, petitAuBoutBy: 'sud', poignees: [{ playerId: 'sud', size: 'simple' }], chelem: { announced: true, result: 'attack' } },
  ]);
  assert.deepEqual(rows.map((r) => P4.map((id) => r.cells[id].plus ?? -r.cells[id].minus)), [
    [-106, -106, 318, -106],
    [-76, -76, -76, 228],
    [42, -126, 42, 42],
    [276, -92, -92, -92],
    [-582, 1746, -582, -582],
  ]);
  assert.deepEqual(totals, {
    nord: { plus: 318, minus: 764 }, sud: { plus: 1746, minus: 400 },
    est: { plus: 360, minus: 750 }, ouest: { plus: 270, minus: 780 },
  });
  assert.deepEqual(balance, { nord: -446, sud: 1346, est: -390, ouest: -510 });
});

test('donne à 0 point : le 0 est écrit ; colonne sans point : pas de total', () => {
  const { rows, totals, balance } = markSheet(['a', 'b'], [
    { deal: {}, result: { scores: { a: 0, b: 0 } } }, { deal: {}, result: { scores: { a: 30, b: -30 } } }]);
  assert.deepEqual(rows[0].cells.a, { plus: 0, minus: null });
  assert.deepEqual(totals, { a: { plus: 30, minus: null }, b: { plus: 0, minus: 30 } });
  assert.deepEqual(balance, { a: 30, b: -30 });
});

test('donne illisible : ligne vide, ignorée dans les totaux', () => {
  const { rows, balance } = markSheet(['a', 'b'], [{ deal: {}, result: null }, { deal: {}, result: { scores: { a: 5, b: -5 } } }]);
  assert.equal(rows[0].cells, null);
  assert.deepEqual(balance, { a: 5, b: -5 });
});

test('à 5 joueurs, le bilan est le total de la partie', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  const { balance, result } = sheetOf(ids, [
    { takerId: 'a', partnerId: 'c', contract: 'garde', bouts: 2, points: 52 },
    { takerId: 'b', partnerId: null, contract: 'garde_contre', bouts: 1, points: 40 },
  ]);
  assert.deepEqual(balance, result.totals);
  assert.equal(Object.values(balance).reduce((s, n) => s + n, 0), 0);
});

test('largeur des colonnes : chiffres du plus grand total, 3 au moins', () => {
  const digits = (n) => markSheet(['a', 'b'], [{ deal: {}, result: { scores: { a: n, b: -n } } }]).digits;
  assert.equal(digits(42), 3);
  assert.equal(digits(998), 3);
  assert.equal(digits(1746), 4);
  assert.equal(markSheet(['a', 'b'], []).digits, 3);
});
