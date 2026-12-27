// La partie en chiffres, sous la courbe du Tarot.
import { h, orDash, signed, stat } from '../../ui.js';
import { card, table } from './generalview.js';
import { gameFacts } from './gamefacts.js';

export function gameFactsView({ game, name }) {
  const facts = gameFacts(game);
  if (!facts.deals) return null;
  const { bestGain, comeback } = facts;
  /** Case d'un record : les points, puis qui et quand. */
  const record = (label, r, when) => stat(
    [label, r && h('span', { class: 'stat-who' }, `${name(r.playerId)}, ${when(r)}`)],
    orDash(r, () => signed(r.points)));

  return card('La partie en chiffres',
    h('div', { class: 'stat-grid' },
      stat('Contrats remplis', `${facts.won} sur ${facts.deals}`),
      stat('Changements de meneur', facts.leadChanges),
      record('Plus gros gain', bestGain, (r) => `donne ${r.deal}`),
      record('Plus belle remontée', comeback, (r) => (r.from === r.to ? `donne ${r.to}` : `donnes ${r.from} à ${r.to}`))),
    h('div', { class: 'facts-players' }, table('Chiffres par joueur', ['Joueur', 'Prises remplies', 'En tête', 'Meilleure donne'],
      facts.players.map((p) => [name(p.id), p.takes ? `${p.takesWon}/${p.takes}` : '—', p.leads, orDash(p.best)]))),
    h('p', { class: 'hint' }, 'En tête : nombre de donnes après lesquelles le joueur est premier, ex æquo compris.'));
}
