// Génère les icônes de l'app (PNG + SVG) sans dépendance : node scripts/make-icons.mjs
// Dessin : fond vert tapis, carte blanche aux coins arrondis, étoile verte (l'Excuse).
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'icons');
mkdirSync(out, { recursive: true });

const GREEN = [29, 107, 70];
const WHITE = [255, 255, 255];
const DARK = [21, 85, 55];

// Géométrie en unités 0..1, la zone sûre d'une icône « maskable » est le disque central de rayon 0.4.
const card = { cx: 0.5, cy: 0.5, w: 0.44, h: 0.6, r: 0.06 };
const star = { cx: 0.5, cy: 0.5, R: 0.16, r: 0.065 };
const starPts = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const rad = i % 2 === 0 ? star.R : star.r;
  return [star.cx + rad * Math.cos(a), star.cy + rad * Math.sin(a)];
});

function inRoundRect(x, y, { cx, cy, w, h, r }) {
  const dx = Math.max(Math.abs(x - cx) - (w / 2 - r), 0);
  const dy = Math.max(Math.abs(y - cy) - (h / 2 - r), 0);
  return dx * dx + dy * dy <= r * r;
}

function inPolygon(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function colorAt(x, y) {
  if (inPolygon(x, y, starPts)) return GREEN;
  if (inRoundRect(x, y, card)) return WHITE;
  if (inRoundRect(x, y, { ...card, cx: card.cx + 0.012, cy: card.cy + 0.018 })) return DARK; // ombre
  return GREEN;
}

function render(size) {
  const ss = 4; // sur-échantillonnage pour lisser les bords
  const px = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    px[y * (size * 3 + 1)] = 0; // filtre PNG « aucun »
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const c = colorAt((x + (sx + 0.5) / ss) / size, (y + (sy + 0.5) / ss) / size);
          acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
        }
      }
      const o = y * (size * 3 + 1) + 1 + x * 3;
      for (let k = 0; k < 3; k++) px[o + k] = Math.round(acc[k] / (ss * ss));
    }
  }
  return png(size, size, px);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8 bits, RVB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [192, 512]) writeFileSync(join(out, `icon-${size}.png`), render(size));
writeFileSync(join(out, 'apple-touch-icon.png'), render(180));

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const s = (v) => +(v * 100).toFixed(2);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" rx="22" fill="${hex(GREEN)}"/>
<rect x="${s(card.cx - card.w / 2 + 0.012)}" y="${s(card.cy - card.h / 2 + 0.018)}" width="${s(card.w)}" height="${s(card.h)}" rx="${s(card.r)}" fill="${hex(DARK)}"/>
<rect x="${s(card.cx - card.w / 2)}" y="${s(card.cy - card.h / 2)}" width="${s(card.w)}" height="${s(card.h)}" rx="${s(card.r)}" fill="#fff"/>
<polygon points="${starPts.map(([x, y]) => `${s(x)},${s(y)}`).join(' ')}" fill="${hex(GREEN)}"/>
</svg>
`;
writeFileSync(join(out, 'icon.svg'), svg);
console.log('icônes écrites dans icons/');
