// Appuis courts et longs sur un écran partagé, où plusieurs doigts se posent en même temps.

const HOLD_MS = 500; // au-delà, un appui est long…
const REPEAT_MS = 800; // … et se répète à ce rythme
const HOLD_STEP = 10;
const CLICK_MS = 700; // le clic que le navigateur ajoute après un appui arrive avant ce délai

/** Le doigt est-il encore sur le bouton ? */
const over = (button, e) => button.contains(document.elementFromPoint(e.clientX, e.clientY));

/**
 * Un appui court vaut 1, un appui long 10, répété tant que le doigt reste posé.
 * L'appui court se compte au lever du doigt : avec un second doigt posé ailleurs, le navigateur n'envoie aucun clic.
 * Le clic seul (clavier, lecteur d'écran) compte aussi.
 * @param {(n: number) => void} onStep
 */
export function pressable(button, onStep, {
  setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id), isOver = over, now = Date.now,
} = {}) {
  const presses = new Map(); // un appui par doigt : { timer, held }
  let releasedAt = -Infinity;

  const end = (id) => {
    const press = presses.get(id);
    if (press) clearTimer(press.timer);
    presses.delete(id);
    return press;
  };

  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    end(e.pointerId);
    const press = { held: false };
    const repeat = () => {
      if (!button.isConnected || button.disabled) return;
      press.held = true;
      onStep(HOLD_STEP);
      press.timer = setTimer(repeat, REPEAT_MS);
    };
    press.timer = setTimer(repeat, HOLD_MS);
    presses.set(e.pointerId, press);
  });
  button.addEventListener('pointerup', (e) => {
    const press = end(e.pointerId);
    if (!press) return;
    releasedAt = now();
    if (!press.held && isOver(button, e)) onStep(1);
  });
  for (const type of ['pointercancel', 'pointerleave']) button.addEventListener(type, (e) => end(e.pointerId));
  button.addEventListener('click', (e) => {
    if (e.detail === 0 || now() - releasedAt > CLICK_MS) onStep(1);
  });
  return button;
}
