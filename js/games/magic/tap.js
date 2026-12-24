// Appuis sur les points de vie et les compteurs : ceux qui se suivent de près ne font qu'un changement.
import { sameTarget } from './state.js';

/**
 * Chaque appui est enregistré tout de suite : fermer l'app ne perd rien.
 * @param {object} store magasin de Magic
 * @returns {{tap: (action: object) => number, forget: () => void}} `tap` rend le cumul des appuis regroupés
 */
export function createTapper(store, gameId, { now = Date.now, windowMs = 2000 } = {}) {
  let last = null; // dernière action créée ici : { id, at }
  return {
    tap(action) {
      store.sync();
      const previous = store.game(gameId)?.deals.at(-1);
      const at = now();
      if (last && previous?.id === last.id && at - last.at < windowMs && sameTarget(previous, action)) {
        const n = previous.n + action.n;
        if (n === 0) {
          store.deleteDeal(gameId, previous.id);
          last = null;
        } else {
          store.updateDeal(gameId, previous.id, { ...previous, n });
          last.at = at;
        }
        return n;
      }
      last = { id: store.addDeal(gameId, action).id, at };
      return action.n;
    },
    forget() { last = null; },
  };
}
