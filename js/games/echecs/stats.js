// Statistiques des échecs par joueur : victoires, nulles et défaites, avec chaque couleur.
import { gameState } from './state.js';

const tally = () => ({ won: 0, drawn: 0, lost: 0 });

/** Seules les parties terminées avec un résultat comptent, sauf pour `gamesPlayed`. */
export function chessStats({ players, games }) {
  const stats = new Map(players.map(({ id, name }) => [id, {
    id, name, gamesPlayed: 0, all: tally(), white: tally(), black: tally(), by: { mate: 0, resign: 0, time: 0 },
  }]));
  for (const game of games) {
    const { whiteId, result } = gameState(game);
    for (const id of game.playerIds) {
      const s = stats.get(id);
      if (!s) continue;
      s.gamesPlayed++;
      if (!result) continue;
      const key = result.winnerId === null ? 'drawn' : result.winnerId === id ? 'won' : 'lost';
      s.all[key]++;
      s[id === whiteId ? 'white' : 'black'][key]++;
      if (key === 'won') s.by[result.how]++;
    }
  }
  return [...stats.values()].sort((a, b) => b.all.won - a.all.won || a.name.localeCompare(b.name, 'fr'));
}
