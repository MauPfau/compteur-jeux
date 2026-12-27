// Quitter la pendule en marche : app passée derrière une autre, page fermée, ou autre écran affiché.

/**
 * Surveille l'écran tant qu'il est affiché.
 * @param {HTMLElement} root écran de la pendule, déjà dans la page
 * @param {{running: () => boolean, onHide: () => void, onLeave: (wasRunning: boolean) => void}} clock
 *   `onHide` : l'app n'est plus visible et la pendule tourne ; `onLeave` : l'écran vient d'être remplacé
 */
export function watchLeaving(root, { running, onHide, onLeave }, { doc = document, win = window, Observer = globalThis.MutationObserver } = {}) {
  const closing = () => { if (running()) onHide(); };
  const hidden = () => { if (doc.visibilityState === 'hidden') closing(); };
  doc.addEventListener('visibilitychange', hidden);
  win.addEventListener('pagehide', closing);
  const observer = new Observer(() => {
    if (root.isConnected) return;
    observer.disconnect();
    doc.removeEventListener('visibilitychange', hidden);
    win.removeEventListener('pagehide', closing);
    onLeave(running());
  });
  observer.observe(root.parentNode, { childList: true });
}
