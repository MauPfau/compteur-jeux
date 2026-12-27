// Petits outils d'affichage : création d'éléments sans innerHTML (les noms des joueurs
// sont saisis par l'utilisateur), formatage des nombres et des dates.

/**
 * h('button', { class: 'btn', onclick: fn }, 'Texte', autreElement)
 * Les attributs on* deviennent des écouteurs ; `false`/`null` sont ignorés.
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElementNS(
    attrs?.xmlns || (SVG_TAGS.has(tag) ? SVG_NS : HTML_NS),
    tag,
  );
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null || k === 'xmlns') continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value' && 'value' in el) el.value = v;
    else if (k === 'checked' && 'checked' in el) el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

const HTML_NS = 'http://www.w3.org/1999/xhtml';
const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set(['svg', 'g', 'path', 'line', 'polyline', 'circle', 'rect', 'text', 'title']);

/** Nombre signé : +12, −8, 0 (vrai signe moins). */
export function signed(n) {
  if (n > 0) return `+${fmt(n)}`;
  if (n < 0) return `−${fmt(-n)}`;
  return '0';
}

/** Nombre au format français (virgule pour les demi-points, vrai signe moins). */
export function fmt(n) {
  return Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 1 }).replace('-', '−');
}

/** Score selon le jeu : « +12 » s'il y a des gains et des pertes, « 12 » sinon. */
export const scoreText = (type, n) => (type.signedScores ? signed(n) : fmt(n));

/** « 1 donne », « 3 donnes ». */
export const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** « d'Anne », « de Benoît ». */
export const ofName = (name) => (/^([aeiouhœæ]|y(?![aeiou]))/i.test(name.normalize('NFD')) ? `d'${name}` : `de ${name}`);

export const capital = (word) => word[0].toUpperCase() + word.slice(1);

/** Texte saisi → nombre entier positif ou nul (« 1 000 » accepté). NaN si vide ou invalide. */
export function parseWhole(text) {
  const t = String(text).trim();
  return /^(\d+|\d{1,3}(\s\d{3})+)$/.test(t) ? Number(t.replace(/\s/g, '')) : NaN;
}

/** Nombre tapé dans un champ facultatif : vide = 0, illisible = NaN. */
export const fieldValue = (text) => (text.trim() ? parseWhole(text) : 0);

/** Classe CSS selon le signe. */
export const tone = (n) => (n > 0 ? 'pos' : n < 0 ? 'neg' : 'zero');

export function fmtDate(ts) {
  return new Date(ts).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/** « 12 déc. 2026 » */
export const fmtDay = (ts) => new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

export function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

/** Couleurs des joueurs (courbe, légende) : variables CSS, différentes en clair et en sombre. */
export const PLAYER_COLORS = [0, 1, 2, 3, 4].map((i) => `var(--p${i})`);

/** Bouton vers la page de tous les jeux. */
const gamesLink = () => h('a', { class: 'games-link', href: '#/', 'aria-label': 'Jeux : choisir un autre jeu' },
  h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' })), 'Jeux');

/** En-tête de page : flèche de retour si `back`, sinon (les onglets d'un jeu) le bouton vers tous les jeux. */
export function header(title, { back, actions } = {}) {
  return h('header', { class: 'topbar' },
    back ? h('a', { class: 'icon-btn', href: back, 'aria-label': 'Retour' }, '‹') : gamesLink(),
    h('h1', {}, title),
    actions || h('span', { class: 'icon-spacer' }),
  );
}

/**
 * Suite colorée de l'en-tête : quelques lignes, et le bloc posé à cheval dessus (classement, partie en cours…).
 * @param {(string|null|false)[]} lines
 */
export const banner = (lines, over) => [
  h('div', { class: `banner ${over ? '' : 'flat'}` }, lines.filter(Boolean).map((line) => h('p', {}, line))),
  over && h('div', { class: 'overlap' }, over),
];

/** Emblème d'un jeu, prêt pour la variable CSS --emblem (utilisée comme masque). */
export const emblemUrl = (type) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${type.emblem}</svg>`)}")`;

/** Case d'une grille de statistiques. */
export const stat = (label, value, cls = '') => h('div', { class: 'stat' },
  h('div', { class: `v ${cls}` }, value),
  h('div', { class: 'k' }, label));

export const orDash = (v, f = signed) => (v === null ? '—' : f(v));

/** Message bref en bas de l'écran. */
export function toast(message, kind = 'info') {
  const el = h('div', { class: `toast ${kind}`, role: 'status' }, message);
  document.body.append(el);
  setTimeout(() => el.classList.add('show'), 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3200);
}

/** Confirmation avec la boîte de dialogue native <dialog>. Renvoie une promesse booléenne. */
export function confirmDialog(message, { ok = 'Confirmer', danger = false } = {}) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dialog' },
      h('p', {}, message),
      h('div', { class: 'row end' },
        h('button', { class: 'btn ghost', value: 'no', onclick: () => dlg.close('no') }, 'Annuler'),
        h('button', { class: `btn ${danger ? 'danger' : 'primary'}`, onclick: () => dlg.close('yes') }, ok),
      ),
    );
    dlg.addEventListener('close', () => { resolve(dlg.returnValue === 'yes'); dlg.remove(); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** Remplace le contenu d'un élément (ignore false/null comme h()). */
export function fill(el, ...children) {
  el.replaceChildren();
  append(el, children);
  return el;
}
