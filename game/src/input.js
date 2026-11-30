// Keyboard and mouse, gathered into per-frame intents. Held keys steer and
// trim sail; taps fire, dock, dig, pause and confirm. Mouse clicks are kept
// as canvas-space points for the port screen's buttons.

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_INTERACT = 8;

export function createInput(canvas) {
  const held = new Set();
  let actions = ACTION_NONE;
  let sailDelta = 0;
  let firePort = false;
  let fireStarboard = false;
  const clicks = [];

  function onKeyDown(e) {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) e.preventDefault();
    if (e.repeat) return;
    held.add(code);
    if (code === 'KeyW' || code === 'ArrowUp') sailDelta += 1;
    if (code === 'KeyS' || code === 'ArrowDown') sailDelta -= 1;
    if (code === 'KeyQ') firePort = true;
    if (code === 'KeyE') fireStarboard = true;
    if (code === 'KeyF') actions |= ACTION_INTERACT;
    if (code === 'Enter' || code === 'Space') actions |= ACTION_CONFIRM;
    if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
    if (code === 'KeyR') actions |= ACTION_RESTART;
  }

  function onKeyUp(e) { held.delete(e.code); }

  function onClick(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1280;
    const y = ((e.clientY - rect.top) / rect.height) * 720;
    clicks.push({ x, y });
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  return {
    rudder() {
      let r = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) r -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) r += 1;
      return r;
    },
    takeFrame() {
      const frame = { sailDelta, firePort, fireStarboard };
      sailDelta = 0; firePort = false; fireStarboard = false;
      return frame;
    },
    takeActions() {
      const a = actions;
      actions = ACTION_NONE;
      return a;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
