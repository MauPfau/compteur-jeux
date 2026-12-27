// Toucher une moitié de la pendule : compté dès que le doigt se pose, comme sur une vraie pendule.

const CLICK_MS = 700; // le clic que le navigateur ajoute après un toucher arrive avant ce délai

/** Le clic seul (clavier, lecteur d'écran) compte aussi. */
export function touchable(button, onTouch, { now = Date.now } = {}) {
  let touchedAt = -Infinity;
  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    touchedAt = now();
    onTouch();
  });
  button.addEventListener('click', (e) => {
    if (e.detail === 0 || now() - touchedAt > CLICK_MS) onTouch();
  });
  return button;
}
