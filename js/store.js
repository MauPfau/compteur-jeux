// Données d'un jeu : joueurs, parties, donnes. Chaque jeu a sa propre clé dans le stockage du
// navigateur (localStorage), sous forme de JSON versionné. Rien n'est envoyé ailleurs.
import { capital, ofName } from './ui.js';
import { GAMES } from './games.js';
import { isSeated, missingSheets, nameList, pendingDeal } from './results.js';

export const DATA_VERSION = 1;

const emptyState = () => ({ version: DATA_VERSION, players: [], games: [], currentGameId: null });

export function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

const clone = (x) => JSON.parse(JSON.stringify(x));
const sameName = (a, b) => a.trim().toLocaleLowerCase('fr') === b.trim().toLocaleLowerCase('fr');

/** Identifiant utilisable dans les adresses de l'app (#/<jeu>/partie/<id>). */
const isId = (id) => typeof id === 'string' && /^[\w-]{1,64}$/.test(id);

const TARGET_ERROR = 'Le score visé doit être un nombre entier supérieur à zéro.';
const isTarget = (n) => Number.isSafeInteger(n) && n > 0;

/** Réglages propres au jeu (face du plateau, modules…), complétés ; les clés inconnues sont oubliées. */
const ownOptions = (type, options) => Object.fromEntries(
  Object.entries(type.options?.defaults ?? {}).map(([key, value]) => [key, options?.[key] ?? value]));

/** Vérifie qu'un objet a la forme des données de ce type de jeu. Renvoie un message ou null. */
export function checkShape(data, type) {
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
    if (g.playerIds.length < type.players.min || g.playerIds.length > type.players.max) return 'Partie avec un nombre de joueurs impossible.';
    if (g.deals.some((d) => !d || typeof d !== 'object' || Array.isArray(d) || (d.id != null && !isId(d.id)))) return `${capital(type.dealWord)} mal formée.`;
    if (type.targetScore !== null && g.options?.target != null && !isTarget(g.options.target)) return TARGET_ERROR;
    const problem = type.options?.validate(ownOptions(type, g.options));
    if (problem) return problem;
  }
  return null;
}

/** Refuse la sauvegarde d'un autre jeu. Les tout premiers fichiers, sans champ `app`, viennent du Tarot. */
function checkOrigin(data, type) {
  const app = data?.app ?? (Array.isArray(data?.games) ? 'compteur-tarot' : type.storageKey);
  if (app === type.storageKey) return null;
  const other = GAMES.find((g) => g.storageKey === app);
  return other
    ? `c'est une sauvegarde de ${other.name}. Ouvre ce jeu pour l'importer.`
    : 'ce fichier ne vient pas de ce compteur.';
}

/**
 * Crée le magasin de données d'un jeu.
 * @param {object} type type de jeu (voir js/games.js)
 * @param {Storage} storage un objet avec getItem/setItem (localStorage par défaut)
 * @param {() => number} now horloge (injectable pour les tests)
 */
