import { test } from 'node:test';
import assert from 'node:assert/strict';
import { niceStep, seriesStyle } from '../js/views/chart.js';

test('pas des graduations de la courbe', () => {
  assert.equal(niceStep(0), 0.2);
  assert.equal(niceStep(100), 20);
  assert.equal(niceStep(276 + 92), 100);
  assert.equal(niceStep(1746 * 2), 1000);
  assert.equal(niceStep(30), 10);
});

test('au-delà de 5 joueurs, les couleurs reviennent en pointillé', () => {
  assert.deepEqual(seriesStyle(0), { color: 'var(--p0)', dashed: false });
  assert.deepEqual(seriesStyle(4), { color: 'var(--p4)', dashed: false });
  assert.deepEqual(seriesStyle(5), { color: 'var(--p0)', dashed: true });
  assert.deepEqual(seriesStyle(9), { color: 'var(--p4)', dashed: true });
});
