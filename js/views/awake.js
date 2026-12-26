// Garde l'écran du téléphone allumé tant qu'un élément est affiché, si le navigateur le permet.

/** @param {HTMLElement} root page à surveiller, déjà affichée */
export function keepAwake(root) {
  if (!navigator.wakeLock || !root.isConnected) return;
  let lock = null;
  let asking = false;

  async function ask() {
    if (lock || asking || document.visibilityState !== 'visible') return;
    asking = true;
    try {
      const granted = await navigator.wakeLock.request('screen');
      if (root.isConnected) {
        lock = granted;
        // Le téléphone reprend la main quand l'app passe derrière une autre.
        granted.addEventListener('release', () => { lock = null; });
      } else granted.release();
    } catch {
      // Refusé (batterie faible, réglage du téléphone) : l'écran s'éteindra comme d'habitude.
    }
    asking = false;
  }

  const leaving = new MutationObserver(() => {
    if (root.isConnected) return;
    leaving.disconnect();
    document.removeEventListener('visibilitychange', ask);
    lock?.release();
  });
  leaving.observe(root.parentNode, { childList: true });
  document.addEventListener('visibilitychange', ask);
  ask();
}