export function createStore(type, storage = globalThis.localStorage, now = () => Date.now()) {
  const STORAGE_KEY = type.storageKey;
  let lastRaw = null;
  let state = load();
  const listeners = new Set();

  function load() {
    const raw = storage.getItem(STORAGE_KEY);
    lastRaw = raw;
    if (!raw) return emptyState();
    try {
      const data = JSON.parse(raw);
      const problem = checkShape(data, type);
      if (problem) throw new Error(problem);
      if (type.options) for (const g of data.games) g.options = { ...g.options, ...ownOptions(type, g.options) };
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

  const seats = type.seats?.players;
  const seatName = (id) => seats?.find((s) => s.id === id)?.name;
  /** Des joueurs enregistrés, ou toutes les positions du jeu. Jamais un mélange. */
  const arePlayers = (ids, players) => isSeated(seats, ids) || ids.every((id) => players.some((p) => p.id === id));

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

  /** Réglages d'une partie : le score visé, pour les jeux qui en ont un, et ceux du jeu. */
  function gameOptions(options, playerIds, mapId = (id) => id) {
    const own = ownOptions(type, options);
    const all = {
      ...(type.targetScore !== null && { target: options?.target ?? type.targetScore }),
      ...(type.options?.clean?.(own, playerIds, mapId) ?? own),
    };
    return Object.keys(all).length ? { options: all } : {};
  }

  /** Une partie terminée ne change plus sans être rouverte, même depuis une page restée ouverte. */
  function refuseFinished(game) {
    if (game.finishedAt) throw new Error('Cette partie est terminée.');
  }

  function refusePending(game) {
    if (pendingDeal(type, game)) throw new Error(`Une ${type.dealWord} attend ses résultats.`);
  }

  /** Une page restée ouverte ne doit pas remettre une manche en attente là où ce n'est plus possible. */
  function checkPending(game, deal, previous) {
    if (!type.isPending?.(deal)) return;
    if (previous && previous !== game.deals.at(-1)) throw new Error(`Seule la dernière ${type.dealWord} peut attendre ses résultats.`);
    if (previous && !type.isPending(previous)) throw new Error(`Les résultats de cette ${type.dealWord} sont déjà saisis.`);
  }

  /** Jeu dont seule la dernière donne se corrige : elle repasse alors les contrôles d'une nouvelle. */
  function checkEditable(game, deal, i) {
    if (type.editable !== 'last') return;
    if (i < game.deals.length - 1) throw new Error(`Seule la dernière ${type.dealWord} peut être corrigée.`);
    const problem = type.validateNew?.(deal, { ...game, deals: game.deals.slice(0, i) });
    if (problem) throw new Error(problem);
  }

  /** Jeu à feuilles : une seule par joueur. `others` : les autres feuilles de la partie. */
  function sheetProblem(deal, others, nameOf) {
    return type.sheet && others.some((d) => d.playerId === deal.playerId)
      ? `La feuille ${ofName(nameOf(deal.playerId))} est déjà remplie.` : null;
  }
  function checkSheet(game, deal, previous) {
    const problem = sheetProblem(deal, game.deals.filter((d) => d !== previous), api.playerName);
    if (problem) throw new Error(problem);
  }

  /** Une partie à feuilles ne peut être terminée que si elles sont toutes remplies. */
  function missingProblem(game, nameOf) {
    const names = missingSheets(type, game).map(nameOf);
    if (!names.length) return null;
    return names.length === 1 ? `Il manque la feuille ${ofName(names[0])}.` : `Il manque des feuilles : ${nameList(names)}.`;
  }

  const api = {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    sync,
    getState: () => state,

    // Joueurs
    players: () => [...state.players].sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    player: (id) => findPlayer(id),
    playerName: (id) => findPlayer(id)?.name ?? seatName(id) ?? '?',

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

    createGame(playerIds, options = {}) {
      const ids = [...new Set(playerIds)];
      if (ids.length !== playerIds.length) throw new Error('Un joueur est choisi deux fois.');
      if (ids.length < type.players.min || ids.length > type.players.max) throw new Error(type.players.error);
      if (!arePlayers(ids, state.players)) throw new Error('Joueur inconnu.');
      const settings = gameOptions(options, ids);
      if (type.targetScore !== null && !isTarget(settings.options.target)) throw new Error(TARGET_ERROR);
      const problem = type.options?.validate(settings.options, ids);
      if (problem) throw new Error(problem);
      const t = now();
      const game = { id: newId(), createdAt: t, updatedAt: t, finishedAt: null, playerIds: ids, ...settings, deals: [] };
      state.games.push(game);
      state.currentGameId = game.id;
      save();
      return game;
    },

    /**
     * Change des réglages d'une partie en cours ; ceux qui ne sont pas cités restent tels quels.
     * Refusé si une donne déjà notée ne va plus avec.
     */
    updateOptions(gameId, changes) {
      const g = findGame(gameId);
      refuseFinished(g);
      const { options } = gameOptions({ ...g.options, ...changes }, g.playerIds);
      if (!options) throw new Error('Ce jeu n\'a pas de réglages.');
      if (type.targetScore !== null && !isTarget(options.target)) throw new Error(TARGET_ERROR);
      const problem = type.options?.validate(options, g.playerIds) ?? type.options?.validateChange?.(options, g);
      if (problem) throw new Error(problem);
      const deals = g.deals.map((d) => (type.options?.adapt ? { id: d.id, createdAt: d.createdAt, ...type.options.adapt(d, g.options) } : d));
      if (deals.some((d) => type.validateDeal(type.cleanDeal(d), g.playerIds, options).length)) {
        throw new Error(`Réglages refusés : une ${type.dealWord} déjà notée ne va pas avec.`);
      }
      g.options = { ...g.options, ...options };
      g.deals = deals;
      g.updatedAt = now();
      save();
    },

    addDeal(gameId, input) {
      const g = findGame(gameId);
      refuseFinished(g);
      refusePending(g);
      const deal = type.cleanDeal(input);
      const errors = type.validateDeal(deal, g.playerIds, g.options);
      if (errors.length) throw new Error(errors.join(' '));
      const problem = type.validateNew?.(deal, g);
      if (problem) throw new Error(problem);
      checkPending(g, deal);
      checkSheet(g, deal);
      const full = { id: newId(), createdAt: now(), ...deal };
      g.deals.push(full);
      state.currentGameId = g.id;
      g.updatedAt = now();
      save();
      return full;
    },

    updateDeal(gameId, dealId, input) {
      const g = findGame(gameId);
      refuseFinished(g);
      const i = g.deals.findIndex((d) => d.id === dealId);
      if (i < 0) throw new Error(`${capital(type.dealWord)} introuvable.`);
      const deal = type.cleanDeal(input);
      const errors = type.validateDeal(deal, g.playerIds, g.options);
      if (errors.length) throw new Error(errors.join(' '));
      checkEditable(g, deal, i);
      checkPending(g, deal, g.deals[i]);
      checkSheet(g, deal, g.deals[i]);
      g.deals[i] = { id: dealId, createdAt: g.deals[i].createdAt, ...deal };
      g.updatedAt = now();
      save();
      return g.deals[i];
    },

    /**
     * Jeu à feuilles : change d'un coup la feuille de chaque joueur, telle qu'elle est maintenant.
     * Si l'une d'elles est refusée, aucune ne change.
     * @param {(sheet: object|null, playerId: string) => object} change `sheet` null : pas encore commencée
     */
    updateSheets(gameId, change) {
      const g = findGame(gameId);
      refuseFinished(g);
      const sheets = new Map(g.playerIds.map((id) => {
        const previous = g.deals.find((d) => d.playerId === id) ?? null;
        const deal = type.cleanDeal(change(previous && clone(previous), id));
        const errors = type.validateDeal(deal, g.playerIds, g.options);
        if (errors.length) throw new Error(errors.join(' '));
        if (deal.playerId !== id) throw new Error('Une feuille ne change pas de joueur.');
        return [id, { id: previous?.id ?? newId(), createdAt: previous?.createdAt ?? now(), ...deal }];
      }));
      const known = g.deals.map((d) => d.playerId);
      g.deals = [...known, ...g.playerIds.filter((id) => !known.includes(id))].map((id) => sheets.get(id));
      state.currentGameId = g.id;
      g.updatedAt = now();
      save();
    },

    /**
     * Départage : enregistre la valeur de chaque joueur cité sur sa feuille, telle qu'elle est maintenant.
     * @param {Record<string, number>} values valeur par joueur
     */
    setTieBreak(gameId, values) {
      const g = findGame(gameId);
      refuseFinished(g);
      if (!type.tieBreak.apply) throw new Error('Le départage se lit sur la feuille.');
      const ids = Object.keys(values);
      if (ids.some((id) => !g.deals.some((d) => d.playerId === id))) throw new Error(`${capital(type.dealWord)} introuvable.`);
      const deals = g.deals.map((d) => {
        if (!ids.includes(d.playerId)) return d;
        const deal = type.cleanDeal(type.tieBreak.apply(d, values[d.playerId]));
        const errors = type.validateDeal(deal, g.playerIds, g.options);
        if (errors.length) throw new Error(errors.join(' '));
        return { id: d.id, createdAt: d.createdAt, ...deal };
      });
      g.deals = deals;
      g.updatedAt = now();
      save();
    },

    deleteDeal(gameId, dealId) {
      const g = findGame(gameId);
      refuseFinished(g);
      const i = g.deals.findIndex((d) => d.id === dealId);
      if (i < 0) throw new Error(`Cette ${type.dealWord} a déjà été supprimée.`);
      if (type.removable === 'last' && i < g.deals.length - 1) {
        throw new Error(`Seule la dernière ${type.dealWord} peut être supprimée.`);
      }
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
      refusePending(g);
      const problem = missingProblem(g, api.playerName);
      if (problem) throw new Error(problem);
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
      return JSON.stringify({ app: STORAGE_KEY, exportedAt: new Date(now()).toISOString(), ...state }, null, 2);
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
      const problem = checkOrigin(data, type) ?? checkShape(data, type);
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
        if (!arePlayers(playerIds, next.players)) {
          throw new Error('Sauvegarde refusée : une partie cite un joueur inconnu.');
        }
        if (new Set(playerIds).size !== playerIds.length) {
          throw new Error('Sauvegarde refusée : une partie contient deux fois le même joueur.');
        }
        const { options } = gameOptions(g.options, playerIds, mapId);
        const deals = g.deals.map((d) => {
          const deal = type.cleanDeal(type.mapDeal(d, mapId));
          const errors = type.validateDeal(deal, playerIds, options);
          if (errors.length) throw new Error(`Sauvegarde refusée : ${type.dealWord} invalide (${errors[0]})`);
          return { id: d.id ?? newId(), createdAt: d.createdAt ?? now(), ...deal };
        });
        if (type.editable === 'last') { // chaque donne dépend des précédentes : on les rejoue dans l'ordre
          deals.forEach((d, i) => {
            const refused = type.validateNew?.(d, { playerIds, options, finishedAt: null, deals: deals.slice(0, i) });
            if (refused) throw new Error(`Sauvegarde refusée : ${type.dealWord} invalide (${refused})`);
          });
        }
        const pending = pendingDeal(type, { deals });
        if (pending && (g.finishedAt || pending !== deals.at(-1))) {
          throw new Error(`Sauvegarde refusée : une ${type.dealWord} en attente est mal placée.`);
        }
        const nameOf = (id) => next.players.find((p) => p.id === id)?.name ?? seatName(id);
        const problem = deals.map((d, i) => sheetProblem(d, deals.slice(0, i), nameOf)).find(Boolean)
          ?? (g.finishedAt ? missingProblem({ playerIds, options, deals }, nameOf) : null);
        if (problem) throw new Error(`Sauvegarde refusée : ${problem}`);
        next.games.push({
          id: g.id, createdAt: g.createdAt ?? now(), updatedAt: g.updatedAt ?? now(),
          finishedAt: g.finishedAt ?? null, playerIds, ...(options && { options }), deals,
        });
        gamesAdded++;
      }
      state = next;
      save();
      return { playersAdded, gamesAdded, gamesSkipped };
    },
  };

  // Toute modification repart des données à jour du stockage.
  for (const name of ['addPlayer', 'renamePlayer', 'deletePlayer', 'createGame', 'updateOptions', 'addDeal', 'updateDeal', 'updateSheets', 'setTieBreak',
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
