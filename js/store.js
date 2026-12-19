// Données de l'app : joueurs, parties, donnes. Gardées dans le stockage du navigateur
// (localStorage) sous forme de JSON versionné. Rien n'est envoyé ailleurs.
import { validateDeal } from './scoring.js';

export const STORAGE_KEY = 'compteur-tarot';
export const DATA_VERSION = 1;
export const EXPORT_APP = 'compteur-tarot';

const emptyState = () => ({ version: DATA_VERSION, players: [], games: [], currentGameId: null });

export function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

const clone = (x) => JSON.parse(JSON.stringify(x));
const sameName = (a, b) => a.trim().toLocaleLowerCase('fr') === b.trim().toLocaleLowerCase('fr');

/** Ne garde que les champs connus d'une donne (et retire les valeurs inutiles). */
function cleanDeal(input) {
  const d = {
    takerId: input.takerId,
    contract: input.contract,
    bouts: input.bouts,
    points: input.points,
    pointsFor: input.pointsFor === 'defense' ? 'defense' : 'attack',
    petitAuBoutBy: input.petitAuBoutBy ?? null,
    poignees: (input.poignees || []).map((p) => ({ playerId: p.playerId, size: p.size })),
    chelem: {
      announced: !!input.chelem?.announced,
      result: input.chelem?.result === 'attack' || input.chelem?.result === 'defense' ? input.chelem.result : 'none',
    },
  };
  if (input.partnerId !== undefined) d.partnerId = input.partnerId;
  return d;
}

/** Identifiant utilisable dans les adresses de l'app (#/partie/<id>). */
const isId = (id) => typeof id === 'string' && /^[\w-]{1,64}$/.test(id);

/** Vérifie qu'un objet a la forme des données de l'app. Renvoie un message ou null. */
export function checkShape(data) {
  if (!data || typeof data !== 'object') return 'Ce fichier ne contient pas de données.';
  if (typeof data.version !== 'number') return 'Version des données absente.';
  if (data.version > DATA_VERSION) return 'Ce fichier vient d\'une version plus récente de l\'app.';
  if (!Array.isArray(data.players) || !Array.isArray(data.games)) return 'Joueurs ou parties absents.';
  for (const p of data.players) {
    if (!p || !isId(p.id) || typeof p.name !== 'string' || !p.name.trim()) return 'Joueur mal formé.';
  }
  for (const g of data.games) {
    if (!g || !isId(g.id) || !Array.isArray(g.playerIds) || !Array.isArray(g.deals)) {
      return 'Partie mal formée.';
    }
    if (g.playerIds.length < 3 || g.playerIds.length > 5) return 'Partie avec un nombre de joueurs impossible.';
    if (g.deals.some((d) => !d || (d.id != null && !isId(d.id)))) return 'Donne mal formée.';
  }
  return null;
}

/**
 * Crée le magasin de données.
 * @param {Storage} storage un objet avec getItem/setItem (localStorage par défaut)
 * @param {() => number} now horloge (injectable pour les tests)
 */
