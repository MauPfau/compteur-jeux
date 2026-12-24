// Appuis sur les points de vie et les compteurs : ceux qui se suivent de près ne font qu'un changement.
import { sameTarget } from './state.js';

/**
 * Chaque appui est enregistré tout de suite : fermer l'app ne perd rien.
 * Deux joueurs peuvent appuyer en alternance : chacun garde son changement, et le dernier touché passe en dernier,
 * pour que « Annuler » retire bien ce qu'on vient de faire.
 * @param {object} store magasin de Magic
 * @returns {{tap: (action: object) => number, forget: () => void}} `tap` rend le cumul des appuis regroupés
 */
export function createTapper(store, gameId, { now = Date.now, windowMs = 2000 } = {}) {
  let recent = []; // actions créées ici, encore ouvertes : { id, at }

  function tap(action) {
    store.sync();
    const at = now();
    recent = recent.filter((r) => at - r.at < windowMs);
    const deals = store.game(gameId)?.deals ?? [];
    const previous = deals.find((d) => sameTarget(d, action) && recent.some((r) => r.id === d.id));
    const n = (previous?.n ?? 0) + action.n;
    let id = previous?.id;
    if (previous && n !== 0 && previous === deals.at(-1)) {
      store.updateDeal(gameId, id, { ...previous, n });
    } else {
      // D'abord ajouter : si le nouveau total est refusé, l'ancien changement reste.
      if (n !== 0) id = store.addDeal(gameId, { ...action, n }).id;
      if (previous) store.deleteDeal(gameId, previous.id);
    }
    recent = recent.filter((r) => r.id !== previous?.id);
    if (n !== 0) recent.push({ id, at });
    return n;
  }

  return { tap, forget() { recent = []; } };
}
