// Statistiques de Magic par joueur et par deck.
import { gameState } from './state.js';

/**
 * - partie gagnée = seul gagnant d'une partie terminée (un match nul n'est une victoire pour personne) ;
 * - decks : parties terminées seulement, sans tenir compte des majuscules ; le nom affiché est le plus récent.
 */
export function magicStats(state) {
  const stats = new Map(state.players.map((p) => [p.id, {
    id: p.id, name: p.name, gamesPlayed: 0, gamesFinished: 0, gamesWon: 0, wins: { commander: 0, classic: 0 }, decks: new Map(),
  }]));

  for (const game of [...state.games].sort((a, b) => a.createdAt - b.createdAt)) {
    const { winnerIds } = gameState(game);
    for (const id of game.playerIds) {
      const s = stats.get(id);
      if (!s) continue;
      s.gamesPlayed++;
      if (!game.finishedAt) continue;
      const won = winnerIds.length === 1 && winnerIds[0] === id ? 1 : 0;
      s.gamesFinished++;
      s.gamesWon += won;
      s.wins[game.options.mode] += won;
      const name = game.options.decks[id];
      if (!name) continue;
      const key = name.toLocaleLowerCase('fr');
      const deck = s.decks.get(key);
      s.decks.set(key, { name, played: (deck?.played ?? 0) + 1, won: (deck?.won ?? 0) + won });
    }
  }

  return [...stats.values()]
    .map((s) => ({ ...s, decks: [...s.decks.values()].sort((a, b) => b.won - a.won || b.played - a.played || a.name.localeCompare(b.name, 'fr')) }))
    .sort((a, b) => b.gamesWon - a.gamesWon || a.name.localeCompare(b.name, 'fr'));
}
