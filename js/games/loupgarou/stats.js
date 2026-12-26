// Statistiques du Loup-Garou par joueur.
import { campOf } from './day.js';
import { ROLES } from './roles.js';
import { gameState } from './state.js';

const sideOf = (camp) => (camp === 'village' || camp === 'loups' ? camp : 'solitaire');
const none = () => ({ played: 0, won: 0 });

/** Parties terminées seulement, sauf `gamesPlayed`. Un personnage compte pour celui qui l'avait au tour de table. */
export function loupgarouStats(state) {
  const stats = new Map(state.players.map((p) => [p.id, {
    id: p.id, name: p.name, gamesPlayed: 0, gamesFinished: 0, gamesWon: 0,
    sides: { village: none(), loups: none(), solitaire: none() }, roles: new Map(), firstNight: 0,
  }]));

  for (const game of state.games) {
    const end = game.finishedAt ? gameState(game) : null;
    for (const id of game.playerIds) {
      const s = stats.get(id);
      if (!s) continue;
      s.gamesPlayed++;
      if (!end) continue;
      const p = end.players.find((x) => x.id === id);
      const won = end.end?.winnerIds.includes(id) ? 1 : 0;
      s.gamesFinished++;
      s.gamesWon += won;
      if (p.death?.night === 1 && p.death.when === 'night') s.firstNight++;
      if (!p.first) continue; // partie arrêtée pendant le tour de table
      if (!s.roles.has(p.first)) s.roles.set(p.first, none());
      for (const line of [s.sides[sideOf(campOf(end, id))], s.roles.get(p.first)]) {
        line.played++;
        line.won += won;
      }
    }
  }

  const byName = (a, b) => ROLES[a.role].name.localeCompare(ROLES[b.role].name, 'fr');
  return [...stats.values()]
    .map((s) => ({ ...s, roles: [...s.roles].map(([role, line]) => ({ role, ...line })).sort((a, b) => b.played - a.played || byName(a, b)) }))
    .sort((a, b) => b.gamesWon - a.gamesWon || a.name.localeCompare(b.name, 'fr'));
}