export function createStore(storage = globalThis.localStorage, now = () => Date.now()) {
  let lastRaw = null;
  let state = load();
  const listeners = new Set();

  function load() {
    const raw = storage.getItem(STORAGE_KEY);
    lastRaw = raw;
    if (!raw) return emptyState();
    try {
      const data = JSON.parse(raw);
      if (checkShape(data)) throw new Error(checkShape(data));
      return { ...emptyState(), ...data, version: DATA_VERSION };
    } catch {
      // Données illisibles : on les met de côté au lieu de les écraser.
      storage.setItem(`${STORAGE_KEY}-illisible-${now()}`, raw);
      return emptyState();
    }
  }

  function save() {
    const raw = JSON.stringify(state);
    storage.setItem(STORAGE_KEY, raw);
    lastRaw = raw;
    for (const fn of listeners) fn(state);
  }

  /**
   * Relit le stockage si une autre page de l'app (autre onglet, app installée) l'a modifié.
   * Appelé avant chaque modification, pour ne jamais écraser les données d'une autre page.
   * Renvoie true si l'état a changé.
   */
  function sync() {
    if (storage.getItem(STORAGE_KEY) === lastRaw) return false;
    state = load();
    return true;
  }

  function findPlayer(id) {
    return state.players.find((p) => p.id === id);
  }

  function findGame(id) {
    const g = state.games.find((x) => x.id === id);
    if (!g) throw new Error('Partie introuvable.');
    return g;
  }

  function checkName(name, exceptId) {
    const n = (name || '').trim();
    if (!n) throw new Error('Le nom ne peut pas être vide.');
    if (n.length > 30) throw new Error('Le nom est trop long (30 caractères au plus).');
    if (state.players.some((p) => p.id !== exceptId && sameName(p.name, n))) {
      throw new Error(`Il y a déjà un joueur nommé « ${n} ».`);
    }
    return n;
  }

  const api = {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    sync,
    getState: () => state,

    // Joueurs
    players: () => [...state.players].sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    player: (id) => findPlayer(id),
    playerName: (id) => findPlayer(id)?.name ?? '?',

    addPlayer(name) {
      const player = { id: newId(), name: checkName(name), createdAt: now() };
      state.players.push(player);
      save();
      return player;
    },

    renamePlayer(id, name) {
      const p = findPlayer(id);
      if (!p) throw new Error('Joueur introuvable.');
      p.name = checkName(name, id);
      save();
    },

    canDeletePlayer: (id) => !state.games.some((g) => g.playerIds.includes(id)),

    deletePlayer(id) {
      if (state.games.some((g) => g.playerIds.includes(id))) {
        throw new Error('Ce joueur a déjà joué une partie : il ne peut pas être supprimé.');
      }
      state.players = state.players.filter((p) => p.id !== id);
      save();
    },

    // Parties
    games: () => [...state.games].sort((a, b) => b.createdAt - a.createdAt),
    game: (id) => state.games.find((g) => g.id === id) ?? null,
    currentGame: () => state.games.find((g) => g.id === state.currentGameId && !g.finishedAt) ?? null,

    createGame(playerIds) {
      const ids = [...new Set(playerIds)];
      if (ids.length !== playerIds.length) throw new Error('Un joueur est choisi deux fois.');
      if (ids.length < 3 || ids.length > 5) throw new Error('Choisis 3, 4 ou 5 joueurs.');
      if (ids.some((id) => !findPlayer(id))) throw new Error('Joueur inconnu.');
      const t = now();
      const game = { id: newId(), createdAt: t, updatedAt: t, finishedAt: null, playerIds: ids, deals: [] };
      state.games.push(game);
      state.currentGameId = game.id;
      save();
      return game;
    },

    addDeal(gameId, input) {
      const g = findGame(gameId);
      const deal = cleanDeal(input);
      const errors = validateDeal(deal, g.playerIds);
      if (errors.length) throw new Error(errors.join(' '));
      const full = { id: newId(), createdAt: now(), ...deal };
      g.deals.push(full);
      if (!g.finishedAt) state.currentGameId = g.id;
      g.updatedAt = now();
      save();
      return full;
    },

    updateDeal(gameId, dealId, input) {
      const g = findGame(gameId);
      const i = g.deals.findIndex((d) => d.id === dealId);
      if (i < 0) throw new Error('Donne introuvable.');
      const deal = cleanDeal(input);
      const errors = validateDeal(deal, g.playerIds);
      if (errors.length) throw new Error(errors.join(' '));
      g.deals[i] = { id: dealId, createdAt: g.deals[i].createdAt, ...deal };
      g.updatedAt = now();
      save();
      return g.deals[i];
    },

    deleteDeal(gameId, dealId) {
      const g = findGame(gameId);
      g.deals = g.deals.filter((d) => d.id !== dealId);
      g.updatedAt = now();
      save();
    },

    /** Supprime une partie, avec ses donnes. */
    deleteGame(gameId) {
      findGame(gameId);
      return api.deleteGames([gameId]);
    },

    /**
     * Supprime plusieurs parties d'un coup (tri de l'historique), avec leurs donnes.
     * Une partie déjà supprimée ailleurs est ignorée. Renvoie le nombre de parties supprimées.
     */
    deleteGames(gameIds) {
      const gone = new Set(gameIds);
      const before = state.games.length;
      state.games = state.games.filter((x) => !gone.has(x.id));
      const removed = before - state.games.length;
      if (gone.has(state.currentGameId)) state.currentGameId = null;
      if (removed) save();
      return removed;
    },

    finishGame(gameId) {
      const g = findGame(gameId);
      g.finishedAt = now();
      g.updatedAt = now();
      if (state.currentGameId === gameId) state.currentGameId = null;
      save();
    },

    reopenGame(gameId) {
      const g = findGame(gameId);
      g.finishedAt = null;
      g.updatedAt = now();
      state.currentGameId = gameId;
      save();
    },

    setCurrentGame(gameId) {
      findGame(gameId);
      state.currentGameId = gameId;
      save();
    },

    // Sauvegarde
    exportData() {
      return JSON.stringify({ app: EXPORT_APP, exportedAt: new Date(now()).toISOString(), ...state }, null, 2);
    },

    /**
     * Fusionne un fichier de sauvegarde dans les données actuelles, sans rien effacer.
     * - un joueur déjà connu (même identifiant, ou même nom) n'est pas dupliqué ;
     * - une partie déjà présente (même identifiant) est gardée telle quelle.
     * Renvoie { playersAdded, gamesAdded, gamesSkipped }.
     */
    importData(text) {
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('Ce fichier n\'est pas une sauvegarde du compteur (format illisible).');
      }
      const problem = checkShape(data);
      if (problem) throw new Error(`Sauvegarde refusée : ${problem}`);

      const next = clone(state);
      const idMap = new Map();
      let playersAdded = 0;
      for (const p of data.players) {
        const byId = next.players.find((x) => x.id === p.id);
        const byName = next.players.find((x) => sameName(x.name, p.name));
        if (byId) idMap.set(p.id, byId.id);
        else if (byName) idMap.set(p.id, byName.id);
        else {
          next.players.push({ id: p.id, name: p.name.trim().slice(0, 30), createdAt: p.createdAt ?? now() });
          idMap.set(p.id, p.id);
          playersAdded++;
        }
      }
      const mapId = (id) => (id == null ? id : idMap.get(id) ?? id);

      let gamesAdded = 0;
      let gamesSkipped = 0;
      for (const g of data.games) {
        if (next.games.some((x) => x.id === g.id)) { gamesSkipped++; continue; }
        const playerIds = g.playerIds.map(mapId);
        if (playerIds.some((id) => !next.players.some((p) => p.id === id))) {
          throw new Error('Sauvegarde refusée : une partie cite un joueur inconnu.');
        }
        if (new Set(playerIds).size !== playerIds.length) {
          throw new Error('Sauvegarde refusée : une partie contient deux fois le même joueur.');
        }
        const deals = g.deals.map((d) => {
          const deal = cleanDeal({
            ...d,
            takerId: mapId(d.takerId),
            partnerId: d.partnerId === undefined ? undefined : mapId(d.partnerId),
            petitAuBoutBy: mapId(d.petitAuBoutBy),
            poignees: (d.poignees || []).map((p) => ({ ...p, playerId: mapId(p.playerId) })),
          });
          const errors = validateDeal(deal, playerIds);
          if (errors.length) throw new Error(`Sauvegarde refusée : donne invalide (${errors[0]})`);
          return { id: d.id ?? newId(), createdAt: d.createdAt ?? now(), ...deal };
        });
        next.games.push({
          id: g.id, createdAt: g.createdAt ?? now(), updatedAt: g.updatedAt ?? now(),
          finishedAt: g.finishedAt ?? null, playerIds, deals,
        });
        gamesAdded++;
      }
      state = next;
      save();
      return { playersAdded, gamesAdded, gamesSkipped };
    },
  };

  // Toute modification repart des données à jour du stockage.
  for (const name of ['addPlayer', 'renamePlayer', 'deletePlayer', 'createGame', 'addDeal', 'updateDeal',
    'deleteDeal', 'deleteGame', 'deleteGames', 'finishGame', 'reopenGame', 'setCurrentGame', 'importData']) {
    const fn = api[name];
    api[name] = (...args) => { sync(); return fn(...args); };
  }
  return api;
}

/** Stockage en mémoire, pour les tests ou si le navigateur refuse localStorage. */
export function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    keys: () => Object.keys(data),
  };
}
