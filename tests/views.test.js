import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupFileName } from '../js/views/backup.js';
import { FFT_RULES_URL } from '../js/games/tarot/rules.js';
import { parsePoints } from '../js/games/tarot/deal.js';
import { deleteGamesMessage } from '../js/views/home.js';
import { targetMessage } from '../js/results.js';
import { plural, scoreText } from '../js/ui.js';
import { openTab, tabsOf } from '../js/views/game.js';
import { tarot } from '../js/games/tarot/index.js';
import { uno } from '../js/games/uno/index.js';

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

test('confirmation de suppression : nombre de parties et de donnes', () => {
  const g = (n) => ({ deals: Array.from({ length: n }, () => ({})) });
  assert.match(deleteGamesMessage([g(0)]), /^Supprimer cette partie \? .*sans elle\./);
  assert.match(deleteGamesMessage([g(1)]), /^Supprimer cette partie \(1 donne\) \? /);
  assert.match(deleteGamesMessage([g(3), g(2)]), /^Supprimer ces 2 parties \(5 donnes\) \? .*sauvegarde/);
});

test('textes selon le jeu : mot employé et nom de fichier', () => {
  assert.match(deleteGamesMessage([{ deals: [{}, {}] }], 'manche'), /^Supprimer cette partie \(2 manches\) \? /);
  assert.equal(backupFileName(new Date(2026, 11, 9), 'compteur-uno'), 'compteur-uno-sauvegarde-2026-12-09.json');
});

test('affichage des scores avec ou sans signe', () => {
  assert.equal(scoreText({ signedScores: true }, 12), '+12');
  assert.equal(scoreText({ signedScores: false }, 12), '12');
  assert.equal(plural(1, 'manche'), '1 manche');
  assert.equal(plural(3, 'manche'), '3 manches');
});

test('annonce du score visé atteint', () => {
  assert.equal(targetMessage(['Alice'], 500), 'Alice a atteint 500 points.');
  assert.equal(targetMessage(['Alice', 'Bob'], 500), 'Alice et Bob ont atteint 500 points.');
});

test('un score négatif garde le vrai signe moins, même sans signe +', () => {
  assert.equal(scoreText({ signedScores: false }, -10), '−10');
  assert.equal(scoreText({ signedScores: true }, -10), '−10');
});

test('onglets de la partie : ceux du jeu, et Scores si le dernier choisi n\'existe pas', () => {
  assert.deepEqual(tabsOf(tarot).map(([, label]) => label), ['Scores', 'Feuille FFT', 'Courbe']);
  assert.deepEqual(tabsOf(uno).map(([, label]) => label), ['Scores', 'Courbe']);
  assert.equal(openTab(tarot, 'feuille'), 'feuille');
  assert.equal(openTab(uno, 'feuille'), 'scores');
  assert.equal(openTab(uno, 'courbe'), 'courbe');
});

test('suppression : mot et nombre propres au jeu', () => {
  const how = { gameWord: 'campagne', countDeals: () => 2 };
  assert.match(deleteGamesMessage([{ deals: [{}, {}, {}] }], 'mission', how), /^Supprimer cette campagne \(2 missions\) \? /);
  assert.match(deleteGamesMessage([{ deals: [] }, { deals: [] }], 'mission', how), /^Supprimer ces 2 campagnes \(4 missions\) \? /);
});
