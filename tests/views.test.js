import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupFileName } from '../js/views/backup.js';
import { FFT_RULES_URL } from '../js/views/rules.js';
import { parsePoints } from '../js/views/deal.js';

test('nom du fichier de sauvegarde daté', () => {
  assert.equal(backupFileName(new Date(2026, 11, 9)), 'compteur-tarot-sauvegarde-2026-12-09.json');
});

test('lien vers le règlement officiel FFT', () => {
  assert.match(FFT_RULES_URL, /^https:\/\/fftarot\.fr\/.+\.pdf$/);
});

test('saisie des points : virgule et point acceptés, le reste refusé', () => {
  assert.equal(parsePoints('40,5'), 40.5);
  assert.equal(parsePoints(' 52 '), 52);
  assert.equal(parsePoints('41.5'), 41.5);
  assert.ok(Number.isNaN(parsePoints('')));
  assert.ok(Number.isNaN(parsePoints('abc')));
  assert.ok(Number.isNaN(parsePoints('-3')));
});
