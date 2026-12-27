// La pendule : mesure la réflexion en cours et l'enregistre à un appui ou à une pause. Rien n'est écrit entre les deux.
import { gameState } from './state.js';

/**
 * @param {object} store magasin des échecs
 * @param {{now?: () => number}} [options] `now` : horloge en millisecondes, qui ne recule jamais
 */
export function createClock(store, gameId, { now = () => performance.now() } = {}) {
  let since = null; // début de la réflexion en cours, ou null si la pendule est à l'arrêt
  let after = null; // dernière action connue au début de cette réflexion
  let thinker = null; // et celui dont le temps descend

  const state = () => gameState(store.game(gameId));
  const lastId = () => store.game(gameId).deals.at(-1)?.id ?? null;
  const elapsed = () => (since === null ? 0 : now() - since);

  const start = () => {
    const { flagId, turnId } = state();
    if (since !== null || flagId) return false;
    since = now();
    after = lastId();
    thinker = turnId;
    return true;
  };

  function pause() {
    if (since === null) return;
    const spent = Math.round(elapsed());
    since = null; // d'abord l'arrêt : si l'enregistrement est refusé, on ne recommence pas
    store.sync();
    if (!store.game(gameId)) throw new Error('Partie introuvable.');
    const { turnId, remaining } = state();
    if (lastId() !== after || turnId !== thinker) return; // une autre page a déjà compté ce temps, joué ou annulé
    store.addDeal(gameId, { kind: 'think', playerId: turnId, spent: Math.min(spent, Math.max(0, remaining[turnId])) });
  }

  return {
    running: () => since !== null,
    start,
    pause,

    /** Un joueur touche sa moitié. @returns {'start'|'move'|'flag'|null} */
    press(playerId) {
      const { turnId, blackId, started, remaining } = state();
      if (since === null) return !started && playerId === blackId && start() ? 'start' : null;
      if (playerId !== turnId) return null;
      const spent = Math.round(elapsed());
      if (spent >= remaining[turnId]) {
        pause();
        return 'flag';
      }
      after = store.addDeal(gameId, { kind: 'move', playerId, spent }).id;
      thinker = state().turnId;
      since += spent; // et non `now()` : les arrondis ne s'accumulent pas
      return 'move';
    },

    /** À appeler régulièrement. Rend true quand le temps vient de s'écouler : la pendule est alors arrêtée. */
    tick() {
      if (since === null) return false;
      const { turnId, remaining } = state();
      if (elapsed() < remaining[turnId]) return false;
      pause();
      return true;
    },

    /** Temps restant d'un joueur, réflexion en cours comprise. */
    remaining(playerId) {
      const { turnId, remaining } = state();
      return Math.max(0, remaining[playerId] - (playerId === turnId ? elapsed() : 0));
    },

    /**
     * Annule le dernier coup : il devient une simple réflexion, et l'adversaire retrouve tout son temps.
     * La pendule reste à l'arrêt. Rend le joueur dont c'est de nouveau le tour, ou null s'il n'y a rien à annuler.
     */
    undo() {
      since = null;
      store.sync();
      const { deals } = store.game(gameId);
      const i = deals.findLastIndex((d) => d.kind === 'move');
      if (i < 0) return null;
      const { id, playerId, spent } = deals[i];
      for (const d of deals.slice(i + 1)) if (d.kind === 'think') store.deleteDeal(gameId, d.id);
      store.updateDeal(gameId, id, { kind: 'think', playerId, spent });
      return playerId;
    },
  };
}
