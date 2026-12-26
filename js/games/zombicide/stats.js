// Statistiques de Zombicide par joueur et par personnage, sur les bilans validés de toutes les campagnes.
import { campaignState } from './state.js';

/**
 * - une mission compte pour un joueur si l'un de ses survivants l'a jouée ;
 * - personnages regroupés sans tenir compte des majuscules, sous le nom le plus récent.
 */
export function zombicideStats(state) {
  const players = new Map(state.players.map((p) => [p.id, { id: p.id, name: p.name, campaigns: 0, missions: 0, won: 0, lost: 0 }]));
  const survivors = new Map();

  for (const game of [...state.games].sort((a, b) => a.createdAt - b.createdAt)) {
    const { members, missions } = campaignState(game);
    for (const id of game.playerIds) if (players.has(id)) players.get(id).campaigns++;
    const byId = new Map(members.map((m) => [m.id, m]));

    for (const m of members) {
      const key = m.survivor.toLocaleLowerCase('fr');
      const s = survivors.get(key) ?? { missions: 0, reds: 0, deaths: 0 };
      survivors.set(key, { name: m.survivor, missions: s.missions + m.played, reds: s.reds, deaths: s.deaths + Number(!m.alive) });
      if (!m.alive && players.has(m.playerId)) players.get(m.playerId).lost++;
    }
    for (const { deal } of missions) {
      const present = deal.reports.filter((r) => r.state !== 'absent' && byId.has(r.memberId));
      for (const r of present) if (r.red) survivors.get(byId.get(r.memberId).survivor.toLocaleLowerCase('fr')).reds++;
      for (const id of new Set(present.map((r) => byId.get(r.memberId).playerId))) {
        const p = players.get(id);
        if (!p) continue;
        p.missions++;
        p.won += Number(deal.won);
      }
    }
  }

  const order = (a, b) => b.missions - a.missions || a.name.localeCompare(b.name, 'fr');
  return { players: [...players.values()].sort(order), survivors: [...survivors.values()].sort(order) };
}
