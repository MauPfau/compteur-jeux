// Courbe de l'évolution des scores cumulés de chaque joueur, en SVG dessiné à la main.
import { h, scoreText, plural, tone, PLAYER_COLORS } from '../ui.js';

/** Pas « rond » pour les graduations (1, 2, 5 × 10^n). */
export function niceStep(range, target = 5) {
  const raw = Math.max(range, 1) / target;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const m = raw / pow;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * pow;
}

/** Trait du joueur n° k : cinq couleurs, puis les mêmes en pointillé. */
export const seriesStyle = (k) => ({
  color: PLAYER_COLORS[k % PLAYER_COLORS.length],
  dashed: k >= PLAYER_COLORS.length,
});

/**
 * @param {object} type type de jeu (mot employé, affichage des scores)
 * @param {{id:string,name:string}[]} players
 * @param {object[]} cumulative totaux après chaque donne (cumulative[0] = départ à 0)
 */
export function scoreChart(type, players, cumulative) {
  const word = type.dealWord;
  const score = (n) => scoreText(type, n);
  const nDeals = cumulative.length - 1;
  if (nDeals < 1) return h('p', { class: 'empty' }, `La courbe apparaît après la première ${word}.`);

  const W = 360;
  const H = 220;
  const pad = { l: 44, r: 12, t: 12, b: 26 };
  const values = cumulative.flatMap((c) => players.map((p) => c[p.id]));
  let min = Math.min(0, ...values);
  let max = Math.max(0, ...values);
  const step = niceStep(max - min);
  min = Math.floor(min / step) * step;
  max = Math.ceil(max / step) * step;
  if (max === min) max = min + step;

  const x = (i) => pad.l + (i / nDeals) * (W - pad.l - pad.r);
  const y = (v) => pad.t + ((max - v) / (max - min)) * (H - pad.t - pad.b);

  const yTicks = [];
  for (let v = min; v <= max + 1e-9; v += step) yTicks.push(v);
  const xEvery = Math.max(1, Math.ceil(nDeals / 8));
  const xTicks = [];
  for (let i = 0; i <= nDeals; i += xEvery) xTicks.push(i);
  if (xTicks[xTicks.length - 1] !== nDeals) xTicks.push(nDeals);

  const final = cumulative[nDeals];
  const summary = players.map((p) => `${p.name} ${score(final[p.id])}`).join(', ');

  const svg = h('svg', {
    class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img',
    'aria-label': `Évolution des scores sur ${plural(nDeals, word)}. Scores actuels : ${summary}.`,
  },
  yTicks.map((v) => h('g', {},
    h('line', { class: v === 0 ? 'zero-line' : 'grid', x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v) }),
    h('text', { class: 'axis-label', x: pad.l - 6, y: y(v) + 4, 'text-anchor': 'end' }, score(v)))),
  xTicks.map((i) => h('text', { class: 'axis-label', x: x(i), y: H - 8, 'text-anchor': 'middle' }, String(i))),
  players.map((p, k) => {
    const { color, dashed } = seriesStyle(k);
    const pts = cumulative.map((c, i) => `${x(i).toFixed(1)},${y(c[p.id]).toFixed(1)}`).join(' ');
    return h('g', {},
      h('polyline', { class: `series ${dashed ? 'dashed' : ''}`, points: pts, style: `stroke:${color}` }),
      h('circle', { cx: x(nDeals), cy: y(final[p.id]), r: 4, style: `fill:${color}` }));
  }));

  return h('div', { class: 'card chart-wrap' },
    svg,
    h('p', { class: 'hint', style: 'text-align:center;margin:0' }, `Numéro de la ${word}`),
    h('ul', { class: 'legend' }, players.map((p, k) => {
      const { color, dashed } = seriesStyle(k);
      return h('li', {},
        h('span', { class: `swatch ${dashed ? 'dashed' : ''}`, style: `color:${color}` }),
        p.name, ' ', h('strong', { class: tone(final[p.id]) }, score(final[p.id])));
    })));
}
