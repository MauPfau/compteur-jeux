import { test } from 'node:test';
import assert from 'node:assert/strict';
import { niceStep } from '../js/views/chart.js';

test('pas des graduations de la courbe', () => {
  assert.equal(niceStep(0), 0.2);
  assert.equal(niceStep(100), 20);
  assert.equal(niceStep(276 + 92), 100);
  assert.equal(niceStep(1746 * 2), 1000);
  assert.equal(niceStep(30), 10);
});
